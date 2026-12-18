# Arcade

A collection of browser games for keyboard and touch. Open [the arcade](index.html) locally or serve the repository root with `python3 -m http.server 8000`. No build step or package installation is required.

## Games

- [ECHO](games/echo/index.html) — Navigate a fading maze with sonar and escape the Listener. Move with WASD, arrows or the thumbstick. Press Space or tap the sonar button to ping. Use browser Back to return to the arcade.

## Add a game

1. Create `games/<slug>/index.html` and keep its assets in that folder.
2. Add an article to the root `index.html` linking to `./games/<slug>/index.html`.
3. Test the menu link and controls on desktop and mobile. Keep paths relative so the entire collection can be hosted under one GitHub Pages project path.
