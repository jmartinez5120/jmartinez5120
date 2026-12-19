// Vault Invaders product page: TUI-style keys, themes, copy, the arcade scene, the live approval
// modal, and the encryption stack.
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Run a loop only while `el` is on screen.
const whileVisible = (el, start, stop) => new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.15 }).observe(el);

(() => {
  const root = document.documentElement;
  const THEMES = ["green", "blue", "amber", "red"];
  const BG = { green: "#050A07", blue: "#050910", amber: "#0B0804", red: "#0C0506" };
  const nameEl = document.getElementById("theme-name");
  const meta = document.querySelector('meta[name="theme-color"]');
  const radios = document.querySelectorAll("[data-set-theme]");

  const setTheme = (t) => {
    if (!THEMES.includes(t)) t = "green";
    root.dataset.theme = t;
    if (nameEl) nameEl.textContent = t;
    meta?.setAttribute("content", BG[t]);
    radios.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.setTheme === t)));
    try { localStorage.setItem("vi-theme", t); } catch {}
  };
  let saved = null;
  try { saved = localStorage.getItem("vi-theme"); } catch {}
  setTheme(new URLSearchParams(location.search).get("theme") || saved || "green");
  radios.forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.setTheme)));

  // Copy buttons
  const copy = async (id, btn) => {
    const text = document.getElementById(id)?.textContent ?? "";
    try { await navigator.clipboard.writeText(text); } catch { return; }
    if (btn) { const was = btn.textContent; btn.textContent = "Copied ✓"; setTimeout(() => (btn.textContent = was), 1600); }
  };
  document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", () => copy(b.dataset.copy, b)));

  // Keys, as in the TUI: 1–5 sections, t theme, g GitHub, y copy install.
  const sections = ["why", "agents", "crypto", "features", "install"];
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key;
    if (k >= "1" && k <= "5") document.getElementById(sections[+k - 1])?.scrollIntoView();
    else if (k === "t") setTheme(THEMES[(THEMES.indexOf(root.dataset.theme) + 1) % THEMES.length]);
    else if (k === "g") open("https://github.com/jmartinez5120/vault-invaders", "_blank", "noopener");
    else if (k === "y") copy("install-cmd", document.querySelector('[data-copy="install-cmd"]'));
  });

  // Highlight the tab for the section on screen.
  const tabs = new Map([...document.querySelectorAll(".tb-tabs a")].map((a) => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    tabs.forEach((a) => a.classList.remove("on"));
    tabs.get(e.target.id)?.classList.add("on");
  }), { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach((id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
})();

// Encryption: the layers light up one after another, hold, and start again.
(() => {
  const stack = document.getElementById("stack");
  if (!stack) return;
  const items = [...stack.children];
  if (REDUCED) { items.forEach((li) => li.classList.add("lit")); return; }
  let n = 0, timer = null;
  const step = () => {
    if (n > items.length + 4) { items.forEach((li) => li.classList.remove("lit")); n = 0; }
    else { items[n]?.classList.add("lit"); n++; }
    timer = setTimeout(step, n === 0 ? 600 : 520);
  };
  whileVisible(stack, () => { if (!timer) timer = setTimeout(step, 300); }, () => { clearTimeout(timer); timer = null; });
})();

// Built for agents: the approval modal, driven by three requests, and the audit trail it writes.
// The third asks for a PROD credential and is denied, as the page recommends.
(() => {
  const modal = document.getElementById("modal");
  const log = document.getElementById("mini-audit");
  if (!modal || !log) return;
  const body = modal.querySelector(".m-body"), opts = modal.querySelector(".m-opts"), count = modal.querySelector(".m-count");
  const pad = (n) => String(n).padStart(2, "0");
  let clock = 14 * 3600 + 2 * 60 + 5;
  const hms = () => `${pad(Math.floor(clock / 3600))}:${pad(Math.floor(clock / 60) % 60)}:${pad(clock % 60)}`;
  const line = (cls, s) => `<p class="${cls}">${esc(s)}</p>`;

  const REQS = [
    { kind: "run", key: "1", decision: "allowed-once", agent: "claude-code", tool: "run_with_secret", entry: "Postgres (staging)",
      lines: [["c-p", "claude-code (pid 48213) wants:"], ["c-info b", "  run_with_secret  Postgres (staging) / app_rw  [TEST]"],
              ["", "  program: /opt/homebrew/bin/psql"], ["", "  $ psql -c 'select count(*) from orders'"], ["c-dim", "  fields: password"]],
      opts: ["[1] Allow once", "[2] Allow for session", "[3] Deny", "[L] Lock"],
      after: ["c-ok", "✓ allowed once · psql exited 0 · 1 secret redacted"] },
    { kind: "reveal", key: "3", decision: "denied", agent: "cursor", tool: "get_secret", entry: "Stripe Dashboard",
      lines: [["c-p", "cursor (pid 51877) wants:"], ["c-err b", "  ⚠ REVEAL RAW SECRET"], ["c-err b", "  get_secret  Stripe Dashboard / billing  [TEST]"],
              ["c-dim", "  fields: password"]],
      opts: ["[1] Allow once", "[3] Deny", "[L] Lock"],
      after: ["c-err", "✗ denied · nothing was sent"] },
    { kind: "run", key: "3", decision: "denied", agent: "claude-code", tool: "run_with_secret", entry: "AWS Console",
      lines: [["c-p", "claude-code (pid 48213) wants:"], ["c-info b", "  run_with_secret  AWS Console / deploy-bot  [PROD]"],
              ["", "  program: /opt/homebrew/bin/aws"], ["", "  $ aws s3 ls s3://releases"], ["c-dim", "  fields: username, password"]],
      opts: ["[1] Allow once", "[2] Allow for session", "[3] Deny", "[L] Lock"],
      after: ["c-err", "✗ denied · PROD credentials stay out of agent hands"] },
  ];

  const audit = (agent, tool, entry, decision) => {
    const cls = decision.startsWith("allowed") ? "c-ok" : decision === "listed" ? "c-dim" : "c-err";
    const li = document.createElement("li");
    li.innerHTML = `<span class="c-dim">${hms()}</span><span>${esc(agent)}</span><span>${esc(tool)} · ${esc(entry)}</span><span class="${cls} b">${esc(decision)}</span>`;
    log.prepend(li);
    while (log.children.length > 5) log.lastChild.remove();
  };
  const idle = (after) => {
    modal.dataset.kind = "idle";
    body.innerHTML = after ? line(after[0] + " b", after[1]) : line("c-dim", "waiting for agent requests…");
    opts.innerHTML = "no request open";
    count.textContent = "";
  };
  const show = (r, armed, left, press) => {
    modal.dataset.kind = r.kind;
    body.innerHTML = r.lines.map(([c, s]) => line(c, s)).join("");
    opts.innerHTML = r.opts.map((o) => `<span${press && o.startsWith(`[${press}]`) ? ' class="press"' : ""}>${esc(o)}</span>`).join("  ");
    opts.style.opacity = armed ? "1" : ".45";
    count.textContent = ` ${left}s `;
  };

  if (REDUCED) { audit("claude-code", "list_credentials", "-", "listed"); show(REQS[0], true, 51); return; }

  // [delay ms, action]
  const SCRIPT = [[900, () => { idle(); audit("claude-code", "list_credentials", "-", "listed"); }]];
  REQS.forEach((r) => {
    let left = 60;
    SCRIPT.push([1600, () => { left = 60; show(r, false, left); }]);
    SCRIPT.push([750, () => show(r, true, left)]);
    for (let s = 0; s < 3; s++) SCRIPT.push([1000, () => { left--; clock++; show(r, true, left); }]);
    SCRIPT.push([900, () => show(r, true, left, r.key)]);
    SCRIPT.push([450, () => { clock += 2; audit(r.agent, r.tool, r.entry, r.decision); idle(r.after); }]);
  });
  SCRIPT.push([2600, () => { clock += 40; }]);

  let i = 0, timer = null;
  const next = () => { timer = setTimeout(() => { SCRIPT[i][1](); i = (i + 1) % SCRIPT.length; next(); }, SCRIPT[i][0]); };
  idle();
  whileVisible(modal, () => { if (!timer) next(); }, () => { clearTimeout(timer); timer = null; });
})();

// Arcade scene: an original pixel padlock (eyes, a keyhole mouth, two legs) walks the ground and
// shoots down plaintext secrets as they fall, turning each one into [REDACTED]. Nothing leaks.
// The stars twinkle the way the TUI's do. Every glyph's color is a theme token, so it follows `t`.
(() => {
  const el = document.getElementById("arcade");
  if (!el) return;
  const W = 60, H = 30, GROUND = H - 1;
  const SPRITE = [
    "....XXXXX....", "...XX...XX...", "..XX.....XX..", "..XX.....XX..", "..XX.....XX..",
    "XXXXXXXXXXXXX", "XXXXXXXXXXXXX", "XXX..XXX..XXX", "XXX..XXX..XXX", "XXXXXXXXXXXXX",
    "XXXXX...XXXXX", "XXXXXX.XXXXXX", "XXXXXXXXXXXXX",
  ];
  const LEGS = [[".XX.X...X.XX.", "XX.........XX"], ["..XX.X.X.XX..", ".XX.......XX."]];
  // Half-block glyphs pack two pixel rows into one character cell, so a pixel is one column wide and
  // half a row tall: square, and the whole padlock fits in 13 columns by 8 rows.
  const SW = 13, SH = Math.ceil((SPRITE.length + 2) / 2), TOP = GROUND - SH;
  const LEAKS = ["hunter2", "PGPASSWORD=Tr0ub4dor", "AKIA…EXAMPLE", "ghp_…", "sk-…test", "p@ssw0rd!", "BEGIN PRIVATE KEY",
    "api_key=…", ".env", "id_rsa", "DB_PASS=…", "token=…"];
  let seed = 1978;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const stars = Array.from({ length: 24 }, () => [1 + Math.floor(rnd() * (TOP - 2)), Math.floor(rnd() * W), .5 + rnd() * 2.5, rnd() * 3]);

  let t = 0, sx = 17, legs = 0, cool = 0, score = 41;
  const leaks = [], shots = [];

  const step = () => {
    t++;
    if (leaks.filter((l) => !l.hit).length < 2 && t % 18 === 0) {
      const text = LEAKS[Math.floor(rnd() * LEAKS.length)];
      leaks.push({ text, r: 2, c: Math.floor(rnd() * (W - text.length)), hit: 0 });
    }
    leaks.forEach((l) => { if (!l.hit && t % 4 === 0) l.r++; });
    // aim at the lowest falling secret
    const target = leaks.filter((l) => !l.hit).sort((a, b) => b.r - a.r)[0];
    const mid = sx + SW / 2;
    if (target) {
      const want = target.c + target.text.length / 2;
      const d = want - mid;
      if (Math.abs(d) > 1) { sx = Math.max(0, Math.min(W - SW, sx + Math.sign(d))); if (t % 3 === 0) legs ^= 1; }
      if (Math.abs(d) <= Math.max(1, target.text.length / 2 - 1) && cool <= 0) { shots.push({ r: TOP - 1, c: Math.round(mid) }); cool = 7; }
    }
    cool--;
    shots.forEach((s) => s.r--);
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      const hit = leaks.find((l) => !l.hit && s.r <= l.r && s.c >= l.c - 1 && s.c <= l.c + l.text.length);
      if (hit) { hit.hit = 12; score++; shots.splice(i, 1); }
      else if (s.r < 1) shots.splice(i, 1);
    }
    // a secret that gets too close is redacted anyway: nothing reaches the ground
    leaks.forEach((l) => { if (!l.hit && l.r >= TOP - 2) { l.hit = 12; score++; } });
    for (let i = leaks.length - 1; i >= 0; i--) if (leaks[i].hit && --leaks[i].hit <= 0) leaks.splice(i, 1);
  };

  const frame = () => {
    const g = Array.from({ length: H }, () => Array.from({ length: W }, () => [" ", ""]));
    const run = (r, c, s, cls) => [...s].forEach((ch, i) => { if (r >= 0 && r < H && c + i >= 0 && c + i < W) g[r][c + i] = [ch, cls]; });
    stars.forEach(([r, c, f, ph]) => {
      const b = (Math.sin((t * .07 + ph) * f) + 1) / 2;
      g[r][c] = [b < .5 ? "·" : b < .8 ? "∗" : "✦", b < .5 ? "st" : "st2"];
    });
    run(0, 0, "SECRETS LEAKED", "hud"); run(0, 15, "0", "hz");
    run(0, W - 13, "REDACTED", "hud"); run(0, W - 4, String(score % 10000).padStart(4, "0"), "hv");
    leaks.forEach((l) => {
      if (!l.hit) run(l.r, l.c, l.text, "lk");
      else if (l.hit > 4) { const s = "[REDACTED]"; run(l.r, Math.max(0, Math.min(W - s.length, l.c + Math.floor((l.text.length - s.length) / 2))), s, "rd"); }
      else run(l.r, l.c + Math.floor(l.text.length / 2) - 2, l.hit % 2 ? "· ✦ ·" : "✦ · ✦", "sk");
    });
    shots.forEach((s) => run(s.r, s.c, "┃", "sh"));
    const blink = t % 60 < 3;
    const px = [...SPRITE, ...LEGS[legs]].map((row, r) => [...row].map((ch, c) =>
      ch === "X" || (blink && (r === 7 || r === 8) && (c === 3 || c === 4 || c === 8 || c === 9))));
    for (let r = 0; r < SH; r++) for (let c = 0; c < SW; c++) {
      const top = px[2 * r]?.[c], bot = px[2 * r + 1]?.[c];
      if (top || bot) run(TOP + r, sx + c, top && bot ? "█" : top ? "▀" : "▄", "sp");
    }
    run(GROUND, 0, "▔".repeat(W), "gr");
    el.innerHTML = g.map((row) => {
      let out = "", cur = null, buf = "";
      const flush = () => { if (buf) out += cur ? `<span class="${cur}">${esc(buf)}</span>` : esc(buf); buf = ""; };
      row.forEach(([ch, cls]) => { if (cls !== cur) { flush(); cur = cls; } buf += ch; });
      flush();
      return out;
    }).join("\n");
  };

  // Reduced motion: one still frame that tells the whole story (a secret falling, a shot, a redaction).
  if (REDUCED) { for (let i = 0; i < 37; i++) step(); frame(); return; }
  frame();
  let timer = null;
  const loop = () => { step(); frame(); timer = setTimeout(loop, 70); };
  whileVisible(el, () => { if (!timer) timer = setTimeout(loop, 200); }, () => { clearTimeout(timer); timer = null; });
})();
