import { bot, felt, orb, pin, star } from "./render.js";
const c = document.querySelector("#bankshot canvas").getContext("2d");
c.fillStyle = "#095456";
c.fillRect(0, 0, 800, 480);
c.translate(400, 240);
c.rotate(-0.22);
c.scale(2.8, 2.8);
c.translate(-200, -270);
c.drawImage(felt(1), 0, 0, 400, 540);
pin(c, { x: 67, y: 230 });
pin(c, { x: 326, y: 308 });
star(c, { x: 124, y: 200 }, 1);
star(c, { x: 255, y: 338 }, 3);
c.beginPath();
c.moveTo(142, 286);
c.lineTo(238, 241);
c.lineTo(337, 237);
c.strokeStyle = "#edffea";
c.lineCap = "round";
c.lineWidth = 2;
c.setLineDash([1, 7]);
c.stroke();
c.setLineDash([]);
bot(c, { x: 311, y: 224, r: 23, type: "mine", hp: 1, max: 1, id: 2 }, 1);
bot(c, { x: 214, y: 249, r: 31, type: "laser", hp: 2, max: 2, id: 1 }, 1);
for (let i = 1; i < 16; i++) {
  c.fillStyle = "rgba(191,255,220," + i * 0.012 + ")";
  c.beginPath();
  c.arc(14 + 7.5 * i, 346 - 3.5 * i, 7 + i, 0, Math.PI * 2);
  c.fill();
}
c.save();
c.translate(129, 289);
c.scale(1.8, 1.8);
orb(c, { x: 0, y: 0, r: 14 }, 0.22);
c.restore();
for (let i = 0; i < 16; i++) {
  const a = i * 2.4,
    x = 183 + Math.cos(a) * 45,
    y = 261 + Math.sin(a) * 39;
  if (x < 161) continue;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(
    x + Math.cos(a) * ((i % 4) + 1) * 3,
    y + Math.sin(a) * ((i % 4) + 1) * 3,
  );
  c.strokeStyle = i % 2 ? "#ffb632" : "#ffffb5";
  c.lineWidth = (i % 3) + 1;
  c.stroke();
}
