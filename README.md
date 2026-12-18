# Arcade

Serve the project root with `python3 -m http.server 8000` and open http://localhost:8000. The arcade uses browser ES modules, so opening the HTML directly via file:// will not load the game. No frontend build or runtime packages are required.

## Games

- [Powder](games/powder/index.html) — Carve between gates on three increasingly fast courses. Use A/D, the arrow keys or touch.
- [Selene](games/selene/index.html) — Land at three lunar sites. Lateral thrusters use A/D or arrows. Brake with Space, W, ↑ or the thrust button. The dotted path projects free fall.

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

Create games/<slug>/index.html and link it from the root page with relative paths. Include index.html, arcade.css, arcade.js and games/ in the static deployment. The private hosted copy is a snapshot. Publish it again after changes to the GitHub project.

## Action games

Each game exports a deterministic simulation step and a Canvas renderer. The shared stage runs physics at 120 Hz, binds multi-touch controls, auto-pauses in the background and stores best scores locally. The homepage reuses the renderers. The simulation tests exercise all three stages in each game and common failure paths.

## Afterglow

[Afterglow](games/afterglow/index.html) is a WebGL 2 night racer with three courses. Steer with A/D or the left/right arrows, brake with Space or Down, and use nitro with Shift or Up. Brake while turning to drift. Mobile supports simultaneous touch inputs. Garage settings and best times are stored in the browser.

The deterministic physics and traffic model in physics.js is separate from the Three.js city renderer in world.js and the browser controller in main.js. Run the full suite with npm test. The local three.js bundle contains selected Three.js 0.180.0 exports and the geometry utility under the MIT license in THREE-LICENSE.txt. No CDN is required.

## Phone steering

Open the hosted arcade over HTTPS on a phone. Tap Tilt once and keep your phone steady until the check mark appears. Tap the checked button to recenter or turn tilt off. Rotate the screen and hold still to recalibrate. The preference is shared across the arcade on this browser. Browsers that require explicit permission may need a tap in each game.

- Afterglow, Powder and Selene use left/right tilt. Keep using the buttons for drift, boost and thrust.
- ECHO uses both axes. Tilt the top edge away to move up, and tap the sonar button to ping.
- Peak Hour uses left/right tilt to browse enabled actions. Return to center between choices and tap Apply to confirm. Nothing is purchased automatically.

Sensor readings stay on the device. Touch and keyboard steering have priority. If readings are unavailable, continue with the original controls.
