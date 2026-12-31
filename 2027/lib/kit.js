// Shared by every sketch. It seeds p5's randomness, adds the keyboard
// shortcuts and writes the caption under the canvas.
//
//   S  save an SVG, with the day and seed in its name
//   P  save a full-size PNG, named the same way
//   I  save a small preview.png for the index page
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
  const SVG_SCALE = 2; // SVGs open at twice the canvas size, like the PNGs
  // Each sketch lives in days/<day>/<sketch>/, such as days/01/02/.
  const [, folder = "sketch", number = "01"] =
    location.pathname.match(/\/days\/([^/]+)\/([^/]+)\//) ?? [];
  const theme = THEMES.find((t) => String(t.day).padStart(2, "0") === folder);
  const name = theme ? `Day ${theme.day}, sketch ${Number(number)}` : folder;
  const prefix = theme ? `day-${folder}-sketch-${number}` : folder;
  const fileName = `genuary-2027-${prefix}-seed-${SEED}`;
  const status = document.createElement("p");
  let sketch;
  let randomState; // where random() was when the current frame began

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
    lifecycles.postsetup = function () {
      // Show the canvas at its own size, or smaller if the window is.
      this.canvas.style.maxWidth = `min(100%, ${this.width}px)`;
    };
    lifecycles.predraw = function () {
      randomState = this._lcg_random_state;
    };
  });

  function download(url, name) {
    const link = document.createElement("a");
    link.download = name;
    link.href = url;
    link.click();
  }

  // p5 builds an SVG by recording drawing commands. Run draw() once more, off
  // the canvas and with the same random numbers, to record the current frame.
  async function saveSvg() {
    if (!(sketch.drawingContext instanceof CanvasRenderingContext2D)) {
      status.textContent = "SVG needs a 2D canvas. Press P for a PNG.";
      return;
    }
    if (typeof window.draw !== "function") {
      status.textContent = "SVG needs a draw() function. Press P for a PNG.";
      return;
    }

    // p5 doesn't record text, so say when some is missing.
    const renderer = sketch._renderer;
    const drawText = renderer.text;
    let hasText = false;
    renderer.text = () => {
      hasText = true;
    };

    const recording = sketch.createShape();
    sketch.randomSeed(SEED);
    sketch._lcg_random_state = randomState;
    recording.begin();
    try {
      await window.draw();
    } finally {
      recording.end();
      renderer.text = drawText;
    }

    // The viewBox keeps the sketch's own coordinates, so this only scales it.
    const svg = new DOMParser().parseFromString(
      sketch.getSVG(recording),
      "image/svg+xml",
    );
    svg.documentElement.setAttribute("width", sketch.width * SVG_SCALE);
    svg.documentElement.setAttribute("height", sketch.height * SVG_SCALE);

    const text = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
    download(url, `${fileName}.svg`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = hasText ? "Saved, but SVGs leave out text()." : "";
  }

  function savePng() {
    sketch.saveCanvas(fileName, "png");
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

    download(small.toDataURL("image/png"), "preview.png");
  }

  function reroll() {
    location.search = `?seed=${Math.floor(Math.random() * 1000000)}`;
  }

  const shortcuts = { s: saveSvg, p: savePng, i: savePreview, r: reroll };

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.target.closest?.("input, textarea, select")) return;
    if (!sketch?.canvas) return;
    shortcuts[event.key.toLowerCase()]?.();
  });

  // The index page shows sketches in small frames, without the caption.
  const embedded = window !== window.top;
  document.documentElement.classList.toggle("embedded", embedded);

  window.addEventListener("DOMContentLoaded", () => {
    document.title = theme ? `${name}: ${theme.title}` : name;

    const caption = document.createElement("footer");
    const about = document.createElement("p");
    const back = document.createElement("a");
    back.href = "../../../index.html";
    back.textContent = "All days";
    about.append(back, " / ");
    if (theme) {
      const day = document.createElement("a");
      day.href = `../../../index.html#day-${theme.day}`;
      day.textContent = `Day ${theme.day}`;
      about.append(day, `, sketch ${Number(number)}`);
    } else {
      about.append(name);
    }
    if (theme) about.append(` / ${theme.title} ${theme.detail ?? ""}`);

    const keys = document.createElement("p");
    keys.textContent = `Seed ${SEED} / S SVG / P PNG / I preview / R new seed`;

    status.setAttribute("role", "status");

    caption.append(about, status, keys);
    document.body.append(caption);
  });
})();
