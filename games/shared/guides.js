// Authored game instructions shared between the home page and pause screens.
export const guides = {
  afterglow: [
    [
      "Steer",
      "The car accelerates automatically. Use the left and right buttons, A/D, arrow keys or Tilt.",
    ],
    [
      "Modes",
      "In Race, beat the clock and the gold car. In Infinite, go for distance as traffic gets heavier. Three hits against cars or barriers end the run.",
    ],
    [
      "Drift",
      "Hold Drift or Space while turning to slide. Hold it without steering to brake.",
    ],
    [
      "Boost",
      "Slides and close passes charge nitro. Hold N₂O, ↑ or Shift on a straight to use it.",
    ],
  ],
  under: [
    [
      "Move",
      "Drag, tilt or use WASD or the arrow keys. Stay on the island. Cracked tiles sink in three seconds.",
    ],
    [
      "Slap and jump",
      "Slap (Space) knocks rivals away. Jump (Shift) to dodge slaps, waves and quakes. Aim back at the island if you fall.",
    ],
    [
      "Survive",
      "Blue shields block a hit. Orange bolts boost your next slap. Avoid red circles. The last crab standing wins. After three minutes, lives, knockouts and hits break ties.",
    ],
  ],
  skyrend: [
    [
      "Steer",
      "Drag, tilt or use the arrow keys. Only the white stone on your dragon is vulnerable. Your wings are safe.",
    ],
    [
      "Attack",
      "Fly under the titan’s glowing eye to deal damage. Your dragon fires automatically. Dodge red lanes before lightning strikes.",
    ],
    [
      "Reflect",
      "Tap Pulse or press Space just before red fireballs reach you. The gold ring lasts half a second. Near misses shorten the cooldown. Beat three titans to clear the trial.",
    ],
  ],
};
export const guideMarkup = (id) =>
  guides[id].map(([name, body]) => `<p><b>${name}.</b> ${body}</p>`).join("");
