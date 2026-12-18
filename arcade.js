import * as powder from "./games/powder/game.js";
import * as selene from "./games/selene/game.js";
import { createBoard } from "./games/peak-hour/board.js";
import { art, random } from "./games/shared/art.js";
const ctx = (id) => document.querySelector(id + " canvas").getContext("2d");
const snow = powder.start(1);
snow.z = 22;
snow.v = -3;
powder.draw(ctx("#powder"), 760, 400, snow, 3, true);
const moon = selene.start(1);
moon.flame = true;
selene.draw(ctx("#selene"), 760, 400, moon, 2, true);
const p = ctx(".peak");
p.canvas.width = 1440;
p.canvas.height = 800;
p.canvas.style.background = "#d3ebe4";
createBoard(p)({
  r: {
    incoming: 128,
    cap: 120,
    hits: 70,
    replica: 13,
    load: 39,
    primary: 44,
    pending: 8,
    missed: {},
  },
  stack: [1, 4, 1, 1, 1, 1],
  mode: "run",
  time: 531,
});
const c = ctx("#echo"),
  { sky, oval, line, glow, poly } = art(c),
  rnd = random(893);
c.fillStyle = sky(400, "#02091f", "#096381", "#020919");
c.fillRect(0, 0, 760, 400);
for (let k of [0, 1]) {
  c.save();
  if (k) {
    c.translate(760, 0);
    c.scale(-1, 1);
  }
  for (let i = 0; i < 5; i++) {
    let points = [0, 0];
    for (let j = 0; j < 80; j++)
      points.push(
        240 - i * 39 + 30 * Math.cos(j * 0.12) + rnd() * 30 - j * 0.76,
        j * 5,
      );
    poly(
      ["#054562", "#053451", "#052544", "#021530", "#020d1f"][i],
      ...points,
      0,
      400,
    );
  }
  c.restore();
}
for (let i = 0; i < 300; i++)
  oval("#9deeffaa", rnd() * 760, rnd() * 400, rnd() * 1.5);
glow(380, 200, 160, "#5cffff", "#03a6dc77", "#02bcdd00");
for (let i = 1; i <= 6; i++) {
  line("#36d4ff33", 1, 0, 278 + i * i * 2, 760, 278 + i * i * 2);
  c.beginPath();
  c.ellipse(380, 290, i * 42, i * 6, 0, 0, 7);
  c.strokeStyle = "#93f8ff66";
  c.stroke();
}
for (let i = 1; i < 6; i++) {
  c.beginPath();
  c.arc(380, 200, i * 34, 0, 7);
  c.strokeStyle = "#c1fcff77";
  c.stroke();
}
oval("#fff", 380, 200, 15);
