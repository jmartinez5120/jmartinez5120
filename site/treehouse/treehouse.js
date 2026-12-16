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
