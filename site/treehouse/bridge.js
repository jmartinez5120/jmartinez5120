// Live Bridge: the Treehouse main screen rebuilt in HTML and driven by a scripted session,
// so the page shows how the app actually behaves. Colors are theme tokens (the TUI's own
// choices: WAIT and WAITING use err, the agent pane border turns err while an agent waits).
(() => {
  const root = document.getElementById("bridge-screen");
  if (!root) return;
  const $ = (sel) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const span = (cls, s) => `<span class="${cls}">${esc(s)}</span>`;
  const pad = (n) => String(n).padStart(2, "0");
  const BARS = "▁▂▃▄▅▆▇█";
  const SPIN = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- state -------------------------------------------------------------------
  let S;
  const reset = () => {
    S = {
      clock: 13 * 3600 + 51 * 60 + 40, // simulated seconds since midnight
      elapsed: 12 * 60 - 16,
      tokIn: 176000, tokOut: 19800, cost: 1.09, ctx: 41,
      tools: 4, state: "work", waitFor: 0, approved: 0,
      log: [], spin: null,
      ahead: 3, modified: 1, untracked: 0, pushedAgo: 6,
      checks: { lint: "ok", unit: "ok", integration: "run" }, checksDone: 2,
      ghEvents: [["14:01", "#409 2 commits pushed (codex)"], ["14:01", "#409 approved by @mlee"]],
      ticker: ["14:01 #409 2 commits pushed (codex)", "14:01 #409 approved by @mlee"],
      synced: 14, fetched: 14, codexMin: 31, codexAct: 0, keyFlash: null,
      hist: [Array(16).fill(0), Array(16).fill(0)],
    };
    for (let i = 0; i < 16; i++) { S.hist[0][i] = (i * 7) % 5; S.hist[1][i] = (i * 3) % 4; }
  };
  reset();

  const hhmmss = (t) => `${pad(Math.floor(t / 3600) % 24)}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`;
  const hhmm = (t) => hhmmss(t).slice(0, 5);
  const addLog = (kind, text, cls) => {
    S.log.push({ time: hhmmss(S.clock), kind, text, cls });
    if (S.log.length > 13) S.log.shift();
    S.tools++;
    S.hist[0][S.hist[0].length - 1] = 6 + (S.tools % 2);
  };
  const addGh = (txt) => { S.ghEvents.unshift([hhmm(S.clock), txt]); S.ghEvents.length = Math.min(S.ghEvents.length, 3); S.ticker.unshift(`${hhmm(S.clock)} ${txt}`); S.ticker.length = 3; };

  // ---- the scripted session ----------------------------------------------------------
  // [delay before this step in ms, simulated seconds it takes, action]
  const SCRIPT = [
    [900, 40, () => addLog("READ", "src/auth/pkce.ts")],
    [1100, 60, () => addLog("THINK", "store code_verifier in session; S256 challenge from it")],
    [1200, 60, () => { addLog("EDIT", "src/auth/pkce.ts", "edit"); S.log.at(-1).diff = ["+42", "−3"]; S.modified = 2; }],
    [1000, 20, () => { addLog("BASH", "pnpm test auth"); S.spin = S.log.at(-1); }],
    [2200, 40, () => { S.spin.result = ["31 passed, ", "ok"]; S.spin.fail = "2 failed"; S.spin = null; }],
    [1100, 50, () => addLog("THINK", "verifier must be 43–128 chars (RFC 7636); fix the length check")],
    [1100, 50, () => { addLog("EDIT", "src/auth/pkce.ts", "edit"); S.log.at(-1).diff = ["+6", "−2"]; }],
    [900, 20, () => { addLog("BASH", "pnpm test auth"); S.spin = S.log.at(-1); }],
    [2000, 40, () => { S.spin.result = ["33 passed", "ok"]; S.spin = null; }],
    [1000, 60, () => { addLog("WRITE", "migrations/0042_pkce_verifier.sql", "edit"); S.log.at(-1).diff = ["+14", ""]; S.untracked = 1; }],
    [1200, 20, () => { addLog("WAIT", "Claude needs your permission to use Bash", "err"); S.state = "wait"; S.waitFor = 0; }],
    [4600, 0, () => { S.keyFlash = "enter"; }],
    [500, 0, () => { S.keyFlash = "a"; }],
    [600, 5, () => { S.keyFlash = null; S.state = "work"; S.approved = 1; }],
    [900, 30, () => { addLog("BASH", "pnpm prisma migrate deploy"); S.spin = S.log.at(-1); }],
    [1800, 10, () => { S.spin.result = ["applied 1 migration", "ok"]; S.spin = null; S.approved = 0; }],
    [1000, 30, () => { addLog("BASH", "git commit -m \"Add PKCE to OAuth authorize flow\""); S.log.at(-1).result = ["✓", "ok"]; S.ahead = 4; S.modified = 0; S.untracked = 0; }],
    [1000, 10, () => { addLog("BASH", "git push"); S.log.at(-1).result = ["origin/feat/oauth-pkce", "dim"]; S.pushedAgo = 0; addGh("#412 1 commit pushed (claude)"); S.checks = { lint: "run", unit: "run", integration: "run" }; S.checksDone = 0; }],
    [1500, 30, () => { S.checks.lint = "ok"; S.checksDone = 1; }],
    [1300, 40, () => { S.checks.unit = "ok"; S.checksDone = 2; }],
    [1600, 60, () => { S.checks.integration = "ok"; S.checksDone = 3; addGh("#412 checks passed 3/3"); }],
    [900, 0, () => { S.state = "idle"; addLog("STOP", "turn complete · ready for the next task", "dim"); }],
    [5200, 0, () => reset()],
  ];

  // ---- render ------------------------------------------------------------------------
  const spark = (h) => h.map((v) => BARS[Math.max(0, Math.min(7, v))]).join("");
  const badge = (st) => st === "wait" ? span("c-err b", "◈ WAITING") : st === "idle" ? span("c-dim b", "○ IDLE") : st === "error" ? span("c-err b", "■ ERROR") : span("c-ok b", "● WORKING");
  const L = (html, cls = "") => `<div class="l ${cls}">${html || "&nbsp;"}</div>`;
  const KIND = { READ: "c-info", THINK: "c-dim", EDIT: "c-edit", WRITE: "c-edit", BASH: "c-bash", WAIT: "c-err", STOP: "c-dim" };
  const tick = (n) => (n === "ok" ? span("c-ok", "✓") : n === "run" ? span("c-dim", SPIN[(frameN >> 1) % SPIN.length]) : span("c-err", "✗"));
  let frameN = 0;

  const render = () => {
    const waiting = S.state === "wait";
    const lastAct = S.log.length ? S.log.at(-1) : null;

    // top bar
    $(".bs-top").innerHTML =
      `${span("b c-hi", "◆ Treehouse")} ${span("c-dim", "▸ acme/payments-api")}  ${span("tab", " 1 Bridge ")}  2 Agents   3 PRs   4 CI …  ` +
      (waiting ? span("c-err b", "◈ 1 waiting on you") + span("c-dim", " · ") : "") +
      `${span("c-dim", "gh")} ${span("c-ok", "✓")} ${span("c-dim", "authed · synced " + S.synced + "s ago · 4 worktrees · 2 agents live · ")}${hhmm(S.clock)}`;

    // worktrees pane
    const lane1Act = waiting ? "Claude needs your permission to use Bash" : lastAct ? `${lastAct.kind.toLowerCase()} ${lastAct.text}` : "";
    const codexActs = ["edit src/middleware/auth.ts", "bash go test ./middleware/...", "read src/middleware/limiter.ts", "edit src/middleware/limiter.ts"];
    $(".bs-wt .pbody").innerHTML =
      `<div class="bl sel" style="--lc:var(--git)">` +
        L(`${span("c-wt", "▶")} ${span("c-wt b", "feat/oauth-pkce")}<span class="r">${badge(S.state)}</span>`) +
        L(span("c-dim", `claude-code · opus · ${Math.floor(S.elapsed / 60)}m · ${S.tools} tool calls`)) +
        L(`PR #412 draft · ${S.checksDone === 3 ? span("c-ok", "✓") : span("c-gh", "●")} checks ${S.checksDone}/3 · ↑${S.ahead} ↓0`) +
        L(`${span("c-agent", spark(S.hist[0]))}  ${span(waiting ? "c-err" : "c-dim", lane1Act)}`) +
      `</div>` +
      `<div class="bl" style="--lc:var(--ok)">` +
        L(`  ${span("b c-hi", "fix/rate-limit-race")}<span class="r">${badge("work")}</span>`) +
        L(span("c-dim", `codex · ${S.codexMin}m · 1 tool call`)) +
        L(`PR #409 · ${span("c-ok", "✓")} approved · ↑5 ↓2`) +
        L(`${span("c-agent", spark(S.hist[1]))}  ${span("c-dim", codexActs[S.codexAct % codexActs.length])}`) +
      `</div>` +
      `<div class="bl" style="--lc:var(--agent)">` +
        L(`  ${span("b c-hi", "chore/deps-bump")}<span class="r">${badge("error")}</span>`) +
        L(span("c-dim", "claude-code · context limit reached · 41m")) +
        L(`PR #407 · ${span("c-err", "✗")} 2 files conflict w/ main`) +
        L(`${span("c-dim", "▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁")}  ${span("c-dim", "context limit reached")}`) +
      `</div>` +
      `<div class="bl" style="--lc:var(--wt)">` +
        L(`  ${span("b c-hi", "main")}<span class="r">${span("c-dim b", "BASE")}</span>`) +
        L(span("c-dim", `origin/main @ 8f3c2a1 · fetched ${S.fetched}s ago`)) +
        L("+2 commits today (#406, #405)") +
        L(span("c-dim", "/w/payments-api")) +
      `</div>` +
      `<div class="grow"></div>` + L(span("c-dim", "/ filter · s sort: activity · ⏎ actions"));

    // agent pane
    const ag = $(".bs-agent");
    ag.classList.toggle("waiting", waiting);
    const ctxBar = "▓".repeat(Math.round(S.ctx / 20)) + "░".repeat(5 - Math.round(S.ctx / 20));
    const logHtml = S.log.map((e) => {
      let rest = esc(e.text);
      if (e.diff) rest += ` ${span("c-ok", e.diff[0])} ${span("c-err", e.diff[1])}`;
      if (e === S.spin) rest += ` ${span("c-dim", "→ " + SPIN[frameN % SPIN.length] + " running")}`;
      if (e.result) rest += ` ${span("c-dim", "→")} ${span("c-" + e.result[1], e.result[0])}${e.fail ? span("c-err", e.fail) : ""}`;
      return L(`${span("c-dim", e.time)}  ${span(KIND[e.kind] + " k", e.kind)}${e.cls === "err" ? span("c-hi", rest) : rest}`);
    }).join("");
    ag.querySelector(".ptitle").innerHTML = `AGENT — ${span("c-hi", "feat/oauth-pkce")}`;
    ag.querySelector(".pbody").innerHTML =
      L(span("c-dim", "claude-code (opus) · session 7f2c91e · /wt/feat-oauth-pkce")) +
      L(`${span("c-dim", "elapsed")} ${Math.floor(S.elapsed / 60)}m${pad(S.elapsed % 60)}s  ${span("c-dim", "tokens")} ${(S.tokIn / 1000).toFixed(0)}k/${(S.tokOut / 1000).toFixed(0)}k  ${span("c-dim", "cost")} $${S.cost.toFixed(2)}  ${span("c-dim", "ctx")} ${ctxBar} ${S.ctx}%`) +
      `<div class="rule"></div><div class="log">${logHtml}</div>` +
      (waiting
        ? `<div class="waitbox">${L(`${span("c-err b", "◈ WAITING ON YOU")} ${span("c-dim", "· " + Math.floor(S.waitFor / 60) + "m " + pad(S.waitFor % 60) + "s")}`)}${L("Claude needs your permission to use Bash")}${L(span("c-dim", "answer it in the agent's own terminal · ") + "⏎ then a attaches")}</div>`
        : S.approved ? `<div class="waitbox ok">${L(span("c-ok b", "✓ answered") + span("c-dim", " · attached with ⏎ a · Claude continued"))}</div>` : "") +
      `<div class="rule"></div>` + L(span("c-dim", "› message agent… (i)"));

    // git pane
    const chk = S.checks;
    $(".bs-git .pbody").innerHTML =
      L(`${span("c-dim", "branch")}  feat/oauth-pkce`) +
      L(`${span("c-dim", "base  ")}  main @ 8f3c2a1`) +
      L(`${span("c-dim", "sync  ")}  ↑${S.ahead} ahead · ↓0 behind · ${S.pushedAgo === 0 ? span("c-ok", "pushed just now") : "pushed " + S.pushedAgo + "m ago"}`) +
      L(`${span("c-dim", "tree  ")}  ${S.modified || S.untracked ? `${S.modified} modified · ${S.untracked} untracked` : span("c-ok", "clean")}`) +
      (S.modified ? L(`${span("c-edit", "M")} src/auth/pkce.ts`) : "") +
      (S.modified > 1 ? L(`${span("c-edit", "M")} src/auth/oauth.controller.ts`) : "") +
      (S.untracked ? L(`${span("c-info", "?")} migrations/0042_pkce_verifier.sql`) : "") +
      `<div class="rule"></div>` +
      L(`${span("c-gh b", "PULL REQUEST #412")} ${span("c-dim", "· draft")}`) +
      L("Add PKCE to OAuth authorize flow") +
      L(`${span("c-dim", "checks")}  ${tick(chk.lint)} lint  ${tick(chk.unit)} unit  ${tick(chk.integration)} integration`) +
      L(`${span("c-dim", "review")}  none requested`) +
      L(`${span("c-dim", "merge ")}  ${span("c-ok", "✓")} mergeable · no conflicts`) +
      `<div class="rule"></div>` +
      L(span("c-warn b", "CONFLICT RADAR")) +
      L(`${span("c-warn", "⚠")} src/middleware/auth.ts`) +
      L(span("c-dim", "  also changed in fix/rate-limit-race")) +
      L(`${span("c-ok", "✓")} no overlap with the other 1 worktree`) +
      `<div class="rule"></div>` +
      L(span("c-gh b", "GITHUB EVENTS")) +
      S.ghEvents.map(([t, x]) => L(`${span("c-dim", t)} ${esc(x)}`)).join("");

    // events ticker + keybar
    $(".bs-ev").innerHTML = `${span("b c-hi", "EVENTS")} ${span("c-dim", "▸")} ${esc(S.ticker.join(" · "))}`;
    root.querySelectorAll(".bs-keys [data-k]").forEach((k) => k.classList.toggle("press", k.dataset.k === S.keyFlash));
    const tn = root.querySelector(".bs-keys [data-theme-name]");
    if (tn) tn.textContent = document.documentElement.dataset.theme || "spectrum";
  };

  // ---- clocks ------------------------------------------------------------------------
  const second = () => {
    S.elapsed++; S.synced = (S.synced + 1) % 31; S.fetched = (S.fetched + 1) % 91;
    if (S.state === "wait") S.waitFor++;
    if (S.state === "work") {
      S.tokIn += 900 + ((S.elapsed * 37) % 600); S.tokOut += 90 + ((S.elapsed * 13) % 80);
      S.cost += 0.012; if (S.elapsed % 7 === 0 && S.ctx < 63) S.ctx++;
    }
    S.hist.forEach((h, i) => { h.shift(); h.push(i === 0 ? (S.state === "work" ? 1 + ((S.elapsed * 5) % 5) : 0) : 1 + ((S.elapsed * 3) % 6)); });
    if (S.elapsed % 4 === 0) S.codexAct++;
  };

  // ---- run ---------------------------------------------------------------------------
  if (reduced) {
    // A still frame at the moment that matters: an agent waiting on you.
    for (let i = 0; i <= 10; i++) { S.clock += SCRIPT[i][1]; SCRIPT[i][2](); }
    S.waitFor = 131;
    render();
    return;
  }
  let step = 0, timers = [], running = false;
  const next = () => {
    const [delay, secs, act] = SCRIPT[step];
    timers.push(setTimeout(() => {
      S.clock += secs; act(); render();
      step = (step + 1) % SCRIPT.length;
      if (running) next();
    }, delay));
  };
  const start = () => {
    if (running) return;
    running = true; next();
    timers.push(setInterval(() => { S.clock++; second(); render(); }, 1000));
    timers.push(setInterval(() => { frameN++; if (S.spin || S.checksDone < 3) render(); }, 120));
  };
  const stop = () => { running = false; timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers = []; };
  render();
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.15 }).observe(root);
})();
