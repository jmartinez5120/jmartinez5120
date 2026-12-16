// Treehouse product page: TUI-style keys, theme switching, copy, and the live lane demo.
(() => {
  const root = document.documentElement;
  const THEMES = ["spectrum", "amber", "green", "ice", "paper"];
  const BG = { spectrum: "#0E0F13", amber: "#0D0B07", green: "#060C08", ice: "#070B0E", paper: "#F6F1E6" };
  const nameEl = document.getElementById("theme-name");
  const meta = document.querySelector('meta[name="theme-color"]');
  const radios = document.querySelectorAll("[data-set-theme]");

  const setTheme = (t) => {
    if (!THEMES.includes(t)) t = "spectrum";
    root.dataset.theme = t;
    if (nameEl) nameEl.textContent = t;
    meta?.setAttribute("content", BG[t]);
    radios.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.setTheme === t)));
    try { localStorage.setItem("th-theme", t); } catch {}
  };
  let saved = null;
  try { saved = localStorage.getItem("th-theme"); } catch {}
  setTheme(new URLSearchParams(location.search).get("theme") || saved || "spectrum");
  radios.forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.setTheme)));

  // Copy buttons
  const copy = async (id, btn) => {
    const text = document.getElementById(id)?.textContent ?? "";
    try { await navigator.clipboard.writeText(text); } catch { return; }
    if (btn) { const was = btn.textContent; btn.textContent = "Copied ✓"; setTimeout(() => (btn.textContent = was), 1600); }
  };
  document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", () => copy(b.dataset.copy, b)));

  // Keys, as in the TUI: 1–5 sections, t theme, g GitHub, y copy install.
  const sections = ["why", "bridge", "features", "agents", "install"];
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key;
    if (k >= "1" && k <= "5") document.getElementById(sections[+k - 1])?.scrollIntoView();
    else if (k === "t") setTheme(THEMES[(THEMES.indexOf(root.dataset.theme) + 1) % THEMES.length]);
    else if (k === "g") open("https://github.com/jmartinez5120/treehouse", "_blank", "noopener");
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

  // Live lane: cycles WORKING → WAITING → WORKING → IDLE while it's on screen.
  const lane = document.getElementById("lane");
  if (!lane) return;
  const stateEl = lane.querySelector(".lane-state"), act = lane.querySelector(".lane-act");
  const steps = [
    ["working", "● WORKING", "read  src/auth/pkce.ts"],
    ["working", "● WORKING", "edit  src/auth/pkce.ts  +42 −3"],
    ["working", "● WORKING", "bash  pnpm test auth → 33 passed"],
    ["waiting", "◈ WAITING", "Claude needs your permission to use Bash · ⏎ a"],
    ["working", "● WORKING", "write migrations/0042_pkce_verifier.sql  +14"],
    ["idle", "○ IDLE", "turn complete · ready for the next task"],
  ];
  let i = 0, timer = null;
  const show = () => { const [s, label, line] = steps[i]; lane.dataset.state = s; stateEl.textContent = label; act.textContent = line; };
  show();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { i = 3; show(); return; }
  const tick = () => { i = (i + 1) % steps.length; show(); timer = setTimeout(tick, steps[i][0] === "waiting" ? 3200 : 1700); };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer) timer = setTimeout(tick, 1700);
    else if (!e.isIntersecting) { clearTimeout(timer); timer = null; }
  }).observe(lane);
})();

// ASCII logo: the Treehouse mark drawn in text. A house on a trunk, four worktree branches
// that grow out on load, then nodes that pulse like agents changing state, twinkling stars
// and a window light. Every glyph's color is a theme token, so it follows the `t` key.
(() => {
  const el = document.getElementById("ascii-logo");
  if (!el) return;
  const W = 40, H = 16;
  const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => [" ", ""]));
  const put = (r, c, ch, cls) => { grid[r][c] = [ch, cls]; };
  const run = (r, c0, str, cls) => [...str].forEach((ch, i) => ch !== " " && put(r, c0 + i, ch, cls));

  // House: roof, walls, windows, door, platform
  put(1, 19, "╷", "v");
  put(2, 19, "╱", "y"); put(2, 20, "╲", "y");
  put(3, 18, "╱", "y"); put(3, 19, "(", "y"); put(3, 20, ")", "y"); put(3, 21, "╲", "y");
  put(4, 17, "╱", "y"); put(4, 22, "╲", "y");
  put(5, 16, "╱", "y"); put(5, 23, "╲", "y");
  put(6, 15, "╱", "o"); run(6, 16, "────────", "o"); put(6, 24, "╲", "o");
  put(7, 15, "│", "o"); run(7, 17, "▦▦", "y"); run(7, 21, "┌┐", "o"); put(7, 24, "│", "o");
  put(8, 15, "│", "o"); run(8, 17, "▦▦", "y"); run(8, 21, "││", "o"); put(8, 24, "│", "o");
  run(9, 13, "══╧════════╧══", "o");
  // Trunk (violet into teal, like the logo), ladder, roots
  [["v", 10], ["v", 11], ["b", 12], ["w", 13], ["w", 14]].forEach(([c, r]) => { put(r, 19, "┃", c); put(r, 20, "┃", c); });
  [10, 11, 12].forEach((r) => { put(r, 16, "├", "d"); put(r, 17, "┤", "d"); });
  run(15, 14, "╶───┴┴───╴", "w"); put(15, 18, "─", "w"); put(15, 21, "─", "w");

  // Branches, listed from the trunk outward, each ending in a worktree node.
  const branches = [
    { cls: "w", path: [[8, 13, "╲"], [7, 12, "╲"], [6, 11, "╲"], [5, 10, "╲"], [4, 9, "╲"]], node: [3, 8] },
    { cls: "o", path: [[8, 26, "╱"], [7, 27, "╱"], [6, 28, "╱"], [5, 29, "╱"], [4, 30, "╱"]], node: [3, 31] },
    { cls: "g", path: [[13, 18, "─"], [13, 17, "─"], [13, 16, "─"], [12, 15, "╲"], [11, 14, "╲"]], node: [10, 13] },
    { cls: "r", path: [[13, 21, "─"], [13, 22, "─"], [13, 23, "─"], [12, 24, "╱"], [11, 25, "╱"]], node: [10, 26] },
  ];
  const stars = [[0, 3], [0, 15], [1, 34], [2, 5], [4, 37], [6, 1], [9, 36], [12, 2], [14, 33], [0, 27]];
  const STAR = ["·", "·", "∙", "*", "·", "+"];

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let grown = reduced ? Infinity : 0;           // branch cells revealed so far
  let t = 0;                                    // ambient tick
  const total = branches.reduce((n, b) => n + b.path.length + 1, 0);

  const frame = () => {
    const g = grid.map((row) => row.map((c) => [...c]));
    // stars
    stars.forEach(([r, c], i) => { g[r][c] = [STAR[(i * 3 + Math.floor(t / 2) + i * t) % STAR.length], "s"]; });
    // window light: on, with a rare flicker
    const lit = reduced || (t % 37 !== 0 && t % 37 !== 2);
    [[7, 17], [7, 18], [8, 17], [8, 18]].forEach(([r, c]) => (g[r][c][1] = lit ? "lit" : "d"));
    // branches, grown in sequence
    let n = 0;
    branches.forEach((b, bi) => {
      b.path.forEach(([r, c, ch]) => { if (n++ < grown) g[r][c] = [ch, b.cls]; });
      if (n++ < grown) {
        const on = reduced || Math.floor((t + bi * 5) / 6) % 2 === 0;   // staggered pulse
        g[b.node[0]][b.node[1]] = [on ? "◉" : "○", b.cls + (on ? " glow" : "")];
      }
    });
    el.innerHTML = g.map((row) => {
      let out = "", cur = null, buf = "";
      const flush = () => { if (buf) out += cur ? `<span class="${cur}">${buf}</span>` : buf; buf = ""; };
      row.forEach(([ch, cls]) => { if (cls !== cur) { flush(); cur = cls; } buf += ch; });
      flush();
      return out;
    }).join("\n");
  };

  frame();
  if (reduced) return;
  let timer = null;
  const step = () => {
    if (grown < total) grown++; else t++;
    frame();
    timer = setTimeout(step, grown < total ? 70 : 260);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer) timer = setTimeout(step, 400);
    else if (!e.isIntersecting) { clearTimeout(timer); timer = null; }
  }).observe(el);
})();
