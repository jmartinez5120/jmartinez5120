// Live screen: the Vault Invaders TUI rebuilt on a 116×28 character grid and driven by a scripted
// session, so the page shows how the app behaves. Layout, labels and colors follow the app's own
// drawing code (draw_header, draw_list, draw_detail, agent_modal_layout, draw_audit, draw_toast).
// The primary color is the theme's; red, yellow, cyan and magenta are fixed, as in curses.
(() => {
  const root = document.getElementById("vault-screen");
  if (!root) return;
  const W = 116, H = 28, SPLIT = 40;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  const wide = (ch) => ch.codePointAt(0) >= 0x1F000;
  const ell = (s, n) => (s.length <= n ? s : s.slice(0, Math.max(0, n - 1)) + "…");

  const ENTRIES = [
    { system: "GitHub", username: "octocat", env: "DEV", fav: true, tag: "WORK", url: "https://github.com/login", notes: "2FA: hardware key in the drawer" },
    { system: "AWS Console", username: "deploy-bot", env: "PROD", ai: true, tag: "WORK", url: "https://console.aws.amazon.com" },
    { system: "Postgres (prod)", username: "app_rw", env: "PROD", ai: true, tag: "SERVER", hostname: "db.internal.example", port: "5432" },
    { system: "Gmail", username: "player.one", env: "DEV", fav: true, tag: "PERSONAL" },
    { system: "Stripe Dashboard", username: "billing", env: "TEST", ai: true, tag: "FINANCE" },
    { system: "Home Router", username: "admin", env: "DEV", tag: "PERSONAL", hostname: "192.168.1.1" },
  ];
  const ENV_INV = { DEV: "ig", TEST: "iy", PROD: "ir" };
  const ENV_FG = { DEV: "g", TEST: "y", PROD: "r" };
  const TAG_INV = { WORK: "ic", PERSONAL: "ig", FINANCE: "iy", SERVER: "ir" };
  const PASSWORD = "Tr0ub4dor&3-stapl3";
  const TABS = ["⌕ Credentials", "+ Add New", "📥 Import", "⚙ Config", "🛡 Audit"];

  // ---- the grid -----------------------------------------------------------------------
  let G;
  const clear = () => { G = Array.from({ length: H }, () => Array.from({ length: W }, () => [" ", ""])); };
  const put = (r, c, s, cls = "") => {
    if (r < 0 || r >= H) return;
    for (const ch of s) {
      if (c >= W) break;
      if (c >= 0) {
        if (wide(ch)) { G[r][c] = [ch, cls + " emo"]; if (c + 1 < W) G[r][c + 1] = ["", cls]; c += 2; continue; }
        G[r][c] = [ch, cls];
      }
      c++;
    }
  };
  const fill = (r, c, n, cls) => put(r, c, " ".repeat(Math.max(0, n)), cls);
  const html = () => G.map((row) => {
    let out = "", cur = null, buf = "";
    const flush = () => { if (buf) out += cur ? `<span class="${cur}">${esc(buf)}</span>` : esc(buf); buf = ""; };
    row.forEach(([ch, cls]) => {
      if (ch === "") return;
      if (cls.includes("emo")) { flush(); cur = null; out += `<span class="${cls}">${ch}</span>`; return; }
      if (cls !== cur) { flush(); cur = cls; }
      buf += ch;
    });
    flush();
    return `<div class="row">${out}</div>`;
  }).join("");

  // ---- state ----------------------------------------------------------------------------
  let S;
  const reset = (keepAudit) => {
    S = { tab: 0, mode: "list", cursor: 0, show: false, toast: "", toastUntil: 0, modal: null,
      idle: 120, clock: (S && S.clock) || 14 * 3600 + 2 * 60 + 5, audit: keepAudit && S ? S.audit : [] };
  };
  reset(false);
  const key = () => { S.idle = 120; };
  const hms = () => `12-19 ${pad(Math.floor(S.clock / 3600) % 24)}:${pad(Math.floor(S.clock / 60) % 60)}:${pad(S.clock % 60)}`;
  const record = (client, tool, entry, decision) => {
    S.audit.unshift({ ts: hms(), client, tool, entry, decision });
    S.audit.length = Math.min(S.audit.length, 9);
  };
  const STARS = (() => { let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    return Array.from({ length: 30 }, () => [Math.floor(r() * H), Math.floor(r() * W), .5 + r() * 2.5, r() * 3]); })();
  const t0 = performance.now();

  // ---- drawing --------------------------------------------------------------------------
  const header = () => {
    put(0, 0, "─".repeat(W), "d");
    const m = Math.floor(S.idle / 60), sec = S.idle % 60;
    const timer = ` ${m}:${pad(sec)} `;
    put(0, W - timer.length, timer, S.idle <= 15 ? "r b" : S.idle <= 30 ? "y" : "d");
    put(1, 2, "👾", "g b");
    put(1, 5, " VAULT INVADERS ", "g b");
    const count = ` ${ENTRIES.length} entries `;
    put(1, W - count.length - 16, count, "d");
    put(1, W - 15, "[R]EFRESH", "c");
    put(1, W - 5, "[L]CK", "r");
    put(2, 0, "─".repeat(W), "d");
    let tx = 1;
    TABS.forEach((label, i) => {
      const active = i === S.tab;
      const padded = ` ${label} `;
      put(3, tx, padded, active ? (S.mode === "tabs" ? "ig b bl" : "ig b") : "d");
      tx += padded.length + 1;
    });
    if (S.mode === "tabs") put(3, tx + 1, "◄ ► ENTER", "d");
    const enc = " 🛡 QUANTUM ";
    put(3, W - enc.length - 2, enc, "m");
    put(4, 0, "═".repeat(W), "d");
  };

  const list = () => {
    const w = SPLIT - 1;
    put(5, 0, "┌" + "─".repeat(SPLIT - 2) + "┐", "d");
    put(6, 0, "│", "d"); put(6, 1, " ⌕ fuzzy search...", "d"); put(6, SPLIT - 1, "│", "d");
    put(7, 0, "└" + "─".repeat(SPLIT - 2) + "┘", "d");
    for (let r = 5; r < H - 2; r++) put(r, SPLIT, "│", "d");
    ENTRIES.forEach((e, i) => {
      const row = 8 + i * 2, sel = i === S.cursor && S.mode !== "tabs" && S.tab === 0;
      const fav = e.fav ? "★ " : "";
      if (sel || (i === S.cursor && S.mode === "tabs")) {
        const active = S.mode === "detail";
        const inv = sel ? (active ? "ir b" : "ig b") : "";
        if (sel) {
          fill(row, 0, w, inv); fill(row + 1, 0, w, inv);
          if (active) { put(row, 0, "▐", "r b"); put(row, w - 1, "▌", "r b"); put(row + 1, 0, "▐", "r b"); put(row + 1, w - 1, "▌", "r b"); }
          put(row, 2, " ▸ ", inv); put(row, 5, fav + e.system, inv); put(row + 1, 2, " └ " + e.username, inv);
        } else {
          put(row, 2, fav ? "★" : "", "y"); put(row, fav ? 4 : 2, e.system, "g"); put(row + 1, 2, "└ " + e.username, "d");
        }
      } else {
        if (fav) { put(row, 2, "★", "y"); put(row, 4, e.system, "g"); } else put(row, 2, e.system, "g");
        put(row + 1, 2, "└ " + e.username, "d");
      }
      const badge = ` ${e.env} `;
      put(row, w - badge.length - 1, badge, ENV_INV[e.env] + (sel ? " b" : ""));
      if (e.ai) put(row, w - badge.length - 5, " AI ", sel ? (S.mode === "detail" ? "ir b" : "ig b") : "d");
    });
    put(H - 3, 1, "[+] NEW ENTRY", "c b");
  };

  const detail = () => {
    const x = SPLIT + 2, w = W - SPLIT - 3, e = ENTRIES[S.cursor];
    const ec = ENV_FG[e.env];
    put(5, x + 2, "╔" + "═".repeat(w - 6) + "╗", ec);
    put(6, x + 2, "║", ec); put(6, x + w - 3, "║", ec); // under the ╗ (the app draws it one column left)
    put(6, x + 4, (e.fav ? "★ " : "") + e.system, "g b");
    const badge = ` ${e.env} `, br = x + w - 4;
    put(6, br - badge.length - 1, badge, ENV_INV[e.env]);
    if (e.tag) { const tb = ` ${e.tag} `; put(6, br - badge.length - tb.length - 2, tb, TAG_INV[e.tag]); }
    put(7, x + 2, "╚" + "═".repeat(w - 6) + "╝", ec);
    let row = 9;
    put(row, x + 2, "USERNAME", "d"); put(row + 1, x + 4, e.username, "g");
    put(row + 1, x + w - 14, "[C]opy User", "c");
    row += 3;
    put(row, x + 2, "PASSWORD", "d"); put(row + 1, x + 4, S.show ? PASSWORD : "•".repeat(16), "g");
    put(row + 1, x + w - 22, S.show ? "[H]ide" : "[S]how", "y");
    put(row + 1, x + w - 14, "[P]opy Pass", "c");
    row += 3;
    [["HOSTNAME", "hostname"], ["PORT", "port"], ["URL", "url"], ["NOTES", "notes"]].forEach(([label, k]) => {
      const v = e[k] || "";
      if (!v && k !== "notes") return;
      put(row, x + 2, label, "d");
      if (k === "url") put(row, x + w - 13, "[U]rl Copy", "c");
      if (k === "notes") put(row, x + w - 10, "[N]otes", "c");
      put(row + 1, x + 4, v || "(empty)", v ? "g" : "d");
      row += 3;
    });
    put(row, x + 2, "─".repeat(w - 6), "d");
    let ox = x + 4;
    ["[E]dit", "[W] Dup", "[X]port", "[D]elete", "[B]ack"].forEach((a) => {
      put(row + 1, ox, a, a.includes("Delete") ? "r" : a.includes("port") ? "c" : "g");
      ox += a.length + 3;
    });
  };

  const decisionCls = (d) => (d.startsWith("allowed") ? "g" : d === "listed" || d === "completed" ? "d" : d === "denied" || d === "timeout" ? "r" : "c");
  const auditView = () => {
    const x = 0, w = W, tw = w - 2;
    let row = 5;
    put(row, x + 1, "🛡 AUDIT TRAIL", "y b");
    const agents = new Set(S.audit.map((a) => a.client)).size;
    const denied = S.audit.filter((a) => a.decision === "denied" || a.decision === "timeout").length;
    put(row, x + 17, `${agents} agents · ${S.audit.length} requests today · ${denied} denied`, "d");
    row++;
    put(row++, x + 1, "[a] agent: all   [d] decision: all   [m] mode: all   [/] entry: all", "d");
    let px = x + 1;
    [[" EVENTS ", true], [" [t] TOKENS ", false], [" [s] SESSIONS ", false]].forEach(([l, on]) => { put(row, px, l, on ? "ig b" : "d"); px += l.length + 1; });
    row++;
    put(row++, x, "─".repeat(w), "d");
    if (!S.audit.length) { put(row, x + 1, "No agent activity yet", "d"); return; }
    put(row++, x + 1, `${"TIME".padEnd(14)}  ${"AGENT (unverified)".padEnd(18)}  ${"ENTRY".padEnd(28)}  ${"TOOL".padEnd(16)}  DECISION`, "d b");
    S.audit.forEach((a, i) => {
      if (row > H - 3) return;
      const line = `${a.ts}  ${ell(a.client, 18).padEnd(18)}  ${ell(a.entry, 28).padEnd(28)}  ${ell(a.tool, 16).padEnd(16)}  ${a.decision}`;
      const c = decisionCls(a.decision);
      put(row++, x + 1, ell(line, tw), i === 0 ? `i${c} b` : c);
    });
  };

  const modal = () => {
    const m = S.modal;
    if (!m) return;
    const bw = 66, reveal = m.tool === "get_secret";
    const armed = performance.now() - m.since >= 750;
    const lines = [[`${m.client} (pid ${m.pid}) wants:`, "g"]];
    if (reveal) lines.push(["  ⚠ REVEAL RAW SECRET", "r b"]);
    lines.push([`  ${m.tool}  ${m.target}`, reveal ? "r b" : "c b"]);
    if (!reveal) { lines.push([`  program: ${m.program}`, "g"]); lines.push([`  $ ${m.argv}`, "g"]); }
    lines.push([`  fields: ${m.fields}`, "d"]);
    lines.push(["", ""]);
    const opts = reveal ? "[1] Allow once  [3] Deny  [L] Lock" : "[1] Allow once  [2] Allow for session  [3] Deny  [L] Lock";
    lines.push([opts, armed ? "y b" : "d"]);
    const bh = lines.length + 2, bx = Math.floor(W / 2 - bw / 2), by = Math.floor(H / 2 - bh / 2);
    const box = reveal ? "r" : "y";
    for (let r = by; r < by + bh; r++) fill(r, bx, bw, "");
    const title = "═ AGENT REQUEST ";
    put(by, bx, "╔" + title + "═".repeat(bw - 2 - title.length) + "╗", box + " b");
    lines.forEach(([text, cls], i) => {
      put(by + 1 + i, bx, "║", box + " b"); put(by + 1 + i, bx + bw - 1, "║", box + " b");
      if (text) put(by + 1 + i, bx + 2, text, cls);
    });
    if (m.press) {
      const label = m.press === "1" ? "[1] Allow once" : m.press === "2" ? "[2] Allow for session" : "[3] Deny";
      const at = opts.indexOf(label);
      put(by + lines.length, bx + 2 + at, label, m.press === "3" ? "ir b" : "ig b");
    }
    const left = Math.max(0, 60 - Math.floor((performance.now() - m.since) / 1000));
    const cd = ` ${left}s `, tail = "══════╝";
    put(by + bh - 1, bx, "╚" + "═".repeat(bw - 1 - cd.length - tail.length) + cd + tail, box + " b");
  };

  const HELP = {
    list: "",
    tabs: " ←→/Tab:Switch  ENTER/↓:Open  R:Refresh  Q:Quit  L:Lock ",
    detail: " C:User P:Pass U:URL S:Show F:Fav G:Gen N:Notes E:Edit W:Dup X:Export D:Del ESC:Back ",
    audit: " ↑↓:Move  ENTER:Detail  a:Agent d:Decision m:Mode /:Entry  t:Tokens s:Sessions  ESC:Tab Bar ",
  };

  const render = () => {
    clear();
    const t = (performance.now() - t0) / 1000;
    STARS.forEach(([r, c, f, ph]) => {
      const b = (Math.sin((t + ph) * f) + 1) / 2;
      put(r, c, b < .5 ? "·" : b < .8 ? "∗" : "✦", b < .5 ? "d" : "w");
    });
    header();
    if (S.tab === 0) { list(); detail(); }
    else if (S.tab === 4 && S.mode === "audit") auditView();
    else if (S.tab === 4) put(10, 4, "Press ENTER to open the audit trail", "d");
    if (S.toast && performance.now() < S.toastUntil) {
      const msg = ` 👾 ${S.toast} `;
      put(H - 2, Math.floor(W / 2 - msg.length / 2), msg, "ig b");
    }
    put(H - 1, 0, HELP[S.mode] || "", "d");
    modal();
    root.innerHTML = html();
  };

  // ---- the scripted session -------------------------------------------------------------
  const REQ_RUN = { client: "claude-code", pid: 48213, tool: "run_with_secret", target: "Postgres (prod) / app_rw  [PROD]",
    program: "/opt/homebrew/bin/psql", argv: "psql -c 'select count(*) from orders'", fields: "password" };
  const REQ_REVEAL = { client: "cursor", pid: 51877, tool: "get_secret", target: "Stripe Dashboard / billing  [TEST]", fields: "password" };
  const open = (req) => { S.modal = { ...req, since: performance.now(), press: null }; };
  const toast = (msg) => { S.toast = msg; S.toastUntil = performance.now() + 2000; };

  // [delay before this step in ms, action]
  const SCRIPT = [
    [900, () => { key(); S.cursor = 1; }],
    [650, () => { key(); S.cursor = 2; }],
    [800, () => { key(); S.mode = "detail"; }],
    [1300, () => { key(); S.show = true; }],
    [1700, () => { key(); S.show = false; }],
    [700, () => { key(); toast("PASSWORD COPIED (15s)"); }],
    [1600, () => record("claude-code", "list_credentials", "-", "listed")],
    [1100, () => open(REQ_RUN)],
    [3600, () => { S.modal.press = "1"; }],
    [500, () => { S.modal = null; record("claude-code", "run_with_secret", "Postgres (prod)/app_rw [PROD]", "allowed-once"); }],
    [1500, () => { key(); S.mode = "list"; }],
    [500, () => { key(); S.mode = "tabs"; }],
    [380, () => { key(); S.tab = 1; }], [300, () => { key(); S.tab = 2; }], [300, () => { key(); S.tab = 3; }], [300, () => { key(); S.tab = 4; }],
    [600, () => { key(); S.mode = "audit"; }],
    [2600, () => open(REQ_REVEAL)],
    [3400, () => { S.modal.press = "3"; }],
    [500, () => { S.modal = null; record("cursor", "get_secret", "Stripe Dashboard/billing [TEST]", "denied"); }],
    [3200, () => { key(); S.mode = "tabs"; }],
    [380, () => { key(); S.tab = 3; }], [300, () => { key(); S.tab = 2; }], [300, () => { key(); S.tab = 1; }], [300, () => { key(); S.tab = 0; }],
    [500, () => { key(); S.mode = "list"; S.cursor = 0; }],
    [1500, () => reset(true)],
  ];

  if (reduced) {
    // A still frame at the moment that matters: an agent asking, and you deciding.
    for (let i = 0; i <= 7; i++) SCRIPT[i][1]();
    S.modal.since = performance.now() - 9000;
    render();
    return;
  }
  let step = 0, timers = [], running = false;
  const next = () => {
    timers.push(setTimeout(() => {
      SCRIPT[step][1](); render();
      step = (step + 1) % SCRIPT.length;
      if (running) next();
    }, SCRIPT[step][0]));
  };
  const start = () => {
    if (running) return;
    running = true; next();
    timers.push(setInterval(() => { S.clock++; if (S.idle > 1) S.idle--; }, 1000));
    timers.push(setInterval(render, 250));
  };
  const stop = () => { running = false; timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers = []; };
  render();
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.15 }).observe(root);
})();
