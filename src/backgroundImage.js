import { elements } from "./elements.js";
import { logError } from "./logger.js";
import { getThemeSettings, rgbToHex, updateThemeSettings } from "./theme.js";
import { applyTheme, currentLayerUrl, releaseLayerImage, setLayerImage } from "./themeApply.js";

const BACKGROUND_IMAGE_ID = "custom";
const MAX_FILE_BYTES = 25 * 1024 * 1024;

let hydratedId = null;

function setStatus(message) {
  if (elements.backgroundImageStatus) elements.backgroundImageStatus.textContent = message;
}

function refreshPreview() {
  const preview = elements.backgroundImagePreview;
  if (!preview) return;

  const url = currentLayerUrl();

  preview.classList.toggle("hidden", !url);

  if (url) preview.src = url;
  else preview.removeAttribute("src");
}

function syncControls() {
  const { backgroundImage } = getThemeSettings();
  const hasImage = Boolean(backgroundImage);

  if (elements.backgroundImageRemove) elements.backgroundImageRemove.disabled = !hasImage;

  refreshPreview();
}

function setPreviewControlsBusy(busy) {
  if (elements.backgroundImageChoose) elements.backgroundImageChoose.disabled = busy;
  if (elements.backgroundImageInput) elements.backgroundImageInput.disabled = busy;
  if (elements.backgroundImageRemove) elements.backgroundImageRemove.disabled = busy;
}

export async function setBackgroundImageFromFile(file) {
  if (!file.type.startsWith("image/")) return setStatus("That file isn't an image.");
  if (file.size > MAX_FILE_BYTES) return setStatus("That image is larger than 25 MB.");

  setPreviewControlsBusy(true);
  setStatus("Preparing your image…");

  try {
    const { blob, colour } = await prepareBackgroundImage(file);
    await saveBackgroundImage(BACKGROUND_IMAGE_ID, blob);

    setLayerImage(blob);
    hydratedId = BACKGROUND_IMAGE_ID;

    updateThemeSettings({ backgroundImage: BACKGROUND_IMAGE_ID, backgroundImageColor: colour });
    applyTheme();
    setStatus("");
  } catch (error) {
    logError("Failed to save the background image.", error);
    setStatus("That image couldn't be used. Try a different file.");
  } finally {
    setPreviewControlsBusy(false);
    syncControls();
  }
}

export async function removeBackgroundImage({ announce = true } = {}) {
  try {
    await deleteBackgroundImage(BACKGROUND_IMAGE_ID);
  } catch (error) {
    logError("Failed to delete the background image.", error);
  }

  releaseLayerImage();
  hydratedId = null;

  updateThemeSettings({ backgroundImage: null, backgroundImageColor: null });
  applyTheme();
  syncControls();

  if (announce) setStatus("Removed your background image.");
}

export async function resetBackgroundImage() {
  releaseLayerImage();
  hydratedId = null;

  try {
    await clearBackgroundImages();
  } catch (error) {
    logError("Failed to clear saved background images.", error);
  }
}

export async function hydrateBackgroundImage() {
  const { backgroundImage } = getThemeSettings();

  if (!backgroundImage) {
    releaseLayerImage();
    hydratedId = null;
    applyTheme();

    return;
  }

  if (hydratedId === backgroundImage && currentLayerUrl()) {
    syncControls();

    return;
  }

  try {
    const blob = await loadBackgroundImage(backgroundImage);

    if (!blob) {
      updateThemeSettings({ backgroundImage: null, backgroundImageColor: null });
      applyTheme();
      syncControls();

      return;
    }

    setLayerImage(blob);
    hydratedId = backgroundImage;
    applyTheme();
    syncControls();
  } catch (error) {
    logError("Failed to load the background image.", error);
    setStatus("Could not load your saved background image.");
  }
}

export function initBackgroundImage() {
  if (!elements.backgroundImageSection) return;

  elements.backgroundImageChoose?.addEventListener("click", () => {
    elements.backgroundImageInput?.click();
  });

  elements.backgroundImageInput?.addEventListener("change", () => {
    const [file] = elements.backgroundImageInput.files ?? [];
    elements.backgroundImageInput.value = "";

    if (file) void setBackgroundImageFromFile(file);
  });

  elements.backgroundImageRemove?.addEventListener("click", () => {
    void removeBackgroundImage();
  });

  syncControls();
  void hydrateBackgroundImage();
}

const DATABASE_NAME = "vram-media";
const DATABASE_VERSION = 1;
const STORE_NAME = "backgrounds";

const MAX_EDGE_PX = 2000;
const ENCODE_QUALITY = 0.82;

let databasePromise = null;

function openDatabase() {
  if (!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB is not available."));

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}

function runTransaction(mode, run) {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, mode);
        const request = run(transaction.objectStore(STORE_NAME));

        transaction.oncomplete = () => resolve(request?.result ?? null);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      })
  );
}

export function saveBackgroundImage(id, blob) {
  return runTransaction("readwrite", (store) => store.put(blob, id));
}

export function loadBackgroundImage(id) {
  return runTransaction("readonly", (store) => store.get(id));
}

export function deleteBackgroundImage(id) {
  return runTransaction("readwrite", (store) => store.delete(id));
}

export function clearBackgroundImages() {
  return runTransaction("readwrite", (store) => store.clear());
}

async function decodeImage(file) {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file);
    } catch {
      // no error handling here
    }
  }

  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function averageColour(canvas) {
  const sampler = document.createElement("canvas");
  sampler.width = 4;
  sampler.height = 4;

  const context = sampler.getContext("2d", { willReadFrequently: true });
  context.drawImage(canvas, 0, 0, sampler.width, sampler.height);

  const { data } = context.getImageData(0, 0, sampler.width, sampler.height);
  const pixels = data.length / 4;

  let red = 0;
  let green = 0;
  let blue = 0;

  for (let index = 0; index < data.length; index += 4) {
    red += data[index];
    green += data[index + 1];
    blue += data[index + 2];
  }

  return rgbToHex({ r: red / pixels, g: green / pixels, b: blue / pixels });
}

function encodeCanvas(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the image."))),
      "image/webp",
      ENCODE_QUALITY
    );
  });
}

export async function prepareBackgroundImage(file) {
  const source = await decodeImage(file);
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(source.width, source.height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));

  const context = canvas.getContext("2d");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);

  if (typeof source.close === "function") source.close();

  const colour = averageColour(canvas);

  return { blob: await encodeCanvas(canvas), colour };
}
