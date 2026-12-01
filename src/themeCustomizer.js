import { initBackgroundImage, resetBackgroundImage } from "./backgroundImage.js";
import { currentDateTime } from "./clock.js";
import { createDialog } from "./dialog.js";
import { byId, elements } from "./elements.js";
import { INSTALLATION_STORAGE_KEY, resetNotificationSettings } from "./notifications.js";
import { updateMainTracker } from "./render.js";
import { isSecretUnlocked } from "./supabase.js";
import { getSeason, SEASONS } from "./seasons.js";
import { clearStoredSettings } from "./storage.js";
import {
  getThemeSettings,
  hexToRgb,
  parseColor,
  resetThemeToMode,
  rgbToHex,
  updateThemeSettings,
} from "./theme.js";
import { applyTheme } from "./themeApply.js";

const root = document.documentElement;

const SEASON_LOCKED_SECTIONS = [
  "textColorSection",
  "backgroundColorSection",
  "backgroundImageSection",
];

function setGoogleFont(fontName, persist = true) {
  const name = fontName.trim();

  if (!name) return;

  let link = byId("customGoogleFont");

  if (!link) {
    link = document.createElement("link");
    link.id = "customGoogleFont";
    link.rel = "stylesheet";
    document.head.append(link);
  }

  const encodedFamily = encodeURIComponent(name).replace(/%20/g, "+");

  link.href = `https://fonts.googleapis.com/css2?family=${encodedFamily}&display=swap`;

  const safeName = name.replace(/["\\]/g, "");

  root.style.setProperty("--font-family", `"${safeName}", "Roboto Slab", Georgia, serif`);

  if (persist) {
    updateThemeSettings({ font: name });
  }
}

function resetGoogleFont() {
  root.style.removeProperty("--font-family");
  byId("customGoogleFont")?.remove();

  updateThemeSettings({ font: null });

  if (elements.fontInput) elements.fontInput.value = "";
}

function syncEndingEmphasisControl() {
  const checkbox = elements.endingEmphasis;
  if (!checkbox) return;

  checkbox.checked = getThemeSettings().endingEmphasis !== false;

  checkbox.addEventListener("change", () => {
    updateThemeSettings({ endingEmphasis: checkbox.checked });
  });
}

function syncTrackerDisplayControls() {
  const linearProgress = elements.linearProgress;
  const endOfDayCountdown = elements.endOfDayCountdown;

  const applyProgressStyle = () => {
    elements.progressRing?.classList.toggle("line", getThemeSettings().linearProgress === true);
  };

  if (linearProgress) {
    linearProgress.checked = getThemeSettings().linearProgress === true;

    linearProgress.addEventListener("change", () => {
      updateThemeSettings({ linearProgress: linearProgress.checked });
      applyProgressStyle();
    });
  }

  if (endOfDayCountdown) {
    endOfDayCountdown.checked = getThemeSettings().endOfDayCountdown === true;

    endOfDayCountdown.addEventListener("change", () => {
      updateThemeSettings({ endOfDayCountdown: endOfDayCountdown.checked });
      updateMainTracker(currentDateTime());
    });
  }

  applyProgressStyle();
}

function updateSeasonOverrideUI() {
  const season = getSeason(document.documentElement.dataset.season);
  const locked = Boolean(season);

  if (elements.seasonOverrideNote) {
    elements.seasonOverrideNote.textContent = season
      ? `${season.label} is overriding your normal theme.`
      : "";
    elements.seasonOverrideNote.classList.toggle("hidden", !season);
  }

  elements.seasonRestoreNormal?.classList.toggle("hidden", !season);

  for (const id of SEASON_LOCKED_SECTIONS) {
    const section = byId(id);
    if (!section) continue;

    section.classList.toggle("season-locked", locked);

    for (const control of section.querySelectorAll("input, button")) {
      control.disabled = locked;
    }

    for (const hint of section.querySelectorAll(".season-locked-hint")) {
      hint.classList.toggle("hidden", !locked);
    }
  }
}

function buildSeasonOptions() {
  const select = elements.themeSeason;
  if (!select) return;

  for (const option of select.querySelectorAll("option[data-season]")) {
    option.remove();
  }

  const stored = getThemeSettings().season;

  for (const season of SEASONS) {
    if (season.secret && !isSecretUnlocked(season.unlock) && stored !== season.id) continue;

    const option = document.createElement("option");
    option.value = season.id;
    option.dataset.season = "true";
    option.textContent = season.label;
    select.append(option);
  }

  select.value = stored === "off" || getSeason(stored) ? stored : "auto";
}

export function refreshSeasonUI() {
  buildSeasonOptions();
  updateSeasonOverrideUI();
  refreshColorControls();
}

function syncSeasonControls() {
  const select = elements.themeSeason;
  const effects = elements.seasonEffects;

  if (select) {
    buildSeasonOptions();

    select.addEventListener("change", () => {
      updateThemeSettings({ season: select.value });
      applyTheme();
      refreshSeasonUI();
    });
  }

  if (effects) {
    effects.checked = getThemeSettings().seasonEffects !== false;

    effects.addEventListener("change", () => {
      updateThemeSettings({ seasonEffects: effects.checked });
      applyTheme();
    });
  }

  updateSeasonOverrideUI();
}

function resetColorsAndFont() {
  root.style.removeProperty("--text");
  root.style.removeProperty("--background");
  root.style.removeProperty("--font-family");

  byId("customGoogleFont")?.remove();

  if (elements.fontInput) elements.fontInput.value = "";
}

function resetToMode(mode) {
  resetThemeToMode(mode);
  resetColorsAndFont();
  applyTheme();
  refreshSeasonUI();
}

async function resetAllSettings() {
  await Promise.race([
    resetNotificationSettings(),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);

  clearStoredSettings([INSTALLATION_STORAGE_KEY]);

  await Promise.race([resetBackgroundImage(), new Promise((resolve) => setTimeout(resolve, 3000))]);

  window.location.reload();
}

export function initThemeCustomizer() {
  applyTheme();

  if (getThemeSettings().font) {
    setGoogleFont(getThemeSettings().font, false);

    if (elements.fontInput) elements.fontInput.value = getThemeSettings().font;
  }

  syncEndingEmphasisControl();
  syncTrackerDisplayControls();
  syncSeasonControls();
  initBackgroundImage();

  createDialog({
    container: elements.settingsPanel,
    opener: elements.settingsToggle,
    closeButton: elements.settingsClose,
    dismissOnBackdrop: false,
    onOpen: () => {
      updateSeasonOverrideUI();
      syncColorControlsFromCss("themeText", "--text");
      syncColorControlsFromCss("themeBackground", "--background");
    },
  });

  createDialog({
    container: elements.resetConfirmOverlay,
    opener: elements.resetAll,
    closeButton: elements.resetConfirmCancel,
    initialFocus: elements.resetConfirmCancel,
  });

  elements.seasonRestoreNormal?.addEventListener("click", () => {
    updateThemeSettings({ season: "off" });
    applyTheme();
    refreshSeasonUI();
  });

  function applyFontFromInput() {
    const fontName = elements.fontInput?.value.trim();

    if (fontName) setGoogleFont(fontName);
  }

  elements.fontApply?.addEventListener("click", applyFontFromInput);

  elements.fontInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") applyFontFromInput();
  });

  elements.fontReset?.addEventListener("click", resetGoogleFont);

  setupColorControl({ key: "textColor", cssVariable: "--text", prefix: "themeText" });
  setupColorControl({
    key: "backgroundColor",
    cssVariable: "--background",
    prefix: "themeBackground",
  });

  elements.resetLight?.addEventListener("click", () => resetToMode("light"));
  elements.resetDark?.addEventListener("click", () => resetToMode("dark"));

  elements.resetConfirmAccept?.addEventListener("click", () => {
    if (elements.resetConfirmAccept) elements.resetConfirmAccept.disabled = true;
    void resetAllSettings();
  });

  refreshColorControls();
}
const FALLBACK_COLOUR = { r: 0, g: 0, b: 0 };

function readCssColor(variable) {
  return parseColor(getComputedStyle(root).getPropertyValue(variable)) ?? FALLBACK_COLOUR;
}

function syncControls(prefix, rgb) {
  const fields = {
    red: byId(`${prefix}R`),
    green: byId(`${prefix}G`),
    blue: byId(`${prefix}B`),
    redOutput: byId(`${prefix}ROutput`),
    greenOutput: byId(`${prefix}GOutput`),
    blueOutput: byId(`${prefix}BOutput`),
    hexInput: byId(`${prefix}Hex`),
    swatch: byId(`${prefix}Swatch`),
    preview: byId(`${prefix}Preview`),
  };

  const values = { r: rgb.r, g: rgb.g, b: rgb.b };

  if (fields.red) fields.red.value = String(values.r);
  if (fields.green) fields.green.value = String(values.g);
  if (fields.blue) fields.blue.value = String(values.b);

  if (fields.redOutput) fields.redOutput.value = String(values.r);
  if (fields.greenOutput) fields.greenOutput.value = String(values.g);
  if (fields.blueOutput) fields.blueOutput.value = String(values.b);

  const hex = rgbToHex(values);

  if (fields.hexInput) fields.hexInput.value = hex;
  if (fields.swatch) fields.swatch.value = hex;
  if (fields.preview) fields.preview.style.backgroundColor = hex;
}

export function syncColorControlsFromCss(prefix, cssVariable) {
  syncControls(prefix, readCssColor(cssVariable));
}

export function refreshColorControls() {
  requestAnimationFrame(() => {
    syncColorControlsFromCss("themeText", "--text");
    syncColorControlsFromCss("themeBackground", "--background");
  });
}

export function setupColorControl({ key, cssVariable, prefix }) {
  const red = byId(`${prefix}R`);
  const green = byId(`${prefix}G`);
  const blue = byId(`${prefix}B`);
  const hexInput = byId(`${prefix}Hex`);
  const redOutput = byId(`${prefix}ROutput`);
  const greenOutput = byId(`${prefix}GOutput`);
  const blueOutput = byId(`${prefix}BOutput`);
  const swatch = byId(`${prefix}Swatch`);
  const resetButton = byId(`${prefix}Reset`);

  if (!red || !green || !blue || !hexInput || !redOutput || !greenOutput || !blueOutput) {
    return;
  }

  function apply(rgb) {
    root.style.setProperty(cssVariable, rgbToHex(rgb));

    updateThemeSettings({ [key]: rgbToHex(rgb) });
    applyTheme();

    syncControls(prefix, rgb);
  }

  for (const slider of [red, green, blue]) {
    slider.addEventListener("input", () => {
      apply({ r: Number(red.value), g: Number(green.value), b: Number(blue.value) });
    });
  }

  hexInput.addEventListener("input", () => {
    const rgb = hexToRgb(hexInput.value);

    if (rgb) apply(rgb);
  });

  hexInput.addEventListener("blur", () => {
    const rgb = hexToRgb(hexInput.value);

    syncControls(prefix, rgb ?? readCssColor(cssVariable));
  });

  swatch?.addEventListener("input", () => {
    const rgb = hexToRgb(swatch.value);

    if (rgb) apply(rgb);
  });

  resetButton?.addEventListener("click", () => {
    root.style.removeProperty(cssVariable);

    updateThemeSettings({ [key]: null });
    applyTheme();

    requestAnimationFrame(() => syncControls(prefix, readCssColor(cssVariable)));
  });

  syncControls(prefix, readCssColor(cssVariable));
}
