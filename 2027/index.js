// Lays the month out as a calendar. Days listed in sketches.js link to the
// first sketch in their list and show its preview.png, if there is one.
const list = document.getElementById("days");
const now = new Date();
const pad = (number) => String(number).padStart(2, "0");

for (const theme of THEMES) {
  const date = new Date(2027, 0, theme.day);
  const [pick, ...others] = SKETCHES[theme.day] ?? [];
  const folder = (sketch) => `days/${pad(theme.day)}/${pad(sketch)}`;

  const item = document.createElement("li");
  if (theme.day === 1) item.style.setProperty("--weekday", date.getDay() + 1);
  if (date.toDateString() === now.toDateString()) {
    item.setAttribute("aria-current", "date");
  }

  const cell = document.createElement(pick ? "a" : "div");
  cell.className = "day";
  if (pick) {
    cell.href = `${folder(pick)}/index.html`;

    const preview = document.createElement("img");
    preview.src = `${folder(pick)}/preview.png`;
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

  if (others.length > 0) {
    const more = document.createElement("p");
    more.className = "more";
    more.append("Also");
    for (const sketch of others) {
      const link = document.createElement("a");
      link.href = `${folder(sketch)}/index.html`;
      link.textContent = sketch;
      link.setAttribute("aria-label", `Day ${theme.day}, sketch ${sketch}`);
      more.append(" ", link);
    }
    item.append(more);
  }
  list.append(item);
}
