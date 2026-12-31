// Example: strips of paper, torn along a noise curve and stacked.
const PALETTES = [
  ["#17324d", "#2f6f7e", "#e8b04a", "#d9583b", "#f0e6d2"],
  ["#2b1f3a", "#7a3b69", "#e07a5f", "#f2cc8f", "#81b29a"],
  ["#10312b", "#3c7a57", "#c5d86d", "#f4f1de", "#e4572e"],
];

function setup() {
  createCanvas(540, 675);
  pixelDensity(2);
  noLoop();
}

function draw() {
  const palette = random(PALETTES);
  background(random(palette));
  noStroke();

  let previous;
  for (let y = -20; y < height + 40; y += random(9, 45)) {
    const color = random(palette.filter((c) => c !== previous));
    const swing = random(20, 110);
    const offset = random(1000);
    previous = color;

    fill(color);
    beginShape();
    vertex(0, height);
    for (let x = 0; x <= width; x += 3) {
      const wave = (noise(offset + x * 0.006) - 0.5) * swing;
      const tear = (noise(offset + x * 0.16) - 0.5) * 7;
      vertex(x, y + wave + tear);
    }
    vertex(width, height);
    endShape(CLOSE);
  }
}
