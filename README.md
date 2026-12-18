# Arcade

Serve the project root with `python3 -m http.server 8000` and open http://localhost:8000. Peak Hour uses browser ES modules, so opening the HTML directly via file:// will not load the game. No frontend build or runtime packages are required.

## Games

- [Peak Hour](games/peak-hour/index.html) — On Call is a 150-second incident simulation. Respond to eight incidents while managing rollout times, budget, latency, retries, and queued writes. The Guide pauses play. Classic and Remix retain the earlier turn-based game.
- [ECHO](games/echo/index.html) — Navigate a fading maze with sonar. Move with arrows, WASD or touch. Press Space or tap the sonar control. Browser Back returns to the arcade.

## Peak Hour development

Run `npm test` with Node 22+ for the simulation tests. The game uses a simplified model for learning. Latency is estimated from utilization and backlog. Each simulated second is a discrete step.

- shift.js handles traffic, delayed changes, retries, FIFO backlog counts, health and costs.
- incidents.js defines incident pairs, timing and response labels.
- live.js handles controls, sound, animation timing and incident reports.
- classic-engine.js and classic.js contain the turn-based simulation and interface.
- board.js and hardware.js draw the shared topology and projected equipment.
- style.css and live.css style the two experiences.

## Adding games

Create games/<slug>/index.html and link it from the root page with relative paths. Include only index.html and games/ in the static deployment. The private hosted copy is a snapshot. Publish it again after changes to the GitHub project.
