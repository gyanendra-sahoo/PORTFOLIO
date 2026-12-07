# Gyanendra Sahoo — Portfolio

Personal portfolio of Gyanendra Sahoo, Software Engineer (Java Backend / Full-Stack).

Built with React and Vite. The page markup, styles and behaviour were converted from the original
HTML / CSS / JavaScript site, and the layout is kept identical.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually <http://localhost:5173>).

## Build

```bash
npm run build      # outputs to dist/
npm run preview    # serve the built site locally
```

## Structure

```
index.html              Vite entry (head, fonts, theme-before-paint script)
src/main.jsx            React entry
src/App.jsx             Page layout, header/menu/scroll behaviour
src/components/         One component per section (Hero, Sections, Featured, Projects, Contact, Chrome, shared)
src/lib/                Hooks (clock, reveals, theme), links, rate-limiter simulation, photo distortion
src/config.js           Contact links and project links (fill these in)
src/styles/styles.css   Stylesheet (unchanged from the original site)
public/assets/img/      Images
```

## Configuration

Edit `src/config.js`. Anything left `null` renders as a disabled "Link to be added" state instead of a dead link.

## Deployment

Deployed with GitHub Pages through `.github/workflows/deploy-pages.yml`. Every push to `main` runs
`npm ci && npm run build` and publishes `dist/`.
