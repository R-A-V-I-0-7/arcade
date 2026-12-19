// Identity is separate from the input slot. Choosing a traveler never changes
// who owns the left controls or which network peer can move a given player.
export const characters = [
  { name: "Rose", animal: "Bunny", color: "#ff809e" },
  { name: "Mint", animal: "Kitten", color: "#65edd6" },
  { name: "Honey", animal: "Bear", color: "#ffc669" },
  { name: "Plum", animal: "Fox", color: "#d4a3ff" },
];
export const reactions = [
  ["❤️", "Love"],
  ["😂", "Laugh"],
  ["🥺", "Please"],
  ["😘", "Kiss"],
  ["😱", "Surprise"],
  ["🥳", "Celebrate"],
  ["🫶", "Together"],
  ["👏", "Applause"],
];
export function nickname(value) {
  if (typeof value !== "string") return "";
  return Array.from(
    value
      .replace(/[\p{Cc}\p{Cf}<>]/gu, "")
      .trim()
      .replace(/\s+/g, " "),
  )
    .slice(0, 14)
    .join("")
    .trim();
}
export function profile(value, slot) {
  const pick = value?.pick;
  return {
    pick: Number.isInteger(pick) && characters[pick] ? pick : slot,
    name: nickname(value?.name),
  };
}
export function names(players) {
  const list = players.map((p) => p.name || characters[p.pick].name);
  return list[0] === list[1] ? list.map((s, i) => s + " " + (i + 1)) : list;
}
export function reaction(code) {
  return Number.isInteger(code) && code >= 0 && code < reactions.length;
}
