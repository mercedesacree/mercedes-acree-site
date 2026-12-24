// Christmas Mode: falling snow, Santa's sleigh, festive colors and an on/off button.
// It starts on from December 1 to January 6. The rest of the year it starts off,
// and visitors can still turn it on. A visitor's own choice is remembered.
(() => {
  const headerBar = document.querySelector(".header-bar");
  if (!headerBar) return;

  const STORAGE_KEY = "christmas-mode";
  const FLAKES = window.innerWidth < 768 ? 24 : 44;
  const root = document.documentElement;

  const FLAKE_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      <path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M3.2 10.4l3.5-.9-.9-3.5M20.8 13.6l-3.5.9.9 3.5M20.8 10.4l-3.5-.9.9-3.5M3.2 13.6l3.5.9-.9 3.5"/>
    </svg>`;
  const DOT_SVG = `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7"/></svg>`;

  const reindeer = (x, nose) => `
    <g transform="translate(${x} 13)"><g class="xmas-deer">
      <path d="M22 27l6 5 5-2M20 28l5 7 5 0M10 27l-5 6-4-1M12 28l-4 8-5 1" fill="none" stroke="#6f4526" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M7 21l-4-3" stroke="#f3e3cc" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="16" cy="24" rx="10.5" ry="5.6" fill="#8f5d36"/>
      <path d="M21 21l7-10 5 3-6 13z" fill="#8f5d36"/>
      <ellipse cx="33" cy="12" rx="5.4" ry="3.3" transform="rotate(14 33 12)" fill="#8f5d36"/>
      <path d="M30 9c-2-3-3-5-2-9M28.300 5L24.500 3M32 9c0-3 1-5 3-7M32.700 5.500l4-.5" fill="none" stroke="#6f4526" stroke-width="1.500" stroke-linecap="round"/>
      <circle cx="33" cy="11" r=".8" fill="#2b1a0e"/>
      <circle cx="38" cy="13.300" r="${nose === "red" ? 2.2 : 1.3}" fill="${nose === "red" ? "#e02b2b" : "#2b1a0e"}"/>
      <path d="M20 18.500v11" stroke="#b3262e" stroke-width="2"/>
    </g></g>`;

  const SLEIGH_SVG = `
    <svg viewBox="0 0 212 62">
      <path d="M44 23C70 34 80 34 92 34H188" fill="none" stroke="#7a4a1d" stroke-width="1.200"/>
      <path d="M8 21c-2-10 6-16 13-13 8 2 9 12 6 21H11z" fill="#1c6b47"/>
      <path d="M24 30c0-10 4-16 10-16s10 6 10 16z" fill="#d6363d"/>
      <path d="M36 20l9 4" stroke="#d6363d" stroke-width="4.500" stroke-linecap="round"/>
      <circle cx="46" cy="24" r="2.200" fill="#ffffff"/>
      <circle cx="36" cy="9.500" r="4.800" fill="#f1c7a3"/>
      <path d="M32 10c0 7 3 9 6 8 3-1 4-4 3-7-3 1-6 1-9-1z" fill="#ffffff"/>
      <path d="M31 7C30 0 24-1 20 3c5-1 7 2 8 5zM31 7l9 0C39 1 34-2 28 0z" fill="#d6363d"/>
      <path d="M30.500 7.200h10" stroke="#ffffff" stroke-width="2.600" stroke-linecap="round"/>
      <circle cx="20" cy="3.500" r="2.200" fill="#ffffff"/>
      <path d="M6 33C4 25 5 21 1 18c8-2 12 3 13 9h28c5 0 6-4 7-9 8 1 7 9 5 16-2 7-6 9-12 9H18C10 43 7 40 6 33z" fill="#b3262e" stroke="#e0b04a" stroke-width="1.500"/>
      <path d="M17 43v7M42 43v7M5 50h45c7 0 10-3 10-8" fill="none" stroke="#c8942f" stroke-width="2.200" stroke-linecap="round"/>
      ${reindeer(70)}${reindeer(116)}${reindeer(162, "red")}
    </svg>`;

  const between = (min, max) => min + Math.random() * (max - min);

  function buildScene() {
    const scene = document.createElement("div");
    scene.className = "xmas-scene";
    scene.setAttribute("aria-hidden", "true");

    for (let i = 0; i < FLAKES; i += 1) {
      const isDot = i % 3 === 0;
      const fall = between(12, 24);
      const flake = document.createElement("span");
      flake.className = "xmas-flake";
      flake.innerHTML = isDot ? DOT_SVG : FLAKE_SVG;
      flake.style.setProperty("--x", `${between(0, 98)}%`);
      flake.style.setProperty("--size", `${isDot ? between(6, 10) : between(11, 20)}px`);
      flake.style.setProperty("--fade", between(0.45, 0.85).toFixed(2));
      flake.style.setProperty("--fall", `${fall}s`);
      flake.style.setProperty("--delay", `${-between(0, fall)}s`); // negative: already falling on load
      flake.style.setProperty("--sway", `${between(3, 6)}s`);
      flake.style.setProperty("--rest", `${between(5, 100)}vh`);
      scene.append(flake);
    }

    const sleigh = document.createElement("div");
    sleigh.className = "xmas-sleigh";
    sleigh.innerHTML = SLEIGH_SVG;
    scene.append(sleigh);
    document.body.append(scene);
  }

  // Storage can be blocked, for example in some private windows. The button still works then.
  function readChoice() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }
  function saveChoice(on) {
    try {
      localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
    } catch {
      /* not remembered */
    }
  }

  function inSeason(date) {
    return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
  }

  const button = document.createElement("button");
  button.type = "button";
  button.className = "xmas-toggle";
  button.title = "Turn Christmas Mode on or off";
  button.innerHTML = `<span aria-hidden="true">🎄</span><span class="xmas-label">Christmas Mode</span>`;
  headerBar.insertBefore(button, document.querySelector("#menu-button"));

  function setMode(on) {
    if (on && !document.querySelector(".xmas-scene")) buildScene();
    root.classList.toggle("xmas", on);
    button.setAttribute("aria-pressed", String(on));
  }

  button.addEventListener("click", () => {
    const on = !root.classList.contains("xmas");
    setMode(on);
    saveChoice(on);
  });

  const choice = readChoice();
  setMode(choice ? choice === "on" : inSeason(new Date()));
})();
