import { loadJSON, loadStorage, removeStorage, saveJSON } from "./storage.js";

const FULL_HEX_PATTERN = /^#[0-9a-f]{6}$/i;
const SHORT_HEX_PATTERN = /^#[0-9a-f]{3}$/i;

export function normalizeHex(value) {
  let hex = String(value).trim();

  if (!hex.startsWith("#")) hex = `#${hex}`;

  if (SHORT_HEX_PATTERN.test(hex)) {
    hex =
      "#" +
      hex
        .slice(1)
        .split("")
        .map((character) => character + character)
        .join("");
  }

  return FULL_HEX_PATTERN.test(hex) ? hex.toLowerCase() : null;
}

export function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;

  return {
    r: Number.parseInt(normalized.slice(1, 3), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    b: Number.parseInt(normalized.slice(5, 7), 16),
  };
}

function clampChannel(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function rgbToHex({ r, g, b }) {
  return `#${[r, g, b]
    .map((channel) => clampChannel(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function parseColor(value) {
  const text = String(value ?? "").trim();
  const hex = hexToRgb(text);

  if (hex) return hex;

  // Handles formats such as:
  // rgb(17, 17, 17)
  // rgb(17 17 17)
  const numbers = text.match(/[\d.]+/g);
  if (!numbers || numbers.length < 3) return null;

  return {
    r: clampChannel(Number(numbers[0])),
    g: clampChannel(Number(numbers[1])),
    b: clampChannel(Number(numbers[2])),
  };
}

export const THEME_SETTINGS_STORAGE_KEY = "vram-theme-settings";
const LEGACY_THEME_STORAGE_KEY = "vram-theme";

const THEMES = new Set(["light", "dark"]);

export const DEFAULT_THEME_SETTINGS = {
  mode: null,
  textColor: null,
  backgroundColor: null,
  font: null,
  season: "auto",
  seasonEffects: true,
  endingEmphasis: true,
  linearProgress: false,
  endOfDayCountdown: false,
  backgroundImage: null,
  backgroundImageColor: null,
};

const COLOUR_KEYS = ["textColor", "backgroundColor", "backgroundImageColor"];

function sanitizeSettings(stored) {
  const settings = { ...stored };

  if (!THEMES.has(settings.mode)) delete settings.mode;

  for (const key of COLOUR_KEYS) {
    const hex = typeof settings[key] === "string" ? normalizeHex(settings[key]) : null;

    if (hex) settings[key] = hex;
    else delete settings[key];
  }

  if (typeof settings.font === "string") {
    const font = settings.font.trim();

    if (font) settings.font = font;
    else delete settings.font;
  }

  return settings;
}

function loadSettings() {
  let parsed = loadJSON(THEME_SETTINGS_STORAGE_KEY);

  // this is just a one-item migration from the legacy storage key
  if (!parsed.mode) {
    const legacy = loadStorage(LEGACY_THEME_STORAGE_KEY);
    if (THEMES.has(legacy)) parsed = { ...parsed, mode: legacy };
  }

  return sanitizeSettings(parsed);
}

let settings = loadSettings();

function persistSettings() {
  saveJSON(THEME_SETTINGS_STORAGE_KEY, settings);
  removeStorage(LEGACY_THEME_STORAGE_KEY);
}

if (loadStorage(LEGACY_THEME_STORAGE_KEY)) persistSettings();

export function getThemeSettings() {
  return settings;
}

export function reloadThemeSettings() {
  settings = loadSettings();
}

export function updateThemeSettings(patch) {
  settings = sanitizeSettings({ ...settings, ...patch });
  persistSettings();
}

export function replaceThemeSettings(next) {
  settings = sanitizeSettings(next && typeof next === "object" ? next : {});
  persistSettings();
}

export function resetThemeToMode(mode) {
  const current = getThemeSettings();

  replaceThemeSettings({
    mode,
    season: "off",
    endingEmphasis: current.endingEmphasis,
    linearProgress: current.linearProgress,
    endOfDayCountdown: current.endOfDayCountdown,
    seasonEffects: current.seasonEffects,
    backgroundImage: current.backgroundImage ?? null,
    backgroundImageColor: current.backgroundImageColor ?? null,
  });
}
