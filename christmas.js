// The Christmas morning welcome: a full-screen greeting over an animated winter night.
// It opens by itself from December 1 to January 6. The "Christmas Surprise" button replays it anytime.
// The animation is in christmas-scene.js and the styles are in christmas.css.
// To remove it all, delete the christmas* files and their three tags in index.html.
//
// Music: "Jingle Bells Calm" Kevin MacLeod (incompetech.com)
// Licensed under Creative Commons: By Attribution 4.0
// https://creativecommons.org/licenses/by/4.0/
(() => {
  const VOLUME = 0.65;
  const FADE_IN = 3000; // milliseconds
  const FADE_OUT = 1200;

  const overlay = document.createElement("div");
  overlay.className = "xmas-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "xmas-title");
  overlay.setAttribute("aria-describedby", "xmas-message");
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="xmas-card" tabindex="-1">
      <h2 id="xmas-title">Merry Christmas, Mercedes</h2>
      <p id="xmas-message">To our Eagle Scout &amp; future Claude Corps Fellow — have the most magical Christmas morning!</p>
      <div class="xmas-actions">
        <button type="button" class="xmas-play">🎵 Play Christmas Music</button>
        <button type="button" class="xmas-enter">Enter Portfolio →</button>
      </div>
    </div>
    <p class="xmas-credit">
      <a href="https://incompetech.com/" target="_blank" rel="noopener noreferrer" title="Jingle Bells Calm, by Kevin MacLeod (incompetech.com)">Music: Kevin MacLeod</a>,
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" title="Creative Commons: By Attribution 4.0">CC-BY</a>
    </p>
    <audio src="./christmas-music.mp3" loop preload="metadata"></audio>`;

  const replay = document.createElement("button");
  replay.type = "button";
  replay.className = "xmas-replay";
  replay.textContent = "🎄 Christmas Surprise";

  document.body.append(overlay, replay);

  const card = overlay.querySelector(".xmas-card");
  const playButton = overlay.querySelector(".xmas-play");
  const audio = overlay.querySelector("audio");
  const scene = window.createChristmasScene?.(overlay);

  /* ---------- Music ---------- */

  let music = "off"; // "off", "on" or "muted"
  let fadeTimer = 0;

  function showMusic(state) {
    music = state;
    playButton.textContent = { off: "🎵 Play Christmas Music", on: "🔊 Mute Music", muted: "🔇 Unmute Music" }[state];
  }

  // iPhones ignore volume changes from a web page, so there the music starts and stops without the fade.
  function fadeTo(target, time, done) {
    clearInterval(fadeTimer);
    const from = audio.volume;
    const began = performance.now();
    fadeTimer = setInterval(() => {
      const t = Math.min(1, (performance.now() - began) / time);
      audio.volume = from + (target - from) * t;
      if (t < 1) return;
      clearInterval(fadeTimer);
      done?.();
    }, 40);
  }

  async function startMusic() {
    if (music !== "off") return;
    showMusic("on");
    audio.muted = false;
    audio.currentTime = 0;
    audio.volume = 0;
    fadeTo(VOLUME, FADE_IN);
    try {
      await audio.play();
    } catch {
      if (music === "off" || !audio.paused) return; // closed again before it started
      clearInterval(fadeTimer);
      showMusic("off");
    }
  }

  function stopMusic() {
    if (music === "off") return;
    showMusic("off");
    fadeTo(0, FADE_OUT, () => audio.pause());
  }

  playButton.addEventListener("click", () => {
    if (music === "off") {
      startMusic();
      return;
    }
    audio.muted = music === "on";
    showMusic(audio.muted ? "muted" : "on");
  });
  card.addEventListener("click", (event) => {
    if (!event.target.closest("button")) startMusic();
  });
  document.addEventListener("visibilitychange", () => {
    if (music === "off") return;
    if (document.hidden) audio.pause();
    else audio.play().catch(() => showMusic("off"));
  });

  /* ---------- Opening and closing ---------- */

  let closeTimer = 0;

  // While the overlay is open, keyboards and screen readers skip the page behind it.
  function lockPage(locked) {
    document.documentElement.classList.toggle("xmas-open", locked);
    for (const part of document.querySelectorAll("body > header, body > main, body > footer")) part.inert = locked;
  }

  function open() {
    clearTimeout(closeTimer);
    overlay.classList.remove("is-leaving");
    overlay.hidden = false;
    replay.hidden = true;
    lockPage(true);
    scene?.start();
    card.focus({ preventScroll: true });
  }

  function close() {
    if (overlay.hidden || overlay.classList.contains("is-leaving")) return;
    overlay.classList.add("is-leaving");
    stopMusic();
    lockPage(false);
    replay.hidden = false;
    replay.focus({ preventScroll: true });
    closeTimer = setTimeout(() => {
      overlay.hidden = true;
      scene?.stop();
    }, FADE_OUT);
  }

  overlay.querySelector(".xmas-enter").addEventListener("click", close);
  replay.addEventListener("click", open);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });

  const today = new Date();
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6);
  if (inSeason) {
    open();
    // This file runs before the rest of the page exists, so lock the page again once it does.
    document.addEventListener("DOMContentLoaded", () => lockPage(!overlay.hidden && !overlay.classList.contains("is-leaving")));
  }
})();
