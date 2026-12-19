import { guideMarkup } from "./games/shared/guides.js?infinite=1";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const hero = $(".hero"),
  dialog = $("#guide"),
  dots = all(".dots button");
const slides = [
  ["afterglow", $(".intro p").textContent],
  [
    "under",
    "Knock your friends off a sinking island. Dodge lava, leap over waves and be the last crab standing.",
  ],
  [
    "skyrend",
    "Ride a fire-breathing dragon, deflect incoming shots and steal the powers of three sky titans.",
  ],
];
let current = 0;
function feature(index) {
  current = (index + slides.length) % slides.length;
  const [id, description] = slides[current];
  hero.dataset.game = id;
  $(".intro h1").textContent = $("#" + id + " h3").textContent;
  $(".intro p").textContent = description;
  $("#play-now").href = $("#" + id + " a").href;
  dots.forEach((el, i) => el.setAttribute("aria-pressed", i === current));
  all(".scene > *").forEach((el, i) => (el.hidden = i !== current));
}
dots.forEach((b, i) => (b.onclick = () => feature(i)));
all(".arrows button").forEach(
  (b, i) => (b.onclick = () => feature(current + (i ? 1 : -1))),
);
let swipe;
hero.onpointerdown = (e) => {
  swipe = e.isPrimary && !e.target.closest("a,button") ? e : null;
};
hero.onpointerup = (e) => {
  if (!swipe || swipe.pointerId !== e.pointerId) return;
  const dx = swipe.clientX - e.clientX;
  if (
    Math.abs(dx) > 55 &&
    Math.abs(dx) > Math.abs(swipe.clientY - e.clientY) * 1.8
  )
    feature(current + Math.sign(dx));
  swipe = null;
};
hero.onpointercancel = () => (swipe = null);
$("#instructions").onclick = () => {
  $("#guide-name").textContent = $(".intro h1").textContent;
  $("#guide div").innerHTML = guideMarkup(slides[current][0]);
  $("#guide a").href = $("#play-now").href;
  dialog.showModal();
};
$("#guide button").onclick = () => dialog.close();
const cards = all(".games article"),
  filters = all(".filters button");
const query = $("#query"),
  search = $("#show-search"),
  key = "arcade.favorites.v1";
const saved = new Set();
try {
  const ids = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(ids))
    for (const { id } of cards) if (ids.includes(id)) saved.add(id);
} catch {}
let filter = "all";
for (const card of cards) {
  const save = document.createElement("button"),
    launch = document.createElement("span");
  launch.className = "launch";
  launch.innerHTML = '<svg aria-hidden="true"><use href="#play"/></svg>';
  card.querySelector("a").append(launch);
  save.innerHTML = '<svg aria-hidden="true"><use href="#heart"/></svg>';
  save.setAttribute(
    "aria-label",
    "Favorite " + card.querySelector("h3").textContent,
  );
  save.setAttribute("aria-pressed", saved.has(card.id));
  save.onclick = () => {
    if (saved.has(card.id)) saved.delete(card.id);
    else saved.add(card.id);
    save.setAttribute("aria-pressed", saved.has(card.id));
    try {
      localStorage.setItem(key, JSON.stringify([...saved]));
    } catch {}
    showResults();
    if (card.hidden) $("[data-kind=saved]").focus();
  };
  card.append(save);
}
function showResults() {
  const phrase = query.value.trim().toLowerCase();
  hero.hidden = !!phrase;
  let n = 0;
  for (const card of cards) {
    const players = card.dataset.players || "solo";
    const match =
      filter === "all" ||
      (filter === "saved"
        ? saved.has(card.id)
        : players.split(" ").includes(filter));
    const terms = [
      card.querySelector("h3").textContent,
      card.querySelector("p").textContent,
      players,
    ]
      .join(" ")
      .toLowerCase();
    card.hidden = !match || !terms.includes(phrase);
    if (!card.hidden) n++;
  }
  for (const btn of filters)
    btn.setAttribute("aria-pressed", btn.dataset.kind === filter);
  $("#count").textContent = n;
  $("#notice").textContent = n + (n === 1 ? " game" : " games");
  $("#empty").hidden = n !== 0;
  const noFav = filter === "saved" && !saved.size;
  $("#empty h3").textContent = noFav ? "No favorites yet" : "No games found";
  $("#empty p").textContent = noFav
    ? "Tap the heart on a game to save it here."
    : "Try another name, genre or filter.";
}
for (const b of filters)
  b.onclick = () => {
    filter = b.dataset.kind;
    showResults();
  };
$("#empty button").onclick = () => {
  query.value = "";
  filter = "all";
  showResults();
  filters[0].focus();
};
function toggleSearch(open) {
  search.setAttribute("aria-expanded", open);
  search.setAttribute("aria-label", open ? "Close search" : "Search games");
  search.querySelector("use").setAttribute("href", open ? "#cross" : "#search");
  if (open) query.focus();
  else {
    query.value = "";
    showResults();
    search.focus();
  }
}
search.onclick = () =>
  toggleSearch(search.getAttribute("aria-expanded") !== "true");
query.oninput = showResults;
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    !dialog.open &&
    (query.value || search.getAttribute("aria-expanded") === "true")
  ) {
    e.preventDefault();
    toggleSearch(false);
    return;
  }
  if (
    e.key === "/" &&
    !e.metaKey &&
    !e.ctrlKey &&
    !dialog.open &&
    document.activeElement !== query
  ) {
    e.preventDefault();
    toggleSearch(true);
  }
});
$("#random").onclick = () => {
  const matches = cards.filter((el) => !el.hidden);
  const list = matches.length ? matches : cards;
  location.assign(
    list[Math.floor(Math.random() * list.length)].querySelector("a").href,
  );
};
showResults();
