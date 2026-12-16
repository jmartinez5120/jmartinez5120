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

  // Why section: the unseen timers in the scattered terminals keep climbing (a minute a second).
  const ticks = document.querySelectorAll("[data-tick]");
  if (ticks.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => ticks.forEach((b) => { b.dataset.tick = +b.dataset.tick + 1; b.textContent = b.dataset.tick; }), 1000);
  }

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

// ASCII logo: the Treehouse mark drawn in text, as a full scene. Moon, stars and chimney smoke;
// a shingled roof with a flag and attic window; a plank house with a mullioned window, flower
// box, door and lantern; a railed deck, braces and a rope ladder; a bark trunk, roots and grass.
// Four worktree branches grow out like a git graph, each ending in a node labeled with its
// branch, then the nodes cycle through agent states and commits travel out along the branches.
// Every glyph's color is a theme token, so it follows the `t` key.
(() => {
  const el = document.getElementById("ascii-logo");
  if (!el) return;
  const W = 60, H = 32;
  const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => [" ", ""]));
  const put = (r, c, ch, cls) => { if (r >= 0 && r < H && c >= 0 && c < W) grid[r][c] = [ch, cls]; };
  const run = (r, c0, str, cls) => [...str].forEach((ch, i) => ch !== " " && put(r, c0 + i, ch, cls));

  // Moon and flag
  run(0, 52, "▄▀▀", "m"); run(1, 51, "▐▌", "m"); run(2, 51, "▐▌", "m"); run(3, 52, "▀▄▄", "m");
  put(1, 29, "│", "d"); put(1, 30, "▶", "r"); put(2, 29, "│", "d");

  // Roof: outline with shingles inside, an attic window, eaves
  for (let r = 3; r <= 10; r++) {
    const L = 29 - (r - 3), R = 30 + (r - 3);
    for (let c = L + 1; c < R; c++) put(r, c, (c + r) % 2 ? "╱" : "╲", "q");
    put(r, L, "╱", "y"); put(r, R, "╲", "y");
  }
  for (let r = 7; r <= 9; r++) { put(r, 27, " ", ""); put(r, 32, " ", ""); }
  run(7, 28, "╭──╮", "o"); put(8, 28, "│", "o"); run(8, 29, "▓▓", "lit"); put(8, 31, "│", "o"); run(9, 28, "╰──╯", "o");
  run(11, 20, "▀".repeat(20), "o");
  // Chimney (drawn over the right slope)
  run(3, 34, "╔═╗", "o"); for (let r = 4; r <= 6; r++) { put(r, 34, "║", "o"); put(r, 35, "▒", "r"); put(r, 36, "║", "o"); }

  // House: plank walls, window with flower box, door, lantern
  for (let r = 12; r <= 17; r++) {
    put(r, 21, "│", "o"); put(r, 38, "│", "o");
    if (r % 2 === 0) for (let c = 22; c <= 37; c++) put(r, c, "┄", "s");
  }
  run(12, 23, "┌──┬──┐", "o");
  [13, 15].forEach((r) => { put(r, 23, "│", "o"); run(r, 24, "▓▓", "lit"); put(r, 26, "│", "o"); run(r, 27, "▓▓", "lit"); put(r, 29, "│", "o"); });
  run(14, 23, "├──┼──┤", "o"); run(16, 23, "└──┴──┘", "o");
  run(17, 23, "╘", "o"); run(17, 24, "✿", "p"); run(17, 25, "═", "o"); run(17, 26, "✿", "g"); run(17, 27, "═", "o"); run(17, 28, "✿", "p"); run(17, 29, "╛", "o");
  run(12, 31, "╭───╮", "o");
  for (let r = 13; r <= 17; r++) { put(r, 31, "│", "o"); for (let c = 32; c <= 34; c++) put(r, c, " ", ""); put(r, 35, "│", "o"); }
  put(15, 34, "•", "y");
  put(12, 39, "│", "d"); put(13, 39, "▣", "lit");

  // Deck: railing, boards, braces; rope ladder
  put(18, 17, "╓", "o"); put(18, 42, "╖", "o"); put(19, 17, "║", "o"); put(19, 42, "║", "o");
  for (let c = 18; c <= 41; c++) { const post = c % 2 === 0; put(18, c, post ? "╥" : "─", "o"); put(19, c, post ? "║" : " ", "o"); }
  run(20, 15, "▀".repeat(30), "o");
  put(21, 25, "╲", "o"); put(22, 26, "╲", "o"); put(21, 34, "╱", "o"); put(22, 33, "╱", "o");
  for (let r = 21; r <= 25; r++) { put(r, 21, "│", "d"); put(r, 22, r % 2 ? "─" : " ", "d"); put(r, 23, "│", "d"); }

  // Trunk: bark texture and a knothole, violet into blue into teal; roots and ground
  const BARK = ["┃│║┃", "║┃│║", "│║┃│"];
  for (let r = 21; r <= 29; r++) {
    const cls = r <= 23 ? "v" : r <= 26 ? "b" : "w";
    put(r, 27, "▐", cls); run(r, 28, BARK[r % 3], cls); put(r, 32, "▌", cls);
  }
  run(25, 29, "◖◗", "d");
  run(30, 20, "╶─┬──╯", "w"); put(30, 26, "╱", "w"); run(30, 27, "▀▀▀▀▀▀", "w"); put(30, 33, "╲", "w"); run(30, 34, "╰──┬─╴", "w");
  run(31, 2, "▔".repeat(56), "s");
  [[31, 6], [31, 11], [31, 17], [31, 40], [31, 47], [31, 53]].forEach(([r, c]) => run(r, c, ",;", "gd"));

  // Branches: paths from the tree outward, twigs, nodes and labels
  const branches = [
    { cls: "w", path: [[19, 14, "╲"], [18, 13, "╲"], [17, 12, "╲"], [16, 11, "╲"], [15, 10, "╲"], [14, 9, "╲"], [13, 8, "╲"]],
      twig: [[16, 10, "─"], [16, 9, "─"], [16, 8, "─"], [16, 7, "∘"]], node: [12, 7], label: [11, 3, "feat/auth"] },
    { cls: "o", path: [[19, 45, "╱"], [18, 46, "╱"], [17, 47, "╱"], [16, 48, "╱"], [15, 49, "╱"], [14, 50, "╱"], [13, 51, "╱"]],
      twig: [[16, 49, "─"], [16, 50, "─"], [16, 51, "─"], [16, 52, "∘"]], node: [12, 52], label: [11, 49, "fix/race"] },
    { cls: "g", path: [[27, 26, "─"], [27, 25, "─"], [27, 24, "─"], [27, 23, "─"], [27, 22, "─"], [27, 21, "─"], [27, 20, "─"], [27, 19, "─"], [27, 18, "─"],
      [26, 17, "╲"], [25, 16, "╲"], [24, 15, "╲"], [23, 14, "╲"]], twig: [[28, 21, "╲"], [29, 22, "∘"]], node: [22, 13], label: [21, 2, "spike/cache"] },
    { cls: "r", path: [[27, 33, "─"], [27, 34, "─"], [27, 35, "─"], [27, 36, "─"], [27, 37, "─"], [27, 38, "─"], [27, 39, "─"], [27, 40, "─"], [27, 41, "─"],
      [26, 42, "╱"], [25, 43, "╱"], [24, 44, "╱"], [23, 45, "╱"]], twig: [[28, 38, "╱"], [29, 37, "∘"]], node: [22, 46], label: [21, 47, "chore/deps"] },
  ];
  // Agent states each node cycles through (offset per branch)
  const STATES = ["work", "work", "wait", "work", "work", "idle", "idle"];
  const stars = [[0, 4], [0, 18], [1, 40], [2, 9], [0, 47], [4, 57], [5, 2], [6, 44], [8, 58], [9, 1], [3, 22], [1, 13], [7, 41], [0, 58], [5, 15]];
  const STAR = ["·", "·", "∙", "·", "*", "·", "+", "·"];

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const steps = branches.map((b) => b.path.length + b.twig.length + 2);   // path, twig, node, label
  const total = steps.reduce((a, b) => a + b, 0);
  let grown = reduced ? Infinity : 0, t = 0;

  const frame = () => {
    const g = grid.map((row) => row.map((c) => [...c]));
    stars.forEach(([r, c], i) => { g[r][c] = [STAR[(i * 5 + Math.floor((t + i * 3) / 3)) % STAR.length], "s"]; });
    // chimney smoke drifting up and right
    if (!reduced) for (let k = 0; k < 3; k++) {
      const ph = (t + k * 2) % 6;
      if (ph < 4) g[2 - k][35 + k + (ph >> 1)] = [["·", "∘", "○", "◌"][ph], "d"];
    } else g[2][36] = ["∘", "d"];
    // windows and lantern: lit, with a rare flicker each
    const winOff = !reduced && t % 53 === 7, lampOff = !reduced && (t % 29 === 3 || t % 29 === 5);
    g.forEach((row, r) => row.forEach((cell, c) => {
      if (cell[1] !== "lit") return;
      cell[1] = (r === 13 && c === 39 ? lampOff : winOff) ? "d" : "lit";
    }));
    // branches, grown in sequence
    let n = 0;
    branches.forEach((b, bi) => {
      const st = reduced ? (bi === 1 ? "wait" : "work") : STATES[(Math.floor(t / 9) + bi * 2) % STATES.length];
      b.path.forEach(([r, c, ch]) => { if (n++ < grown) g[r][c] = [ch, b.cls]; });
      b.twig.forEach(([r, c, ch]) => { if (n++ < grown) g[r][c] = [ch, b.cls + (ch === "∘" ? "" : " dim")]; });
      if (n++ < grown) {
        const [r, c] = b.node;
        g[r][c] = st === "work" ? ["◉", b.cls + " glow"] : st === "wait" ? ["◈", "y glow"] : ["○", b.cls];
      }
      if (n++ < grown) { const [r, c, txt] = b.label; [...txt].forEach((ch, i) => (g[r][c + i] = [ch, st === "wait" ? "y" : "d"])); }
      // a commit travelling out along the branch now and then
      if (!reduced && grown >= total) {
        const period = b.path.length + 14, k = (t + bi * 7) % period;
        if (k < b.path.length) { const [r, c] = b.path[k]; g[r][c] = ["●", "h glow"]; }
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
    timer = setTimeout(step, grown < total ? 45 : 190);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer) timer = setTimeout(step, 400);
    else if (!e.isIntersecting) { clearTimeout(timer); timer = null; }
  }).observe(el);
})();
