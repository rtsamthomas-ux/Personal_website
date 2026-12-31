# Sam Thomas R T | Personal portfolio

A personal portfolio built with plain HTML, CSS and JavaScript. It opens with a scroll-driven intro, turns a year of GitHub commits into a star map, and shows my LeetCode progress and selected projects.

**Live site:** (https://samthomas.vercel.app/)

## What's inside

- **Loader:** a ring of 0s and 1s that lights up with real loading progress (fonts, WebGL, data, page load). When it is full, a "Run sam.exe" button appears (or press Enter); pressing it switches sound on and the loader opens like an aperture. "Enter without sound" goes in silently.
- **Scroll intro:** a line of code types out, shatters into a tunnel of glyphs, swirls into a galaxy, settles into my name, and the camera dives through the O. It is driven by scroll, so it also plays backwards.
- **Code background:** a WebGL shader that draws the screen as a grid of characters, with falling streams of 0s and 1s, a soft green glow around the cursor that reveals real source code and fades behind it like a trail, and a ripple on every click. Falls back to a gradient without WebGL.
- **Particle name:** "Sam Thomas" drawn in particles that burst out of the loader, dodge the cursor and drift apart as you scroll.
- **The route:** on wide screens, About, Outside class, LeetCode and Commit sky sit on a 2 by 2 map. Scrolling flies the camera right, down, then left, pulling back mid-flight to show the route. A minimap jumps between panels. Phones and reduced-motion get a normal vertical page.
- **Commit sky:** my last 12 months of GitHub contributions drawn on a canvas. Hover, click for a ripple, `Space` to replay, arrow keys to step through active days.
- **LeetCode wall:** 100 tiles, one per solved problem, coloured by difficulty.
- **Repos in orbit:** every public project is a planet and its key ideas are moons. Planets are born from the sun, leave comet tails, and a data beam links the sun to the one you hover. Drag to spin, pick a planet to fly in and read its details.
- **Cursor and buttons:** a targeting reticle that snaps around anything clickable, live coordinates, magnetic buttons, labels that decode on hover and direction-aware fills.
- **Sound:** every sound is synthesized live with the Web Audio API (no audio files) and kept small and quiet, like a well-made app: a soft tick on hover, a crisp click on buttons and links, key clicks and an airy sweep in the intro, soft mallet notes on the LeetCode wall, a sonar ping in the commit sky and a chime when you fly to a planet. Scrolling and clicks on empty space are silent. It is on by default and starts on your first click, tap or key press (browsers block sound before that). The toggle in the header (bottom-right on phones) turns it off and remembers that choice.
- **Colour roles:** bone paper with ink text; forest green is code (the reveal under the cursor, commits, Easy problems), rust is anything you do (cursor, clicks, highlights), ink is for buttons and the active nav. All colours live in CSS custom properties, and the canvases and WebGL shader read them from there.
- **Themes:** bone and forest by default; the round button in the header (bottom-right on phones) switches to graphite and lime or oxide and copper, and remembers the choice. The canvases and the WebGL background repaint live.
- **Care for people:** responsive layout, keyboard focus styles, a skip link, and reduced-motion support.

## Tech

- HTML, CSS and vanilla JavaScript. No framework and no build step.
- WebGL for the background; Canvas 2D for the name, commit sky and loader; Web Audio for sound.
- Fonts: Anybody (headings, a variable-width font), Instrument Sans (body) and JetBrains Mono (labels and numbers) from Google Fonts.
- Live contribution data comes from a public GitHub contributions API. If it can't be reached, the page falls back to a saved snapshot.

## Run it locally

Open `index.html` in a browser. For the live GitHub data, serve the folder instead:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Project structure

```
index.html            page content
styles.css            design, layout, cursor and animation styles
script.js             loader, code background, intro, particles, route, commit sky, LeetCode wall, orbit, cursor
favicon.svg           site icon
favicon-32.png        icon fallback
apple-touch-icon.png  home-screen icon
```

## Updating the content

- **GitHub username:** change it in the `fetch(...)` URL near the end of `script.js`.
- **Snapshot data:** the `SNAP` list of dates and counts in `script.js` is used when live data isn't available.
- **LeetCode numbers:** edit the `data-n` values and difficulty bars in `index.html`, and the tile counts (88 Easy, 10 Medium, 2 Hard) in `script.js`.
- **Projects:** each project is one `<article class="row">` in `index.html`.

## Deploy

Publish with GitHub Pages: put these files at the root of a repository named `rtsamthomas-ux.github.io`, then open **Settings → Pages** and choose **Deploy from a branch** with the `main` branch and the `/ (root)` folder.

## Inspiration

Design ideas came from [Anime.js](https://animejs.com/), [Alche](https://alche.studio/), [Sutéra](https://www.sutera.ch/) and [Lax Space](https://www.laxspace.co/). This is an original implementation and no code or assets were copied.

## License

© 2026 Sam Thomas R T. All rights reserved.
