# Genuary 2027

Sketches for [Genuary](https://genuary.art/), 31 days of creative code from January 1 to 31. They are written in [p5.js](https://p5js.org/).

There is nothing to install or build. Open `index.html` in a browser to see the whole month. Commands and paths below start from this `2027` folder.

## Start a new day

1. Copy the template to a folder named with the two-digit day. This gives you the day's first sketch, `days/01/01`:

   ```sh
   cp -r days/template days/01
   ```

2. Open `days/01/01/index.html` in a browser.
3. Edit `days/01/01/sketch.js` and refresh to see the change.

The page gets its day, sketch number and theme from the folder names, so there is nothing else to fill in.

## Add another sketch to the same day

Copy the template's `01` folder to the next number:

```sh
cp -r days/template/01 days/01/02
```

To start from a sketch you already have, copy that instead, such as `cp -r days/01/01 days/01/02`.

## Keys

| Key | What it does |
| --- | --- |
| `S` | Saves an SVG, such as `genuary-2027-day-01-sketch-01-seed-4821.svg` |
| `P` | Saves a full-size PNG with the same name |
| `I` | Saves a small `preview.png` for the index page |
| `R` | Reloads the sketch with a new seed |

If a sketch uses one of these keys itself, both actions will run. Change the shortcuts at the bottom of `lib/kit.js`.

## What goes in an SVG

`S` runs `draw()` once more and records the shapes and images it draws. That works for any 2D sketch that draws a whole frame in `draw()`, still or animated. For everything else, use the PNG:

- Text from `text()`, and effects such as `filter()`, `blendMode()`, `clip()` and direct pixel edits, are left out.
- Anything drawn in `setup()`, or left on the canvas by earlier frames, is left out.
- If `draw()` changes your own variables, the SVG shows the step after the one on screen, and the animation moves on by that step.
- `WEBGL` sketches can't be saved as SVG.

SVG export is new in p5.js and still marked experimental there.

## Size

Sketches are 540 x 675, half the size of a 4:5 Instagram post, so they fit on a web page. SVGs and PNGs are saved at twice that, 1080 x 1350, ready to post.

To use another size, change `createCanvas()` in the sketch. Saved files are always double the canvas, as long as the sketch keeps `pixelDensity(2)`.

## Seeds

`random()` and `noise()` are seeded before `setup()` runs. The seed is in the address bar and in the name of every SVG and PNG you save. To get a picture back, open the sketch with the same seed:

```
days/01/01/index.html?seed=4821
```

`Math.random()` is not seeded, so use p5's `random()` instead. A sketch can read the seed as `SEED`.

Sketches that depend on the clock, the mouse or the frame they were saved on will still vary.

## See your sketches on the index

List each day's sketches in `sketches.js`, with the one you picked to share first:

```js
const SKETCHES = {
  1: [2, 1, 3],
};
```

Click a day on the index to see all its listed sketches, then click a sketch to open it full size. The left and right arrow keys move between days.

A sketch with no preview image runs live when you open its day. To give it a still picture, press `I` in the sketch and move the downloaded `preview.png` into its folder. The calendar itself only shows still pictures, so do this at least for your pick.

## Themes

The themes are in `lib/themes.js`, copied from [genuary.art/themes](https://genuary.art/themes) on December 24, 2026. Following them is optional.

## Loading images and data

This folder includes p5.js 2.4.0 in `lib/`. Version 2 has no `preload()`. Make `setup` async and wait for the file:

```js
let photo;

async function setup() {
  photo = await loadImage("photo.jpg");
  createCanvas(540, 675);
  pixelDensity(2);
}
```

Browsers block this when a page is opened straight from disk. Run a local server from the `2027` folder and open <http://localhost:8000>:

```sh
python3 -m http.server
```

The browser console may show failed requests for `en-US.json`. That is p5 looking for a translation of its error messages, and it does not affect the sketch.
