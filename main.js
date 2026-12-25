const menuButton = document.querySelector("#menu-button");
const mobileNav = document.querySelector("#mobile-nav");

menuButton?.addEventListener("click", () => {
  const open = mobileNav.hasAttribute("hidden");
  mobileNav.toggleAttribute("hidden", !open);
  menuButton.setAttribute("aria-expanded", open ? "true" : "false");
  menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mobileNav.hidden = true;
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Open menu");
  });
});

document.querySelectorAll("[data-optional-image]").forEach((img) => {
  const frame = img.closest("[data-media]");
  const probe = new Image();
  probe.onload = () => {
    if (frame) frame.hidden = false;
  };
  probe.onerror = () => {
    if (frame) frame.hidden = true;
  };
  probe.src = img.getAttribute("src") || "";
});

const demo = document.querySelector("#demo");
demo?.addEventListener(
  "error",
  () => {
    demo.controls = false;
    demo.classList.add("is-missing");
  },
  true,
);

const form = document.querySelector("#contact-form");
const success = document.querySelector("#form-success");
const formError = document.querySelector("#form-error");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const organization = String(data.get("organization") || "").trim();
  const email = String(data.get("email") || "").trim();
  const message = String(data.get("message") || "").trim();
  const errors = {};

  if (!name) errors.name = "Please add your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Please add a valid email.";
  if (!message) errors.message = "Please add a short message.";

  setFieldErrors(errors);
  formError.hidden = true;

  if (Object.keys(errors).length > 0) return;

  data.set("form-name", "contact");
  data.set("name", name);
  data.set("organization", organization);
  data.set("email", email);
  data.set("message", message);

  const submit = form.querySelector("[type='submit']");
  submit.disabled = true;

  try {
    const response = await fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(data).toString(),
    });
    if (!response.ok) throw new Error("Netlify rejected the note");
    form.hidden = true;
    success.hidden = false;
  } catch {
    showFormError("Something went wrong sending your note. Please try again in a moment.");
    submit.disabled = false;
  }
});

function setFieldErrors(errors) {
  for (const field of ["name", "email", "message"]) {
    const note = document.querySelector(`[data-error-for='${field}']`);
    const input = document.querySelector(`#contact-${field}`);
    if (!note || !input) continue;
    note.textContent = errors[field] || "";
    note.hidden = !errors[field];
    input.setAttribute("aria-invalid", errors[field] ? "true" : "false");
  }
}

function showFormError(text) {
  formError.textContent = text;
  formError.hidden = false;
}

// Hero stats: numbers count up from zero, and "MVP" rolls up through the alphabet from "AAA".
// The final values live in index.html, so they still show without JavaScript or with reduced motion.
const counters = [...document.querySelectorAll("[data-count]")].map((element) => {
  const text = element.textContent.trim();
  const decimals = (text.split(".")[1] || "").length;
  const frame = Number.isNaN(Number(text))
    ? (t) => text.replace(/[A-Z]/g, (c) => String.fromCharCode(65 + Math.round((c.charCodeAt(0) - 65) * t)))
    : (t) => (Number(text) * t).toFixed(decimals);
  return { element, text, frame };
});

if (counters.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const duration = 1800;
  let start;
  const tick = (now) => {
    start ??= now;
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - (1 - progress) ** 3;
    counters.forEach(({ element, text, frame }) => {
      element.textContent = progress < 1 ? frame(eased) : text;
    });
    if (progress < 1) requestAnimationFrame(tick);
  };
  counters.forEach(({ element, frame }) => (element.textContent = frame(0)));
  requestAnimationFrame(tick);
}
