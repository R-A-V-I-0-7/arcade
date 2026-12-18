import { drawCourt, skyline, camera, stroke } from "./court.js";
import { defender, ball } from "./players.js";
import { drawHoop } from "./render.js?v=hoops1";
const c = document.querySelector("#bankshot canvas").getContext("2d");
const cam = camera({ x: 0, z: 5.5, distance: 5.5 }, 800, 480, null);
drawCourt(c, cam, skyline(0), 0, 0);
c.save();
c.translate(421, 175);
c.scale(2.25, 2.25);
c.translate(-400, -162);
drawHoop(c, cam.project);
c.restore();
defender(
  c,
  cam,
  { x: 1.43, z: 6.65, feet: 0.3, jump: 0.71, i: 0, wave: 0.3 },
  1.6,
);
for (let i = 0; i < 7; i++)
  stroke(
    c,
    i % 2 ? "#ffae3666" : "#fff2c97a",
    2 + i * 0.56,
    0,
    340 + i * 31,
    203,
    247 + i * 10,
  );
ball(c, 215, 270, 98, -0.35, true);
