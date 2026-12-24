// Lays the month out as a calendar. Days listed in sketches.js become links
// and show their preview.png, if there is one.
const list = document.getElementById("days");
const now = new Date();

for (const theme of THEMES) {
  const folder = String(theme.day).padStart(2, "0");
  const date = new Date(2027, 0, theme.day);
  const done = SKETCHES.includes(theme.day);

  const item = document.createElement("li");
  if (theme.day === 1) item.style.setProperty("--weekday", date.getDay() + 1);
  if (date.toDateString() === now.toDateString()) {
    item.setAttribute("aria-current", "date");
  }

  const cell = document.createElement(done ? "a" : "div");
  cell.className = "day";
  if (done) {
    cell.href = `days/${folder}/index.html`;

    const preview = document.createElement("img");
    preview.src = `days/${folder}/preview.png`;
    preview.alt = "";
    preview.onerror = () => preview.remove();
    cell.append(preview);
  }

  const number = document.createElement("span");
  number.className = "number";
  number.textContent = theme.day;

  const title = document.createElement("span");
  title.className = "title";
  title.textContent = theme.title;

  const label = document.createElement("span");
  label.className = "label";
  label.append(number, title);

  if (theme.detail) {
    const detail = document.createElement("span");
    detail.className = "detail";
    detail.textContent = theme.detail;
    label.append(detail);
  }

  cell.append(label);
  item.append(cell);
  list.append(item);
}
