// Lays the month out as a calendar. Clicking a day opens it over the page,
// with every sketch that sketches.js lists for it.
const list = document.getElementById("days");
const dialog = document.getElementById("day");
const now = new Date();

const pad = (number) => String(number).padStart(2, "0");
const sketchesFor = (day) => SKETCHES[day] ?? [];
const folderOf = (day, sketch) => `days/${pad(day)}/${pad(sketch)}`;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// The calendar

for (const theme of THEMES) {
  const { day, title, detail } = theme;
  const sketches = sketchesFor(day);
  const date = new Date(2027, 0, day);

  const item = element("li");
  if (day === 1) item.style.setProperty("--weekday", date.getDay() + 1);
  if (date.toDateString() === now.toDateString()) {
    item.setAttribute("aria-current", "date");
  }

  const link = element("a", sketches.length > 0 ? "day has-sketches" : "day");
  link.href = `#day-${day}`;

  if (sketches.length > 0) {
    const preview = element("img");
    preview.src = `${folderOf(day, sketches[0])}/preview.png`;
    preview.alt = "";
    preview.onerror = () => preview.remove();
    link.append(preview);
  }

  link.append(element("span", "number", day), element("span", "title", title));
  if (detail) link.append(element("span", "detail", detail));
  if (sketches.length > 0) {
    const count = sketches.length === 1 ? "1 sketch" : `${sketches.length} sketches`;
    link.append(element("span", "count", count));
  }

  item.append(link);
  list.append(item);
}

// One day

function openDay(day) {
  const theme = THEMES.find((t) => t.day === day);
  if (!theme) return;
  const sketches = sketchesFor(day);

  dialog.querySelector("h2").textContent = `${day}. ${theme.title}`;
  dialog.querySelector(".about").textContent = [
    theme.detail,
    `Theme by ${theme.by}.`,
  ].filter(Boolean).join(" ");

  setStep(".previous", day - 1);
  setStep(".next", day + 1);

  const body = dialog.querySelector(".sketches");
  if (sketches.length > 0) {
    body.replaceChildren(...sketches.map((sketch) => sketchTile(day, sketch)));
  } else {
    body.replaceChildren(element("p", "empty", "No sketches here yet."));
  }

  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function setStep(selector, day) {
  const link = dialog.querySelector(selector);
  link.hidden = day < 1 || day > THEMES.length;
  link.href = `#day-${day}`;
}

function sketchTile(day, sketch) {
  const folder = folderOf(day, sketch);
  const link = element("a", "sketch");
  link.href = `${folder}/index.html`;

  const frame = element("span", "frame");
  const preview = element("img");
  preview.src = `${folder}/preview.png`;
  preview.alt = "";
  // With no preview.png, run the sketch itself in the tile.
  preview.onerror = () => {
    const live = element("iframe");
    live.src = `${folder}/index.html`;
    live.title = `Day ${day}, sketch ${sketch}`;
    live.tabIndex = -1;
    preview.replaceWith(live);
  };

  frame.append(preview);
  link.append(frame, element("span", "name", `Sketch ${sketch}`));
  return link;
}

// The address bar holds the open day (#day-3), so the back button works and a
// day can be linked to.
function showDayFromAddress() {
  const day = Number(location.hash.match(/^#day-(\d+)$/)?.[1]);
  if (day) openDay(day);
  else if (dialog.open) dialog.close();
}

window.addEventListener("hashchange", showDayFromAddress);
showDayFromAddress();

dialog.addEventListener("close", () => {
  dialog.querySelector(".sketches").replaceChildren(); // stop live sketches
  // Clear the day without the jump to the top that location.hash = "" causes.
  if (location.hash) {
    history.pushState(null, "", location.pathname + location.search);
  }
});

dialog.querySelector(".close").addEventListener("click", () => dialog.close());

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close(); // outside the panel
});

dialog.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const selector = { ArrowLeft: ".previous", ArrowRight: ".next" }[event.key];
  const link = selector && dialog.querySelector(selector);
  if (link && !link.hidden) location.hash = link.hash;
});
