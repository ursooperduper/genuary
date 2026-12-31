function setup() {
  createCanvas(1080, 1080);
  pixelDensity(2); // after createCanvas; saved PNGs are 2160 x 2160 on every screen
  noLoop(); // draw once; delete this line to animate
}

function draw() {
  background(245);

  // random() and noise() are already seeded, so the same seed always gives
  // the same picture. Replace this circle with your sketch.
  noStroke();
  fill(30);
  circle(random(width), random(height), random(100, 400));
}
