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

// ASCII logo: a real tree with a house in its crown, drawn in text. A leafy canopy lit from the
// upper left, a forked trunk holding the deck, roots and grass. Four limbs grow out of the trunk
// like a git graph, each ending in a hanging lantern labeled with its worktree branch; the
// lanterns cycle through agent states while commits travel out along the limbs. Wind ripples
// through the leaves, a leaf falls now and then, fireflies drift, the chimney smokes.
// Every glyph's color is a theme token, so it follows the `t` key.
(() => {
  const el = document.getElementById("ascii-logo");
  if (!el) return;
  const W = 62, H = 30;
  const base = Array.from({ length: H }, () => Array.from({ length: W }, () => [" ", ""]));
  const put = (r, c, ch, cls) => { if (r >= 0 && r < H && c >= 0 && c < W) base[r][c] = [ch, cls]; };
  const run = (r, c0, s, cls) => [...s].forEach((ch, i) => ch !== " " && put(r, c0 + i, ch, cls));
  const hash = (r, c) => { let h = (r * 73856093) ^ (c * 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // ---- Canopy: a union of leafy crowns with a ragged edge
  const crowns = [[9, 31, 5.6, 21], [7.6, 13, 4, 9.5], [7.6, 49, 4, 9.5], [3, 31, 3.4, 13], [4.6, 19, 3.8, 9.5], [4.6, 43, 3.8, 9.5], [11.6, 21, 2.4, 8], [11.6, 41, 2.4, 8], [16.3, 13.5, 1.7, 5.5], [16.3, 48.5, 1.7, 5.5]];
  const dens = (r, c) => Math.max(...crowns.map(([br, bc, rr, rc]) => 1 - Math.hypot((r - br) / rr, (c - bc) / rc)));
  const inHouse = (r, c) => (r <= 1 && c >= 28 && c <= 33) || r >= 1 && r <= 13 && c >= 18 && c <= 43 && (r >= 9 || Math.abs(c - 30.5) <= r - 1);
  const LEAF = "&&&%&@&&*&%&";
  const leaves = [];
  for (let r = 0; r < 18; r++) for (let c = 0; c < W; c++) {
    const d = dens(r, c), n = hash(r, c);
    if (inHouse(r, c) || r === 18 || !(d > .16 || (d > 0 && n < d * 5.5))) continue;
    if (r >= 14 && c > 19 && c < 43) continue;                           // keep the trunk and limbs clear
    const shade = (r - 1) / 13 + (c - 6) / 110 + (n - .5) * .45;           // light from the upper left
    leaves.push({ r, c, ch: LEAF[Math.floor(hash(r + 7, c) * LEAF.length)], cls: shade > .66 ? "gd" : shade > .3 ? "g" : "gl", at: hash(c, r + 3) });
  }
  leaves.sort((a, b) => a.at - b.at);                                       // reveal order for the intro

  // ---- House in the crown: flag, shingled roof, attic window, chimney, walls, window, door, lantern
  put(0, 30, "│", "d"); put(0, 31, "▶", "r"); put(1, 30, "│", "d");
  for (let r = 2; r <= 8; r++) {
    const l = 30 - (r - 2), rr = 31 + (r - 2);
    for (let c = l + 1; c < rr; c++) put(r, c, (c + r) % 2 ? "╱" : "╲", "q");
    put(r, l, "╱", "y"); put(r, rr, "╲", "y");
  }
  run(5, 29, "╭──╮", "o"); put(6, 29, "│", "o"); run(6, 30, "▓▓", "lit"); put(6, 32, "│", "o"); run(7, 29, "╰──╯", "o");
  run(3, 35, "▄▄", "r"); run(4, 35, "██", "r");
  run(9, 21, "▀".repeat(20), "o");
  for (let r = 10; r <= 12; r++) { put(r, 23, "│", "o"); put(r, 38, "│", "o"); }
  run(10, 25, "┌─┬─┐", "o"); put(11, 25, "│", "o"); put(11, 26, "▓", "lit"); put(11, 27, "│", "o"); put(11, 28, "▓", "lit"); put(11, 29, "│", "o");
  run(12, 25, "╘", "o"); put(12, 26, "✿", "p"); put(12, 27, "═", "o"); put(12, 28, "✿", "p"); put(12, 29, "╛", "o");
  run(10, 32, "╭──╮", "o"); put(11, 32, "│", "o"); put(11, 34, "•", "y"); put(11, 35, "│", "o"); put(12, 32, "│", "o"); put(12, 35, "│", "o");
  put(10, 39, "╎", "d"); put(11, 39, "▣", "lit");
  run(12, 18, "┌┬─┬─", "o"); run(12, 39, "─┬─┬┐", "o");
  run(13, 17, "▀".repeat(28), "o");

  // ---- Trunk: a fork holding the deck, a wavering bark trunk, flared roots
  const tc = (r) => (r <= 18 ? "v" : r <= 22 ? "b" : "w");
  [[14, 24], [15, 25]].forEach(([r, c]) => { put(r, c, "╲", "v"); put(r, c + 1, "╲", "v"); put(r, 61 - c, "╱", "v"); put(r, 60 - c, "╱", "v"); });
  run(15, 29, "╲  ╱", "v dim"); run(16, 28, "╲▁▁▁▁╱", "v dim"); run(16, 26, "▁▁", "v"); run(16, 34, "▁▁", "v");
  const edges = [[17, 26, 35], [18, 26, 35], [19, 27, 35], [20, 27, 36], [21, 27, 36], [22, 26, 36], [23, 26, 35], [24, 26, 35], [25, 25, 36], [26, 24, 37]];
  let prev = null;
  edges.forEach(([r, l, rr]) => {
    const [pl, pr] = prev || [l, rr];
    put(r, l, l > pl ? "╲" : l < pl ? "╱" : "│", tc(r)); put(r, rr, rr > pr ? "╲" : rr < pr ? "╱" : "│", tc(r));
    for (let c = l + 1; c < rr; c++) {                                     // lit on the left, shadowed on the right
      const f = (c - l) / (rr - l), n = hash(r * 5, c * 3);
      if (f > .7) put(r, c, n < .7 ? "▒" : "░", tc(r) + " bark");
      else if (f > .5) put(r, c, n < .55 ? "░" : " ", tc(r) + " bark");
      else if (n < .3) put(r, c, n < .12 ? "(" : n < .22 ? "╎" : "'", tc(r) + " dim");
    }
    prev = [l, rr];
  });
  run(20, 31, "◖◗", "knot");
  run(27, 15, "╶──┬──╮", "w"); run(27, 22, "╭─╯", "w"); run(27, 25, "▀▀▀▀▀▀▀▀▀▀▀▀", "w"); run(27, 37, "╰─╮", "w"); run(27, 40, "╭──┬──╴", "w");
  run(28, 1, "▔".repeat(60), "s");
  [[28, 5], [28, 11], [28, 16], [28, 45], [28, 50], [28, 56]].forEach(([r, c]) => put(r, c, "ʷ", "gd"));

  // ---- Limbs: each worktree branch grows from the trunk to a lantern
  const H_ = (r, c0, c1) => { const o = []; const d = c1 >= c0 ? 1 : -1; for (let c = c0; c !== c1 + d; c += d) o.push([r, c, "─"]); return o; };
  const limbs = [
    { cls: "w", label: "feat/auth", path: [...H_(17, 25, 23), [16, 22, "╲"], [15, 21, "╲"], ...H_(14, 20, 18)], node: [14, 17], lab: [14, 7] },
    { cls: "o", label: "fix/race", path: [...H_(17, 36, 38), [16, 39, "╱"], [15, 40, "╱"], ...H_(14, 41, 43)], node: [14, 44], lab: [14, 46] },
    { cls: "g", label: "spike/cache", path: [...H_(21, 26, 19), [20, 18, "╲"], [19, 17, "╲"], ...H_(18, 16, 14)], node: [18, 13], lab: [18, 1] },
    { cls: "r", label: "chore/deps", path: [...H_(21, 37, 42), [20, 43, "╱"], [19, 44, "╱"], ...H_(18, 45, 47)], node: [18, 48], lab: [18, 50] },
  ];
  // a few leaves sprouting along each limb
  const STATES = ["work", "work", "wait", "work", "work", "idle", "idle"];
  const stars = [[0, 3], [1, 58], [2, 1], [0, 46], [0, 16], [3, 60]];

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const limbSteps = limbs.reduce((a, b) => a + b.path.length + 2, 0);
  const LEAF_STEPS = 18, total = LEAF_STEPS + limbSteps;
  let grown = reduced ? Infinity : 0, t = 0;
  const falling = [], flies = [[22, 9, 1], [24, 52, -1], [25, 20, 1]];

  const frame = () => {
    const g = base.map((row) => row.map((c) => [...c]));
    stars.forEach(([r, c], i) => { g[r][c] = [(t + i * 4) % 14 < 2 ? "+" : "·", "s"]; });
    // leaves: revealed in a scatter, then rustling, with a gust of light sweeping across
    const shown = grown >= LEAF_STEPS ? leaves.length : Math.ceil(leaves.length * grown / LEAF_STEPS);
    const gust = (t % 46) * 2 - 12;
    for (let i = 0; i < shown; i++) {
      const L = leaves[i];
      let ch = L.ch, cls = L.cls;
      if (!reduced && grown >= total) {
        if (hash(L.r * 31 + t, L.c) < .025) ch = LEAF[(t + L.c) % LEAF.length];
        const dx = L.c - gust - L.r * .6;
        if (dx > -2 && dx < 2) cls = "gl"; else if (dx >= 2 && dx < 4 && cls === "gd") cls = "g";
      }
      g[L.r][L.c] = [ch, cls];
    }
    // chimney smoke
    if (!reduced) for (let k = 0; k < 3; k++) { const ph = (t + k * 2) % 6; if (ph < 4) g[2 - k][36 + k + (ph >> 1)] = [["·", "∘", "○", "◌"][ph], "d"]; }
    else g[1][36] = ["∘", "d"];
    // windows and porch lantern: lit, with a rare flicker
    const winOff = !reduced && t % 53 === 7, lampOff = !reduced && (t % 29 === 3 || t % 29 === 5);
    g.forEach((row, r) => row.forEach((cell, c) => { if (cell[1] === "lit") cell[1] = (r === 11 && c === 39 ? lampOff : winOff) ? "d" : "lit"; }));
    // limbs, grown in sequence after the leaves
    let n = LEAF_STEPS;
    limbs.forEach((b, bi) => {
      const st = reduced ? (bi === 1 ? "wait" : "work") : STATES[(Math.floor(t / 9) + bi * 2) % STATES.length];
      b.path.forEach(([r, c, ch]) => { if (n++ < grown) g[r][c] = [ch, b.cls]; });
      if (n++ < grown) { const [r, c] = b.node; g[r][c] = st === "work" ? ["◉", b.cls + " glow"] : st === "wait" ? ["◈", "y glow"] : ["○", b.cls]; }
      if (n++ < grown) { const [r, c] = b.lab; [...b.label].forEach((ch, i) => (g[r][c + i] = [ch, st === "wait" ? "y" : "d"])); }
      if (!reduced && grown >= total) {
        const period = b.path.length + 16, k = (t + bi * 7) % period;
        if (k < b.path.length) { const [r, c] = b.path[k]; g[r][c] = ["●", "h glow"]; }
      }
    });
    if (!reduced && grown >= total) {
      // a leaf lets go now and then and drifts to the ground
      if (t % 23 === 0) { const L = leaves[Math.floor(hash(t, 9) * leaves.length)]; if (L.r >= 9) falling.push([L.r + 1, L.c, 0]); }
      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i];
        if (t % 2 === 0) { f[0]++; f[2]++; f[1] += f[2] % 4 < 2 ? 1 : -1; }
        if (f[0] >= 28) { falling.splice(i, 1); continue; }
        if (g[f[0]][f[1]] && g[f[0]][f[1]][0] === " ") g[f[0]][f[1]] = [f[2] % 2 ? "," : "'", "g"];
      }
      // fireflies near the ground
      flies.forEach((f, i) => {
        if (t % 3 === i) { f[1] += f[2]; f[0] += hash(t, i) < .5 ? -1 : 1; f[0] = Math.min(26, Math.max(20, f[0])); if (f[1] < 2 || f[1] > 59) f[2] *= -1; }
        if ((t + i * 5) % 11 < 7 && g[f[0]][f[1]][0] === " ") g[f[0]][f[1]] = ["·", "lit"];
      });
    }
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
    timer = setTimeout(step, grown < LEAF_STEPS ? 60 : grown < total ? 40 : 170);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer) timer = setTimeout(step, 300);
    else if (!e.isIntersecting) { clearTimeout(timer); timer = null; }
  }).observe(el);
})();
