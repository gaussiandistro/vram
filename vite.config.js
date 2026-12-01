import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { SEASONS } from "./src/seasons.js";

const PREPAINT_MARKER = "<!-- prepaint -->";
const SEASON_MARKER = "const SEASONS = __SEASON_DATA__;";

function seasonPrepaint() {
  return {
    name: "vram-season-prepaint",

    // TODO: figure out a better way to do this
    transformIndexHtml(html) {
      const source = readFileSync(new URL("./src/prepaint.js", import.meta.url), "utf8");

      if (!source.includes(SEASON_MARKER)) {
        throw new Error(`src/prepaint.js no longer contains: ${SEASON_MARKER}`);
      }

      if (!html.includes(PREPAINT_MARKER)) {
        throw new Error(`index.html no longer contains: ${PREPAINT_MARKER}`);
      }

      const script = source.replace(
        SEASON_MARKER,
        () => `const SEASONS = ${JSON.stringify(SEASONS)};`
      );

      return html.replace(PREPAINT_MARKER, () => `<script>\n${script}\n</script>`);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [seasonPrepaint()],
});
