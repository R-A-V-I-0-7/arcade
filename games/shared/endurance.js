// Mode selection is local to the current session. Distances are saved in
// whole metres, independently of campaign scores, times and car settings.
export function modePicker(game, onChange) {
  const picker = document.querySelector(".mode-picker");
  const key = "arcade." + game + ".infinite.metres";
  let infinite = false,
    best = 0;
  function read() {
    try {
      const n = Number(localStorage.getItem(key));
      if (Number.isSafeInteger(n) && n > best) best = n;
    } catch {}
  }
  read();
  const choices = picker.querySelectorAll("button");
  for (const button of choices) {
    button.onclick = () => {
      const next = button.id === "infinite";
      if (next === infinite) return;
      infinite = next;
      for (const b of choices) b.setAttribute("aria-pressed", b === button);
      onChange();
    };
  }
  return {
    get infinite() {
      return infinite;
    },
    get best() {
      return best ? "Best " + best + " m" : "No distance yet";
    },
    save(z) {
      if (!infinite || !Number.isFinite(z)) return;
      read();
      const metres = Math.floor(z);
      if (metres <= best) return;
      best = metres;
      try {
        localStorage.setItem(key, String(best));
      } catch {}
    },
  };
}
