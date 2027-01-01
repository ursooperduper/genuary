// Day 1: "No AI could do this." A CLI that could be any AI assistant's --
// no logo, no readable history, just the shape of the thing. Type anything
// and hit Enter: it always answers the same way. The answer starts as an
// ordinary reply, glitches over to the center, the screen breaks into a rain of simple shapes, and then the whole
// window folds in on itself, leaving only the cursor.

// Color themes. Pick one by name; each needs the same set of colors.
const THEME_NAME = "green"; // "greyscale", "green" or "amber"

const PALETTES = {
  greyscale: {
    background: "#242427",
    window: "#0a0a0b",
    border: "#56565d",
    header: "#2a2a2e",
    dot: "#73737c",
    mark: "#a6a6b0",
    textDim: "#4e4e56",   // greeked scrollback, the AI's responses
    textMid: "#8e8e99",   // greeked scrollback, the human's messages
    bubble: "#2a2a2e",    // chat bubble behind the human's messages
    typed: "#cfcfd6",     // what you actually type
    placeholder: "#73737c", // the hint shown until you type
    response: "#ffffff",  // the one real sentence
    cursor: "#ffffff",
    rain: "#b4b4be",      // falling shapes; they fade out along the trail
    rainHead: "#ffffff",  // the leading shape of each trail
    scanlines: 0,         // how dark the CRT lines are, 0 (off) to 1
  },

  // An old phosphor monitor. Each green is as light as the grey it replaces,
  // so the contrast matches; only the whites are slightly softer.
  green: {
    background: "#142918",
    window: "#060b07",
    border: "#196428",
    header: "#17301c",
    dot: "#218535",
    mark: "#30c04d",
    textDim: "#175b24",
    textMid: "#29a441",
    bubble: "#17301c",
    typed: "#8de39e",
    placeholder: "#218535",
    response: "#d2ffdb",
    cursor: "#d2ffdb",
    rain: "#3dcf5a",
    rainHead: "#d2ffdb",
    // scanlines: 0.22,
    scanlines: 0.16,
  },

  // The other classic phosphor, matched to the greys the same way.
  amber: {
    background: "#2c2313",
    window: "#0c0a05",
    border: "#764f0a",
    header: "#332916",
    dot: "#9e680d",
    mark: "#e39712",
    textDim: "#6c4809",
    textMid: "#c38110",
    bubble: "#332916",
    typed: "#f5ca7f",
    placeholder: "#9e680d",
    response: "#fff2dd",
    cursor: "#fff2dd",
    rain: "#eea82e",
    rainHead: "#fff2dd",
    scanlines: 0.22,
  },
};
const THEME = PALETTES[THEME_NAME];

// Timing you can tune without touching any drawing code. The steps run in this
// order once you hit Enter.
const SETTINGS = {
  pauseBeforeSlide: 900,     // ms the answer sits on the left as a normal reply
  slideDuration: 700,        // ms for the answer to glitch over to the center
  pauseBeforeGlitch: 600,    // ms the answer sits in the center before the glitch
  glitchDuration: 4500,      // ms of glitch and shape rain before collapsing
  collapseDuration: 1100,    // ms for the fold-in animation
  cursorBlinkRate: 500,      // ms per on/off half-cycle
};

// The shape rain.
const RAIN = {
  cell: 18,         // px per column and row
  shapeSize: 12,    // px, how big a shape is inside its cell
  speed: [16, 36],  // rows per second, slowest and fastest column
  trail: [8, 10],   // shapes per trail
  gap: [4, 14],     // empty rows between one trail and the next
  stagger: 900,     // ms over which the columns start falling
  flicker: 0.25,    // share of shapes that keep changing, 0 to 1
  flickerRate: 140, // ms between those changes
};

// The sideways tearing that goes with it.
const TEAR = {
  opening: 450,  // ms of constant tearing when the glitch starts
  // chance: 0.22,  // after that, how often a tear happens, 0 to 1
  chance: 0.77,
  rate: 80,      // ms each tear is held
  slices: 6,     // strips moved per tear
  distance: 46,  // px, the furthest a strip can move
};

// How the answer jumps from a small reply to the big centered sentence.
const JUMP = {
  rate: 60,      // ms each jump is held
  distance: 70,  // px, the furthest a jump can land off course
  ghosts: 2,     // faint copies left around it
};

const CURSOR_GAP = 4; // px between what you've typed and the cursor
const PLACEHOLDER = "How can I help?";
const RESPONSE_LINES = ["You're", "absolutely", "wrong."];

const WIN = { x: 0, y: 0, w: 540, h: 675, header: 36, pad: 24, rowH: 26, radius: 0 };
const TEXT_SIZE = 13;     // the prompt, and the answer while it is a normal reply
const RESPONSE_SIZE = 46; // the answer once it is centered

// The fake conversation above the prompt: how many greeked lines each side
// gets per exchange, and how the human's bubbles are shaped.
const EXCHANGES = [
  { human: 1, ai: 2 },
  { human: 2, ai: 3 },
  { human: 1, ai: 2 },
];
const BUBBLE = { padX: 14, padY: 11, lineH: 20, radius: 12, tail: 3, maxW: 360, maxLines: 5 };
const TURN_GAP = 16; // space between one speaker and the next
const BLOCK_H = 8;
const BLOCK_GAP = 6;

let history = [];
let promptTop; // y of the prompt row's text baseline
let inputEl;
let canvasElt;

let rainColumns = [];

// input -> answered -> sliding -> centered -> glitching -> collapsing -> done
let state = "input";
let stateStartAt = 0;
let glitchStartAt = 0;
let submittedLines = []; // what you entered, wrapped to fit its bubble

// How long each timed state lasts, and what comes after it.
const TIMELINE = {
  answered: { duration: () => SETTINGS.pauseBeforeSlide, next: "sliding" },
  sliding: { duration: () => SETTINGS.slideDuration, next: "centered" },
  centered: { duration: () => SETTINGS.pauseBeforeGlitch, next: "glitching" },
  glitching: { duration: () => SETTINGS.glitchDuration, next: "collapsing" },
  collapsing: { duration: () => SETTINGS.collapseDuration, next: "done" },
};

function setup() {
  const cnv = createCanvas(540, 675); // half an Instagram post; saved files are 1080 x 1350
  canvasElt = cnv.elt;
  pixelDensity(2); // after createCanvas; this is what doubles the PNG
  textFont("monospace");
  textSize(13);

  generateHistory();
  generateRain();
  createPromptInput();
}

function generateHistory() {
  // Greeked scrollback, standing in for a conversation without saying
  // anything: the human's turns in bubbles on the right, the AI's on the left.
  history = [];
  let y = WIN.header + WIN.pad;
  for (const exchange of EXCHANGES) {
    const human = greekedLines(exchange.human, 4, 7);
    const bubbleH = bubbleHeight(exchange.human);
    history.push({ human: true, y, h: bubbleH, lines: human });
    y += bubbleH + TURN_GAP;

    const ai = greekedLines(exchange.ai, 6, 11);
    const aiH = exchange.ai * WIN.rowH;
    history.push({ human: false, y, h: aiH, lines: ai });
    y += aiH + TURN_GAP;
  }
  promptTop = y + WIN.rowH / 2 + 4;
}

function greekedLines(count, minBlocks, maxBlocks) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    const blocks = [];
    const n = floor(random(minBlocks, maxBlocks + 1));
    for (let j = 0; j < n; j++) blocks.push(random(8, 32));
    lines.push(blocks);
  }
  return lines;
}

function blocksWidth(blocks) {
  return blocks.reduce((sum, w) => sum + w, 0) + BLOCK_GAP * (blocks.length - 1);
}

// A real, invisible <input> laid over the prompt row. It does the actual
// keyboard handling (IME, selection, mobile keyboards, kit.js's shortcut
// skip) while the canvas only ever draws its value.
function createPromptInput() {
  inputEl = createInput("");
  inputEl.attribute("autocomplete", "off");
  inputEl.attribute("spellcheck", "false");
  Object.assign(inputEl.elt.style, {
    position: "absolute",
    background: "transparent",
    border: "none",
    outline: "none",
    color: "transparent",
    caretColor: "transparent",
    padding: "0",
    margin: "0",
    font: "13px monospace",
  });
  inputEl.elt.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submitPrompt();
    }
  });
  positionInput();
  inputEl.elt.focus();
}

function positionInput() {
  if (!inputEl) return;
  const rect = canvasElt.getBoundingClientRect();
  const scaleX = rect.width / width;
  const scaleY = rect.height / height;
  const left = WIN.pad + 14;
  const top = promptTop - WIN.rowH / 2;
  inputEl.position(
    rect.left + window.scrollX + left * scaleX,
    rect.top + window.scrollY + top * scaleY,
  );
  inputEl.size((WIN.w - WIN.pad - left) * scaleX, WIN.rowH * scaleY);
}

function windowResized() {
  positionInput();
}

function submitPrompt() {
  if (state !== "input") return;
  const value = inputEl.value().trim();
  if (!value) return;
  submittedLines = wrapPrompt(value);
  enterState("answered");
  inputEl.attribute("disabled", "");
  inputEl.elt.blur();
}

// Break the prompt into lines that fit the bubble. Words too long for a line
// are split, and anything past BUBBLE.maxLines ends in an ellipsis.
function wrapPrompt(value) {
  textFont("monospace");
  textStyle(NORMAL);
  textSize(TEXT_SIZE);
  const perLine = Math.floor((BUBBLE.maxW - BUBBLE.padX * 2) / fontWidth("m"));
  const lines = [""];
  for (let word of value.split(/\s+/)) {
    const last = lines[lines.length - 1];
    const joined = last ? `${last} ${word}` : word;
    if (joined.length <= perLine) {
      lines[lines.length - 1] = joined;
      continue;
    }
    if (last) lines.push("");
    while (word.length > perLine) {
      lines[lines.length - 1] = word.slice(0, perLine);
      lines.push("");
      word = word.slice(perLine);
    }
    lines[lines.length - 1] = word;
  }
  if (lines.length <= BUBBLE.maxLines) return lines;
  const kept = lines.slice(0, BUBBLE.maxLines);
  kept[kept.length - 1] = `${kept[kept.length - 1].slice(0, perLine - 1)}…`;
  return kept;
}

function enterState(next) {
  state = next;
  stateStartAt = millis();
  if (next === "glitching") glitchStartAt = stateStartAt;
}

// 0 to 1 through the current state.
function stateProgress() {
  const duration = TIMELINE[state].duration();
  return duration > 0 ? constrain((millis() - stateStartAt) / duration, 0, 1) : 1;
}

function easeInOut(x) {
  return x * x * (3 - 2 * x);
}

function cursorOn() {
  return Math.floor(millis() / SETTINGS.cursorBlinkRate) % 2 === 0;
}

function draw() {
  background(THEME.background);

  if (TIMELINE[state] && stateProgress() >= 1) enterState(TIMELINE[state].next);

  if (state === "done") {
    drawCursor(width / 2, height / 2, 18, cursorOn());
    drawScanlines();
    return;
  }

  push();
  translate(WIN.w / 2, WIN.h / 2);
  if (state === "collapsing") applyCollapse(stateProgress());
  translate(-WIN.w / 2, -WIN.h / 2);
  drawWindow();
  pop();
  if (state === "sliding") drawTears(millis() - stateStartAt, Infinity);
  if (state === "glitching") drawTears(millis() - glitchStartAt, TEAR.opening);
  drawScanlines();
}

// Thin dark lines over everything, for themes that look like a CRT.
function drawScanlines() {
  if (!THEME.scanlines) return;
  noStroke();
  fill(0, 255 * THEME.scanlines);
  for (let y = 0; y < height; y += 3) rect(0, y, width, 1);
}

function applyCollapse(p) {
  // First half: squash flat. Second half: pinch that line to nothing.
  const vP = constrain(p / 0.55, 0, 1);
  const hP = constrain((p - 0.55) / 0.45, 0, 1);
  scale(1, lerp(1, 0.02, easeInOut(vP)));
  scale(lerp(1, 0.001, easeInOut(hP)), 1);
}

function drawWindow() {
  const fadeOut = state === "collapsing" ? 1 - constrain(stateProgress() / 0.4, 0, 1) : 1;

  noStroke();
  fill(THEME.window);
  rect(0, 0, WIN.w, WIN.h, WIN.radius);
  stroke(THEME.border);
  noFill();
  rect(0, 0, WIN.w, WIN.h, WIN.radius);

  // Header: three abstract dots, and an abstract mark where an icon would go.
  noStroke();
  fill(THEME.header);
  rect(1, 1, WIN.w - 2, WIN.header, WIN.radius, WIN.radius, 0, 0);
  fill(THEME.dot);
  for (let i = 0; i < 3; i++) circle(18 + i * 14, WIN.header / 2 + 1, 5);
  drawMark(WIN.w / 2, WIN.header / 2 + 1, 7);

  if (fadeOut <= 0) return;

  push();
  drawBody();
  if (state === "glitching" || state === "collapsing") drawRain();
  if (state !== "input") drawResponse();
  if (fadeOut < 1) {
    // Fade by covering the body, so what the rain wiped away stays hidden.
    const cover = color(THEME.window);
    cover.setAlpha(255 * (1 - fadeOut));
    noStroke();
    fill(cover);
    rect(1, WIN.header + 1, WIN.w - 2, WIN.h - WIN.header - 2);
  }
  pop();
}

function drawMark(x, y, r) {
  stroke(THEME.mark);
  strokeWeight(1.4);
  line(x - r, y, x + r, y);
  line(x, y - r, x, y + r);
  line(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7);
  line(x - r * 0.7, y + r * 0.7, x + r * 0.7, y - r * 0.7);
  noStroke();
}

function drawBody() {
  const left = WIN.pad;

  for (const turn of history) {
    if (turn.human) drawHumanTurn(turn);
    else drawAiTurn(turn);
  }

  if (state !== "input") {
    drawSubmittedPrompt();
    return;
  }

  // The live prompt: what you're typing.
  textSize(TEXT_SIZE);
  drawCaret(left, promptTop, THEME.textMid);
  const shown = inputEl.value();
  fill(THEME.typed);
  noStroke();
  textAlign(LEFT, CENTER);
  text(shown, left + 14, promptTop);
  if (!shown) {
    fill(THEME.placeholder);
    text(PLACEHOLDER, left + 17, promptTop); // just clear of the cursor
  }
  const cx = left + 14 + (shown ? fontWidth(shown) + CURSOR_GAP : 0);
  drawCursor(cx, promptTop, 14, cursorOn());
}

// Where the submitted prompt's bubble sits: its first line stays level with
// where it was typed.
function submittedBubble() {
  const y = promptTop - BUBBLE.padY - BLOCK_H / 2;
  return { y, h: bubbleHeight(submittedLines.length) };
}

function drawSubmittedPrompt() {
  textSize(TEXT_SIZE);
  const { y, h } = submittedBubble();
  const w = Math.max(...submittedLines.map((line) => fontWidth(line))) + BUBBLE.padX * 2;
  const x = WIN.w - WIN.pad - w;
  drawBubble(x, y, w, h);
  fill(THEME.typed);
  textAlign(LEFT, CENTER);
  submittedLines.forEach((line, i) => {
    text(line, x + BUBBLE.padX, promptTop + i * BUBBLE.lineH);
  });
}

// The response: first an ordinary one-line reply on the left, then it glitches
// over to the middle of the window, one word group per line, and big.
function drawResponse() {
  if (state !== "sliding") {
    drawResponseAt(state === "answered" ? 0 : 1, 0, 0, THEME.response);
    return;
  }

  // Move in held jumps that overshoot less and less as it gets there.
  const tick = Math.floor((millis() - stateStartAt) / JUMP.rate);
  const p = easeInOut(constrain((tick * JUMP.rate) / SETTINGS.slideDuration, 0, 1));
  const reach = JUMP.distance * (1 - p);
  const jump = (n) => lerp(-reach, reach, hash(tick, 100 + n));
  const ghost = color(THEME.response);
  ghost.setAlpha(70);
  for (let i = 1; i <= JUMP.ghosts; i++) {
    drawResponseAt(p, jump(i * 2), jump(i * 2 + 1), ghost, false);
  }
  drawResponseAt(p, jump(0), jump(1) * 0.5, THEME.response);
}

// p goes from the small reply (0) to the big centered sentence (1).
function drawResponseAt(p, dx, dy, col, outlined = true) {
  const bubble = submittedBubble();
  const replyY = bubble.y + bubble.h + TURN_GAP + WIN.rowH / 2;
  const lineH = RESPONSE_SIZE * 1.08;
  const size = lerp(TEXT_SIZE, RESPONSE_SIZE, p);

  textFont("monospace");
  textStyle(NORMAL);
  textSize(TEXT_SIZE);
  const charW = fontWidth("m");
  textStyle(p > 0 ? BOLD : NORMAL);
  textSize(size);
  textAlign(CENTER, CENTER);
  fill(col);
  if (outlined) {
    // A thick outline in the window color keeps it readable over the rest.
    stroke(THEME.window);
    strokeWeight((14 * size) / RESPONSE_SIZE);
    strokeJoin(ROUND);
  } else {
    noStroke();
  }

  let replyX = WIN.pad;
  RESPONSE_LINES.forEach((line, i) => {
    const w = line.length * charW;
    const bigY = WIN.h / 2 + (i - (RESPONSE_LINES.length - 1) / 2) * lineH;
    text(line, lerp(replyX + w / 2, WIN.w / 2, p) + dx, lerp(replyY, bigY, p) + dy);
    replyX += w + charW;
  });
  noStroke();
  strokeWeight(1);
  textStyle(NORMAL);
  textAlign(LEFT, CENTER);
}

const SHAPES = [drawCircle, drawQuarterCircle, drawEquilateral, drawRightTriangle, drawSquare];

function generateRain() {
  const rows = Math.ceil((WIN.h - WIN.header) / RAIN.cell);
  rainColumns = [];
  for (let x = 0; x < WIN.w; x += RAIN.cell) {
    const trail = floor(random(RAIN.trail[0], RAIN.trail[1] + 1));
    const cells = [];
    for (let i = 0; i < rows; i++) {
      cells.push({
        shape: floor(random(SHAPES.length)),
        turn: floor(random(4)),
        flickers: random() < RAIN.flicker,
        offset: random(),
      });
    }
    rainColumns.push({
      x,
      trail,
      period: trail + floor(random(RAIN.gap[0], RAIN.gap[1] + 1)),
      speed: random(RAIN.speed[0], RAIN.speed[1]),
      delay: random(RAIN.stagger),
      cells,
    });
  }
}

// Each column falls a whole row at a time. Its first pass wipes away the
// conversation behind it, then more trails keep following.
function drawRain() {
  const elapsed = millis() - glitchStartAt;
  const top = WIN.header + 1;
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.rect(1, top, WIN.w - 2, WIN.h - top - 1);
  ctx.clip();
  noStroke();

  for (const col of rainColumns) {
    const head = Math.floor(((elapsed - col.delay) / 1000) * col.speed);
    if (head < 0) continue;

    fill(THEME.window);
    rect(col.x, top, RAIN.cell, Math.min(head + 1, col.cells.length) * RAIN.cell);

    col.cells.forEach((cell, row) => {
      if (row > head) return;
      const behind = (head - row) % col.period; // rows behind the nearest head
      if (behind >= col.trail) return;

      const shade = color(behind === 0 ? THEME.rainHead : THEME.rain);
      shade.setAlpha(255 * (1 - behind / col.trail));
      fill(shade);

      const change = cell.flickers ? Math.floor(elapsed / RAIN.flickerRate + cell.offset) : 0;
      push();
      translate(col.x + RAIN.cell / 2, top + (row + 0.5) * RAIN.cell);
      rotate(((cell.turn + change) % 4) * HALF_PI);
      SHAPES[(cell.shape + change) % SHAPES.length](RAIN.shapeSize);
      pop();
    });
  }
  ctx.restore();
}

// Every shape is centered on 0, 0 and fits a square s wide.
function drawCircle(s) {
  circle(0, 0, s);
}

function drawQuarterCircle(s) {
  arc(-s / 2, -s / 2, s * 2, s * 2, 0, HALF_PI, PIE);
}

function drawEquilateral(s) {
  const h = (s * Math.sqrt(3)) / 2;
  triangle(-s / 2, h / 2, s / 2, h / 2, 0, -h / 2);
}

function drawRightTriangle(s) {
  triangle(-s / 2, -s / 2, -s / 2, s / 2, s / 2, s / 2);
}

function drawSquare(s) {
  rect(-s / 2, -s / 2, s, s);
}

// Shift strips of the finished frame sideways. The picks come from the seed
// and the time, so each tear holds still for TEAR.rate ms. Tearing is constant
// for the first opening ms, then happens in bursts.
function drawTears(elapsed, opening) {
  const tick = Math.floor(elapsed / TEAR.rate);
  if (elapsed > opening && hash(tick, 0) >= TEAR.chance) return;

  const ctx = drawingContext;
  const density = canvasElt.width / width;
  const top = WIN.header + 1;
  ctx.save();
  ctx.beginPath();
  ctx.rect(1, top, WIN.w - 2, WIN.h - top - 1);
  ctx.clip();
  for (let i = 0; i < TEAR.slices; i++) {
    const h = Math.round(lerp(5, 44, hash(tick, i * 3 + 1)));
    const y = Math.round(lerp(top, WIN.h - h - 1, hash(tick, i * 3 + 2)));
    const dx = Math.round(lerp(-TEAR.distance, TEAR.distance, hash(tick, i * 3 + 3)));
    ctx.drawImage(canvasElt, 0, y * density, canvasElt.width, h * density, dx, y, width, h);
  }
  ctx.restore();
}

// A repeatable 0 to 1 number for a pair of integers.
function hash(a, b) {
  const n = Math.sin(a * 127.1 + b * 311.7 + (SEED % 1000) * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function bubbleHeight(lineCount) {
  return BUBBLE.padY * 2 + BLOCK_H + (lineCount - 1) * BUBBLE.lineH;
}

function drawBubble(x, y, w, h) {
  noStroke();
  fill(THEME.bubble);
  rect(x, y, w, h, BUBBLE.radius, BUBBLE.radius, BUBBLE.tail, BUBBLE.radius);
}

function drawHumanTurn(turn) {
  const w = Math.max(...turn.lines.map(blocksWidth)) + BUBBLE.padX * 2;
  const x = WIN.w - WIN.pad - w;
  drawBubble(x, turn.y, w, turn.h);
  turn.lines.forEach((blocks, i) => {
    const cy = turn.y + BUBBLE.padY + BLOCK_H / 2 + i * BUBBLE.lineH;
    drawBlocks(x + BUBBLE.padX, cy, blocks, THEME.textMid);
  });
}

function drawAiTurn(turn) {
  turn.lines.forEach((blocks, i) => {
    drawBlocks(WIN.pad, turn.y + (i + 0.5) * WIN.rowH, blocks, THEME.textDim);
  });
}

function drawCaret(x, y, col) {
  fill(col);
  noStroke();
  textAlign(LEFT, CENTER);
  text(">", x, y);
}

function drawBlocks(x, y, blocks, col) {
  fill(col);
  noStroke();
  let cx = x;
  for (const w of blocks) {
    rect(cx, y - BLOCK_H / 2, w, BLOCK_H, 2);
    cx += w + BLOCK_GAP;
  }
}

function drawCursor(x, y, h, on) {
  if (!on) return;
  stroke(THEME.cursor);
  strokeWeight(2);
  line(x, y - h / 2, x, y + h / 2);
  noStroke();
}
