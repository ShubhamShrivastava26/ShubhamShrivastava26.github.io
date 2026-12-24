# Kumar Shubham, portfolio

Plain HTML, CSS and a few small scripts, with no packages. The pages are in `src/pages`, the drawing for each app in `src/art`, and the styles, scripts and images in `src/static`.

`motion.js` runs everything that moves with the page. With reduced motion it does nothing and every page shows its finished state. The other scripts are the demos on the app pages.

## Build

```bash
node build.mjs
```

This writes the finished site to `docs/`, which GitHub Pages serves. It needs Node and nothing else. Run it after every edit and commit `docs/` too.

## Preview

```bash
python3 -m http.server 4173 --directory docs
```

## Change the address

Edit `url` in `site.json` and build again. Page links, the share image address, the sitemap and the `CNAME` file follow from it.

## The replay

`src/static/replay.json` holds what StructuredKit reported for two replies saved in its repository. No model runs on the site.

The typeface is Archivo, under the SIL Open Font License (`src/static/fonts/OFL.txt`).
