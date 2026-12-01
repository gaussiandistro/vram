/* global __SEASON_DATA__ */
(() => {
  const root = document.documentElement;
  const SEASONS = __SEASON_DATA__;

  let settings = {};
  let legacyMode = null;

  try {
    const stored = JSON.parse(localStorage.getItem("vram-theme-settings"));
    if (stored && typeof stored === "object") settings = stored;
    legacyMode = localStorage.getItem("vram-theme");
  } catch {
    // no error handling here
  }

  const mode = settings.mode || legacyMode;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  root.dataset.theme = mode === "light" || mode === "dark" ? mode : prefersDark ? "dark" : "light";

  const today = new Date();
  const todayKey = (today.getMonth() + 1) * 100 + today.getDate();
  const preference = settings.season;

  function inWindow(season) {
    const start = season.start[0] * 100 + season.start[1];
    const end = season.end[0] * 100 + season.end[1];

    return start <= end
      ? todayKey >= start && todayKey <= end
      : todayKey >= start || todayKey <= end;
  }

  let season = null;

  if (preference && preference !== "auto" && preference !== "off") {
    season = SEASONS.find((candidate) => candidate.id === preference) || null;
  }

  if (!season && preference !== "off") {
    season = SEASONS.find((candidate) => !candidate.secret && inWindow(candidate)) || null;
  }

  if (season) {
    root.dataset.season = season.id;
    if (season.mode) root.dataset.theme = season.mode;
  } else {
    const background =
      settings.backgroundImage && settings.backgroundImageColor
        ? settings.backgroundImageColor
        : settings.backgroundColor;

    if (background) root.style.setProperty("--background", background);
    if (settings.textColor) root.style.setProperty("--text", settings.textColor);
  }

  if (settings.seasonEffects === false) root.dataset.seasonEffects = "off";
})();
