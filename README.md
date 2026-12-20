# Arcade

[Play the arcade](https://r-a-v-i-0-7.github.io/arcade/). GitHub Pages serves the root of the main branch. Updates to main publish automatically.

Serve the project root with `python3 -m http.server 8000` and open http://localhost:8000. The arcade uses browser ES modules, so opening the HTML directly via file:// will not load the game. No frontend build or runtime packages are required.

## Playing and navigating

The spotlight cycles through Afterglow, Going Under and Skyrend using the arrow buttons, dots or a swipe. Press / to search the library. Favorites are saved locally. Surprise me draws from the matching games or the full public library if there are no matches. Just Us sits at the bottom, outside the public game list.

Two Hearts and Afterglow request landscape fullscreen on touchscreens when you confirm your pair, tap Ready or start a race. Tap the rotating phone beside × to switch between portrait and landscape on supported devices. The inward arrows exit fullscreen. Once you choose a view, later rounds respect it until you reload.

In the other games, tap Landscape beside the × to enter fullscreen and turn the game sideways. Tap the same button again to exit fullscreen and release the orientation lock. If your browser cannot rotate the screen, turn your phone sideways with auto-rotate enabled. If fullscreen is unavailable, you can keep playing in the browser.

During a game, tap Pause or press Escape, then choose How to play. Resume continues the same run. Select the × in the game header to return to the arcade. Leaving a room as host disconnects the other players. In Going Under the host controls the shared pause. Guests can read the guide while the match continues.

The home page uses locally hosted Outfit and Archivo Black. Their licenses are in assets/.

## Browser checks

With the arcade running on port 8000 and Playwright and Chromium installed, run `node checks/navigation.cjs`. It checks the public library, the locked entrance, fullscreen on touch devices, Infinite mode switching and records, and the pause, help, resume, next vault and exit flows across portrait, landscape and desktop layouts. Set `ARCADE_URL` for a different local server or `CHROMIUM_PATH` for an existing Chromium executable. The usual `npm test` suite needs no browser.

## Games

- [Going Under](games/going-under/) — A real-time island brawl for 2–8 players. Play with friends by code or warm up against bots.

- [Skyrend](games/skyrend/) — Fly a dragon, reflect fireballs and build a collection of relics over a three-titan trial.
- [Purradox](games/purradox/) — Record your past selves to pull off eight clockwork museum heists and a new maze each day.

- [Bankshot](games/bankshot/) — Street basketball. Fake out defenders, play the glass and hit rainbow shots on three rooftop courts.

- [Powder](games/powder/index.html) — Carve between gates on three increasingly fast courses. Choose Infinite for a new slope each run. Speed increases every 12 seconds of active play. Miss three gates and the run ends. Your best distance is saved locally, separately from course points. Use A/D, the arrow keys or touch.
- [Selene](games/selene/index.html) — Land at three lunar sites. Lateral thrusters use A/D or arrows. Brake with Space, W, ↑ or the thrust button. The dotted path projects free fall.

- [Peak Hour](games/peak-hour/index.html) — On Call is a 150-second incident simulation. Respond to eight incidents while managing rollout times, budget, latency, retries, and queued writes. The Guide pauses play. Classic and Remix retain the earlier turn-based game.
- [ECHO](games/echo/index.html) — Navigate a fading maze with sonar. Move with arrows, WASD or touch. Press Space or tap the sonar control. Browser Back returns to the arcade.

## Just Us

[Two Hearts, One Controller](games/just-us/) follows two travelers on a journey to relight a lighthouse. Each player picks a bunny, kitten, bear, fox, red panda, otter, raccoon or owl and can enter a nickname. Each of the nine chapters is a continuous route. Across the journey there are 48 lantern checkpoints and 171 stars. Pass a lantern together to save progress without stopping. A fall or hazard sends both travelers back to the last lit lantern, keeping stars and opened gates. Meet at the heart arch to finish. The pause menu lets you return to the last checkpoint or restart the chapter.

One partner must hold the first sun while the other crosses the beam to the far switch. Stand on your own numbered seal to unlock bridges together. Watch for rising fire, swinging weights, rolling brambles and disappearing steps. A grounded player anchors the thread. Press Jump while dangling to climb back up.

Tap the lightbulb or press H for a hint about the current obstacle. Tap again to dismiss it. Hints stay on your screen and fade after a few seconds.

On one screen, use A/D/W and the arrow keys or both sets of touch buttons. Tilt steers player one. In Play both, switch with Q or Swap. Ice and blue steps hold under the waiting traveler in this mode.

Tap the smile to browse 56 reactions or use 1–8 for favorites. Tap the speech bubble or press Enter to choose a quick phrase or type a message of up to 80 characters. Hold Shift with the shortcut for player two. Each player's latest message stays on screen for six seconds of play. The game keeps no chat history.

On separate devices, choose Invite my partner and keep the host tab open. Approve the guest when they arrive. Pick your travelers independently, then both press Ready. Both players can use touch, tilt or either set of keys. As in Going Under, online play uses PeerJS and WebRTC and may be unavailable on restricted networks.

The setup pass stays outside this repository. It grants access to the encrypted chapter pack. Keep it private and use it again to recover access or set up a new browser. The password wraps the chapter key locally with Web Crypto (PBKDF2-SHA256 and AES-GCM). Reloading, locking or leaving the tab idle for 15 minutes ends the session. The guest receives the active chapter and game state. Players share their chosen names, characters, reactions and short messages during play. Names and progress are kept in memory for the session.

This is a browser-only lock for a game. Anyone with a copy of the setup pass can create a local password. Keep personal content out of the app. A new account system would need server-side access checks.

## Going Under

Choose Create room, pick a crab and share the link or six-character room code with friends. Anyone with the code can join between rounds. Keep the host tab open. The host can start with two players, add bots, pause for everyone and call a rematch. Leaving as host closes the room. Practice starts a local game against three bots without contacting the room service.

Drag anywhere, use tilt or use WASD or arrow keys. Slap (Space) pushes nearby crabs. Jump (Shift or J) dodges waves, quakes and slaps and can save a fall. Cracked tiles disappear in three seconds. Blue shields absorb a hit. Orange bolts boost your next slap. The last crab with lives wins. After three minutes, remaining lives, knockouts and hits determine the winner, with a draw for exact ties.

In Going Under, Back, End practice and Leave room return to the title screen. The × in the header returns to the arcade and stays hidden while a dialog is open.

The arena camera eases in as tiles sink. A gold YOU marker and a white ring identify your crab. The canvas renderer layers moving sea life (sea.js), cached island tiles (reef.js), crabs (crabs.js) and match effects (arena.js) over the lagoon artwork.

The host runs island.js at 60 Hz. match.js accepts input and sends state snapshots and events to guests, who interpolate movement between updates. The host is trusted. The room code grants entry, so use it with friends. There are no accounts or persistent match records. The browser remembers your nickname and crab selection.

The [PeerJS](https://peerjs.com/) 1.5.5 browser client is vendored in games/shared alongside PEERJS-LICENSE.txt. Online rooms use PeerJS Cloud for signaling and WebRTC data channels for play. This can expose network addresses to peers. Firewalls, network restrictions or service outages may prevent joining. Two tabs in the same browser profile can exchange match data over BroadcastChannel. Audio is synthesized locally. No microphone or camera is used.

## Skyrend

Drag anywhere, tilt the phone or use arrows or WASD. The dragon fires automatically. Stay under the titan’s eye to land hits. Only the bright stone between your wings takes damage. Tap Pulse or press Space as fireballs approach the gold ring. A pulse reflects shots for half a second. Near misses shorten the cooldown. Move clear of red lightning lanes.

Each titan offers a choice of relics until you have all eight. Defeat three titans to win, then continue into a harder cycle to improve your score. Daily flight gives everyone the same patterns and relic offers for the UTC day. Retry repeats a seed. New flight rolls another. Best scores are local to the browser.

Flight and combat run at 120 Hz in flight.js. The skies, articulated creatures and visual effects live in sky.js, creatures.js and paint.js. The controller in main.js handles touch, sound, UI and fixed simulation steps.

## Purradox

Tap a tile to walk a clear route. Swipe, tilt or use WASD or arrows to move one tile at a time. A move advances all cats by one beat. Stand on a lettered plate and tap Rewind (R or Space). Your double replays that path and holds the switch. Tap Wait (E or period) to sync with doubles or wait for a solid laser to become dotted. Undo (U or Backspace) removes the last step. Undo at the start removes the most recent recording and restores its path.

Reach the golden fish to clear the vault. Collect both gems in the final timeline for three stars. Your doubles can pick them up, too. Try to lower your total beats across all paths. The daily maze changes at midnight UTC. Stars and personal records stay in your browser.

Vaults, pathfinding and playback are in vaults.js. The seeded daily maze generator is in maze.js. Art and animation live in art.js. Browser controls are in main.js. Both new games share audio, canvas sizing, input and dialog helpers in games/shared/arc.js. Run `npm test` to check the deterministic simulations, including a search for perfect routes in all vaults and 365 daily layouts.

## Bankshot

Drag or swipe up on the court. Release in the green band for a direct shot or the gold band to use the backboard. Move sideways to center the dot over the rim. On a phone, Tilt adds horizontal aiming. Tap to fake a shot. On desktop hold Space to charge, press A/D or the arrows to aim, F to fake or R to arm a rainbow. Rainbow shots recharge after two regular baskets.

Street Tour gives you six attempts per court. Score at least 8, 12 and 15 respectively. A deep shot earns three points and other shots earn two. Banks, clean swishes, rainbows, well-timed fakes and streaks add bonuses. Later courts add crosswinds and a second defender. Pause for daily runs, unlimited shootaround, or Called Shots. In Called Shots, match the requested trick each possession and survive on three lives. Wind arrives at four calls, combined tricks at five and a double team at eight. Daily runs use a shared UTC seed. Scores are saved in this browser.

Run logic and defenders live in run.js. The three-dimensional ball flight, backboard, rim and block collisions are in physics.js. The perspective court, characters and effects use Canvas in court.js, players.js and render.js. Browser controls and audio live in main.js.

## Peak Hour development

Run `npm test` with Node 22+ for the simulation tests. The game uses a simplified model for learning. Latency is estimated from utilization and backlog. Each simulated second is a discrete step.

- shift.js handles traffic, delayed changes, retries, FIFO backlog counts, health and costs.
- incidents.js defines incident pairs, timing and response labels.
- live.js handles controls, sound, animation timing and incident reports.
- classic-engine.js and classic.js contain the turn-based simulation and interface.
- board.js and hardware.js draw the shared topology and projected equipment.
- style.css and live.css style the two experiences.

## Adding games

Create games/<slug>/index.html and link it from the root page with relative paths. Add each public game as an article with a unique ID in the library. Include index.html, arcade.css, lobby.js, arcade.js, night.js, assets/ and games/ in the static deployment. The separately hosted snapshot does not update with GitHub Pages.

## Action games

Each game exports a deterministic simulation step and a Canvas renderer. The shared stage runs physics at 120 Hz, binds multi-touch controls, auto-pauses in the background and stores best scores locally. The homepage reuses the renderers. The simulation tests exercise all three stages in each game and common failure paths.

## Afterglow

[Afterglow](games/afterglow/index.html) is a WebGL 2 night racer with three courses. Steer with A/D or the left/right arrows, brake with Space or Down, and use nitro with Shift or Up. Brake while turning to drift. Mobile supports simultaneous touch inputs. Choose Infinite in the garage for an untimed drive with heavier traffic as you go. The district changes every kilometre. Three hits end the drive. Garage settings, race times and your best Infinite distance are stored separately in the browser.

The deterministic physics and traffic model in physics.js is separate from the Three.js city renderer in world.js and the browser controller in main.js. Run the full suite with npm test. The local three.js bundle contains selected Three.js 0.180.0 exports and the geometry utility under the MIT license in THREE-LICENSE.txt. No CDN is required.

## Phone steering

Open the hosted arcade over HTTPS on a phone. Tap Tilt once and keep your phone steady until the check mark appears. Tap the checked button to recenter or turn tilt off. Rotate the screen and hold still to recalibrate. The preference is shared across the arcade on this browser. Browsers that require explicit permission may need a tap in each game.

- Going Under uses both axes. Use the on-screen buttons for Slap and Jump.
- Skyrend and Purradox use both axes. In Purradox, return to center to stop walking. In Skyrend, tap Pulse to reflect incoming shots.
- Bankshot uses left/right tilt to aim.
- Afterglow, Powder and Selene use left/right tilt. Keep using the buttons for drift, boost and thrust.
- ECHO uses both axes. Tilt the top edge away to move up, and tap the sonar button to ping.
- Peak Hour uses left/right tilt to browse enabled actions. Return to center between choices and tap Apply to confirm. Nothing is purchased automatically.

Sensor readings stay on the device. Touch and keyboard steering have priority. If readings are unavailable, continue with the original controls.
