export function loadStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // no error handling here
  }
}

export function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // no error handling here
  }
}

export function loadJSON(key, fallback = {}) {
  const raw = loadStorage(key);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  saveStorage(key, JSON.stringify(value));
}

export function clearStoredSettings(preserveKeys = []) {
  const preserve = new Set(preserveKeys);

  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("vram-") && !preserve.has(key)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // no error handling here
  }
}
