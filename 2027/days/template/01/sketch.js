function setup() {
  createCanvas(540, 675); // half an Instagram post; saved files are 1080 x 1350
  pixelDensity(2); // after createCanvas; this is what doubles the PNG
  noLoop(); // draw once; delete this line to animate
}

function draw() {
  background(245);

  // random() and noise() are already seeded, so the same seed always gives
  // the same picture. Replace this circle with your sketch.
  noStroke();
  fill(30);
  circle(random(width), random(height), random(50, 200));
}
