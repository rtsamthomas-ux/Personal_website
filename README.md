# Sam Thomas R T | Personal portfolio

A personal portfolio built with plain HTML, CSS and JavaScript. It opens with a scroll-driven intro, turns a year of GitHub commits into a star map, and shows my LeetCode progress and selected projects.

**Live site:** (https://knowaboutme-beta.vercel.app/)

## What's inside

- **Scroll intro:** scattered points fall into rings, 31 of them light up, and you zoom through into the site.
- **Commit sky:** my last 12 months of GitHub contributions drawn on a canvas. Each ring is a weekday and each active day is a star, joined in the order they happened. Hover to push the dots, click to send a ripple, press `Space` to replay the year, and use the arrow keys to step through active days.
- **LeetCode section:** 89 tiles, one per solved problem, coloured by difficulty, with stats and a short note on strengths.
- **Selected work:** a project list with category filters and hover details.
- **Custom cursor:** a star trail, two orbiting satellites, labels on links, and a burst on click.
- **Care for people:** responsive layout, keyboard focus styles, and reduced-motion support (the intro and animations switch off).

## Tech

- HTML, CSS and vanilla JavaScript. No framework and no build step.
- Canvas 2D for the commit sky, the intro and the cursor.
- Fonts: Manrope and DM Mono from Google Fonts.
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
script.js             intro, commit sky, LeetCode wall, filters, cursor
favicon.svg           site icon
favicon-32.png        icon fallback
apple-touch-icon.png  home-screen icon
```

## Updating the content

- **GitHub username:** change it in the `fetch(...)` URL near the end of `script.js`.
- **Snapshot data:** the `[week, weekday, count]` list in `script.js` is used when live data isn't available.
- **LeetCode numbers:** edit the `data-n` values and difficulty bars in `index.html`, and the tile counts (81 Easy, 7 Medium, 1 Hard) in `script.js`.
- **Projects:** each project is one `<article class="row">` in `index.html`.

## Deploy

Publish with GitHub Pages: put these files at the root of a repository named `rtsamthomas-ux.github.io`, then open **Settings → Pages** and choose **Deploy from a branch** with the `main` branch and the `/ (root)` folder.

## Inspiration

Design ideas came from [Anime.js](https://animejs.com/), [Alche](https://alche.studio/), [Sutéra](https://www.sutera.ch/) and [Lax Space](https://www.laxspace.co/). This is an original implementation and no code or assets were copied.

## License

© 2026 Sam Thomas R T. All rights reserved.
