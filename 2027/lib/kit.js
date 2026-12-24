// Shared by every sketch. It seeds p5's randomness, adds the keyboard
// shortcuts and writes the caption under the canvas.
//
//   S  save a full-size PNG, with the day and seed in its name
//   P  save a small preview.png for the index page
//   R  reload with a new seed
//
// The seed lives in the address bar (?seed=123), so a link or a saved file
// name is enough to get the same picture back. Sketches can read it as SEED.

const SEED = readSeed();

function readSeed() {
  const fromUrl = new URLSearchParams(location.search).get("seed");
  if (/^\d{1,9}$/.test(fromUrl ?? "")) return Number(fromUrl);
  return Math.floor(Math.random() * 1000000);
}

(() => {
  const PREVIEW_SIZE = 600;
  const folder = location.pathname.match(/\/days\/([^/]+)\//)?.[1] ?? "sketch";
  const theme = THEMES.find((t) => String(t.day).padStart(2, "0") === folder);
  const name = theme ? `Day ${theme.day}` : folder;
  let sketch;

  try {
    history.replaceState(null, "", `?seed=${SEED}`);
  } catch {
    // Some browsers refuse this for files opened from disk. The caption
    // still shows the seed.
  }

  // Seed random() and noise() just before each sketch's setup() runs.
  p5.registerAddon((p5, fn, lifecycles) => {
    lifecycles.presetup = function () {
      sketch = this;
      this.randomSeed(SEED);
      this.noiseSeed(SEED);
    };
  });

  function saveFull() {
    const prefix = theme ? `day-${folder}` : folder;
    sketch.saveCanvas(`genuary-2027-${prefix}-seed-${SEED}`, "png");
  }

  function savePreview() {
    const source = sketch.canvas;
    const scale = PREVIEW_SIZE / Math.min(source.width, source.height);
    const small = document.createElement("canvas");
    small.width = Math.round(source.width * scale);
    small.height = Math.round(source.height * scale);
    const context = small.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, small.width, small.height);

    const link = document.createElement("a");
    link.download = "preview.png";
    link.href = small.toDataURL("image/png");
    link.click();
  }

  function reroll() {
    location.search = `?seed=${Math.floor(Math.random() * 1000000)}`;
  }

  const shortcuts = { s: saveFull, p: savePreview, r: reroll };

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.target.closest?.("input, textarea, select")) return;
    if (!sketch?.canvas) return;
    shortcuts[event.key.toLowerCase()]?.();
  });

  window.addEventListener("DOMContentLoaded", () => {
    document.title = theme ? `${name}: ${theme.title}` : name;

    const caption = document.createElement("footer");
    const about = document.createElement("p");
    const back = document.createElement("a");
    back.href = "../../index.html";
    back.textContent = "All days";
    about.append(back, ` / ${name}`);
    if (theme) about.append(` / ${theme.title} ${theme.detail ?? ""}`);

    const keys = document.createElement("p");
    keys.textContent = `Seed ${SEED} / S save / P preview / R new seed`;

    caption.append(about, keys);
    document.body.append(caption);
  });
})();
