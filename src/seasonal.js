import { isSecretUnlocked, unlockSecret } from "./supabase.js";
import { updateThemeSettings } from "./theme.js";
import { applyTheme } from "./themeApply.js";
import { refreshSeasonUI } from "./themeCustomizer.js";

const PI_DIGITS =
  "314159265358979323846264338327950288419716939937510" +
  "58209749445923078164062862089986280348253421170679" +
  "82148086513282306647093844609550582231725359408128" +
  "48111745028410270193852110555964462294895493038196";

const MESSAGES = [
  [50, "Stop typing pi and get back to work"],
  [20, "Wow. NASA doesn't even use this many"],
  [10, "Pretty good!"],
  [5, "Respectable. You can do better though!"],
  [0, "Give it another try."],
];

export function initPumpkinPie() {
  const status = document.getElementById("pumpkinPieStatus");
  const input = document.getElementById("pumpkinPieInput");
  const retry = document.getElementById("pumpkinPieRetry");
  const instructions = status.textContent;

  input.addEventListener("input", () => {
    const entry = input.value.replace(/[^0-9.]/g, "");
    const hasDecimal = entry.startsWith("3.");
    const digits = entry.replaceAll(".", "");
    let score = 0;

    while (score < digits.length && digits[score] === PI_DIGITS[score]) {
      score++;
    }

    input.value = hasDecimal ? `3.${digits.slice(1, score)}` : digits.slice(0, score);
    if (score === digits.length && score < PI_DIGITS.length) return;

    const [, message] = MESSAGES.find(([minimum]) => score >= minimum);
    const nextDigit = PI_DIGITS[score];
    const hint = nextDigit ? `\nThe next digit was ${nextDigit}.` : "";
    status.textContent = `${score} correct. ${message}${hint}`;
    input.readOnly = true;
    retry.hidden = false;
    retry.focus();
  });

  retry.addEventListener("click", () => {
    input.value = "";
    input.readOnly = false;
    status.textContent = instructions;
    retry.hidden = true;
    input.focus();
  });
}
export function initThanksgivingTurkey() {
  const turkey = document.querySelector(".thanksgiving-turkey");
  if (!turkey) return;

  const button = turkey.querySelector("button");
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");

  function stopRun() {
    turkey.classList.remove("running");
  }

  turkey.addEventListener("animationend", stopRun);
  turkey.addEventListener("animationcancel", stopRun);
  button.addEventListener("click", () => {
    const audio = new Audio("/sounds/gobble.mp3");
    audio.play().catch(() => {});
  });

  function scheduleRun() {
    setTimeout(
      () => {
        const theme = document.documentElement.dataset;

        if (
          !document.hidden &&
          theme.season === "thanksgiving" &&
          theme.seasonEffects !== "off" &&
          motion.matches
        ) {
          turkey.classList.add("running");
        }

        scheduleRun();
      },
      1000 + Math.random() * 3000
    );
  }

  scheduleRun();
}

const SECRET_KEY = "pumpkinPact";
const SECRET_SEASON = "jackolantern";

const TAPS_REQUIRED = 5;
const TAP_WINDOW_MS = 3000;
const FLARE_MS = 2400;
const TOAST_MS = 4600;

const CANDY_COLORS = ["#ff9d3c", "#ffd166", "#f6e7cf", "#e2711d", "#c9a227"];

const SOUNDS = [
  "/sounds/cs1.mp3",
  "/sounds/cs2.mp3",
  "/sounds/cs3.mp3",
  "/sounds/cs4.mp3",
  "/sounds/cs5.mp3",
  "/sounds/cs6.mp3",
  "/sounds/cs7.mp3",
  "/sounds/cs8.mp3",
  "/sounds/cs9.mp3",
];

let tapTimes = [];
let flareTimer;

function createCandyBurst() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const burst = document.createElement("div");
  burst.className = "season-candy-burst";
  burst.setAttribute("aria-hidden", "true");

  for (let index = 0; index < 18; index += 1) {
    const candy = document.createElement("span");
    const angle = (Math.PI * 2 * index) / 18 + Math.random() * 0.35;
    const distance = 90 + Math.random() * 190;

    candy.className = "season-candy";
    candy.style.setProperty("--candy-x", `${Math.cos(angle) * distance}px`);
    candy.style.setProperty("--candy-y", `${Math.sin(angle) * distance - 50}px`);
    candy.style.setProperty("--candy-r", `${Math.round(Math.random() * 720 - 360)}deg`);
    candy.style.setProperty("--candy-delay", `${Math.random() * 0.12}s`);
    candy.style.setProperty("--candy-color", CANDY_COLORS[index % CANDY_COLORS.length]);

    burst.append(candy);
  }

  document.body.append(burst);
  setTimeout(() => burst.remove(), 2600);
}

function showToast(message) {
  document.querySelector(".season-toast")?.remove();

  const toast = document.createElement("div");
  toast.className = "season-toast";
  toast.setAttribute("role", "status");
  toast.textContent = message;
  document.body.append(toast);

  setTimeout(() => toast.remove(), TOAST_MS);
}

function playFlare() {
  const root = document.documentElement;

  root.classList.remove("pumpkin-pact");
  void root.offsetWidth;
  root.classList.add("pumpkin-pact");

  clearTimeout(flareTimer);
  flareTimer = setTimeout(() => root.classList.remove("pumpkin-pact"), FLARE_MS);

  createCandyBurst();
}

function unlockPact() {
  const firstUnlock = !isSecretUnlocked(SECRET_KEY);

  playFlare();

  if (!firstUnlock) return;

  unlockSecret(SECRET_KEY);

  updateThemeSettings({ season: SECRET_SEASON });
  applyTheme();
  refreshSeasonUI();

  showToast("The patch accepts you. Jack-o'-lantern theme unlocked.");
  //showToast("The day of the spooky draws near...");
}

function isPumpkinAt(x, y) {
  return document.elementsFromPoint(x, y).some((element) => element.closest?.(".season-pumpkin"));
}

function isSeasonSpooky() {
  const season = document.documentElement.dataset.season;

  return season === "halloween" || season === SECRET_SEASON;
}

export function initPumpkinPact() {
  document.addEventListener("click", (event) => {
    if (!isSeasonSpooky()) return;

    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const pumpkin = target.closest(".season-pumpkin");
    const onPumpkin =
      pumpkin || (target === document.body && isPumpkinAt(event.clientX, event.clientY));

    if (onPumpkin) {
      const now = Date.now();

      tapTimes = tapTimes.filter((time) => now - time < TAP_WINDOW_MS);
      tapTimes.push(now);

      if (tapTimes.length >= TAPS_REQUIRED) {
        tapTimes = [];
        unlockPact();
      }

      return;
    }

    const soundTarget = pumpkin || target.closest(".season-ghost");
    if (!soundTarget) return;

    const sound = SOUNDS[Math.floor(Math.random() * SOUNDS.length)];
    new Audio(sound).play().catch(() => {});
  });
}
