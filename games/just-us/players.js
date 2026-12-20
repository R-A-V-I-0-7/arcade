// Identity is separate from the input slot. Choosing a traveler never changes
// who owns the left controls or which network peer can move a given player.
export const characters = [
  { name: "Rose", animal: "Bunny", color: "#ff809e" },
  { name: "Mint", animal: "Kitten", color: "#65edd6" },
  { name: "Honey", animal: "Bear", color: "#ffc669" },
  { name: "Plum", animal: "Fox", color: "#d4a3ff" },
  { name: "Sol", animal: "Red Panda", color: "#ff9951" },
  { name: "Skye", animal: "Otter", color: "#80cbff" },
  { name: "Fern", animal: "Raccoon", color: "#b0ed83" },
  { name: "Luna", animal: "Owl", color: "#bcb1ff" },
];
export const reactions = [
  ["❤️", "Red heart"],
  ["😂", "Laugh"],
  ["🥺", "Please"],
  ["😘", "Kiss"],
  ["😱", "Surprise"],
  ["🥳", "Celebrate"],
  ["🫶", "Together"],
  ["👏", "Applause"],
  ["😍", "Heart eyes"],
  ["🥰", "Adore"],
  ["💋", "Kisses"],
  ["💞", "Soulmates"],
  ["🤗", "Hug"],
  ["🌹", "Rose"],
  ["💕", "Hearts"],
  ["💌", "Love letter"],
  ["😄", "Smile"],
  ["😁", "Grin"],
  ["🤣", "Hysterical"],
  ["🤩", "Starstruck"],
  ["😎", "Cool"],
  ["🥹", "Touched"],
  ["😌", "Relief"],
  ["🙌", "We did it"],
  ["😢", "Sad"],
  ["😭", "Crying"],
  ["😔", "Disappointed"],
  ["💔", "Heartbroken"],
  ["😞", "Sorry"],
  ["🫂", "Comfort"],
  ["🥱", "Sleepy"],
  ["😴", "Asleep"],
  ["😤", "Frustrated"],
  ["😡", "Angry"],
  ["🤯", "Mind blown"],
  ["😰", "Anxious"],
  ["😨", "Scared"],
  ["🫣", "Peeking"],
  ["😳", "Blushing"],
  ["😵‍💫", "Dizzy"],
  ["😜", "Teasing"],
  ["🤪", "Goofy"],
  ["🙃", "Upside down"],
  ["🫠", "Melting"],
  ["🤭", "Giggle"],
  ["🫡", "Salute"],
  ["😏", "Smirk"],
  ["🤔", "Thinking"],
  ["👍", "Yes"],
  ["👎", "No"],
  ["✋", "Stop"],
  ["🙏", "Thanks"],
  ["💪", "Keep going"],
  ["👀", "Look"],
  ["⚠️", "Danger"],
  ["🎉", "Party"],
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

export const moods = [
  "Favorites",
  "Love",
  "Joy",
  "Sad",
  "Stress",
  "Playful",
  "Team",
];
export const phrases = [
  "Wait for me!",
  "Jump now!",
  "I’ll hold it",
  "Come here",
  "Your turn",
  "Ready?",
  "Nice one!",
  "Love you ♥",
];
export function message(text) {
  if (typeof text !== "string") return "";
  // Keep joiners for emoji and Indic scripts. Ignore control and bidi overrides.
  return Array.from(
    text
      .slice(0, 320)
      .replace(/[\p{Cc}\u200b\u202a-\u202e\u2066-\u2069]/gu, " ")
      .replace(/\s+/gu, " ")
      .trim(),
  )
    .slice(0, 80)
    .join("")
    .trim();
}
