# DevShaarif Agency Site (Astro)

A concept homepage for an Astro and WordPress development studio with a live WebGL colour field, four switchable colourways and an editorial layout, that still scores **100 / 100 / 100 / 100 on Lighthouse, mobile and desktop**, on the deployed URL.

**Live demo:** https://astro-agency-site-01.vercel.app
**Earlier version (v1):** https://astro-agency-site-01.vercel.app/v1

![Colourway switch](docs/colourways.gif)

## The problem

Agency and portfolio sites usually pick one: a bold, animated look, or a fast page. Heavy hero videos, animation libraries and page builders push mobile Lighthouse scores down, which hurts SEO and first impressions on a phone. I wanted to show both can be true on the same page.

## What it does

- **Silk colour field hero.** A small WebGL shader (domain-warped noise) renders a slow, fluid gradient behind the headline.
- **Four colourways.** Teal, Cobalt, Ember and Lime. The switch is plain radio inputs and CSS `:has()`, so text colours and accents change with no JavaScript. The shader blends to the new palette when JS is available.
- **Editorial sections.** Bracket labels, a statement that fills in as you scroll, a services list with hover previews, a horizontal project rail with a scroll-linked progress bar, process steps and a large wordmark footer.
- **Motion layer.** Letter-by-letter headline, silk that follows the pointer, custom cursor, magnetic buttons, 3D tilt cards, pointer-following service previews and marquees that react to scroll speed. Pointer work is batched into one `requestAnimationFrame`.
- **Mega menus** for Services and Work, CSS only (`:hover` and `:focus-within`).
- **Real projects only.** The work rail links to my own portfolio builds (live demos or public code), each labelled as demo data.

## How it stays at 100

| Decision | Why |
| --- | --- |
| Astro static output, no UI framework | The page ships HTML and CSS plus three small scripts: the shader loader, its worker and the motion layer. |
| Shader runs in a Web Worker on an `OffscreenCanvas` | WebGL work stays off the main thread, so Total Blocking Time stays near 0. Browsers without `OffscreenCanvas` keep the CSS gradient. |
| Shader starts in an idle callback after `load`, renders at 25 to 40 percent resolution, about 25 fps, pauses off screen | A soft gradient needs few pixels, so it never competes with first paint. |
| Hero text is the LCP element, painted by CSS | LCP about 1.0 s on simulated mobile. |
| One self-hosted variable font, preloaded, with a metric-matched fallback | No third-party font request, minimal layout shift. |
| CSS inlined into the HTML | No render-blocking stylesheet request. |
| Images through `astro:assets` as AVIF and WebP, lazy, with `sizes` | Screenshots weigh a few KB to tens of KB each. |
| Scroll effects use CSS scroll-driven animations | No scroll listeners. Older browsers just show the content. |

### Lighthouse on the live URL (Lighthouse 13.8)

| Mobile | Desktop |
| --- | --- |
| ![Lighthouse mobile](docs/lighthouse-mobile.jpg) | ![Lighthouse desktop](docs/lighthouse-desktop.jpg) |

Scores vary a little between runs and machines. These are single runs against the deployed site.

## Screenshots

| Teal | Ember | Mobile |
| --- | --- | --- |
| ![Teal](docs/hero-teal.jpg) | ![Ember](docs/hero-ember.jpg) | ![Mobile](docs/mobile.jpg) |

| Mega menu | Services hover |
| --- | --- |
| ![Mega menu](docs/mega-menu.jpg) | ![Services](docs/services.jpg) |

## Stack

Astro 7, plain CSS, WebGL (GLSL) in a Web Worker, `astro:assets`, `@astrojs/sitemap`, Vercel

## Run it locally

```bash
git clone https://github.com/devshaarif2030/astro-agency-site-01
cd astro-agency-site-01
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview
```

## Project structure

```
src/pages/index.astro     v2 homepage
src/pages/v1.astro        first version, kept for comparison (noindex)
src/styles/v2.css         v2 styles, including the colourway tokens
public/silk.js            starts the shader worker after load
public/silk-worker.js     WebGL renderer on an OffscreenCanvas
public/fx.js              cursor, magnetic buttons, tilt, scroll-speed marquees, reveal fallback
vercel.json               cache and security headers
```

## Credits

Designed and built by [Muhammad Shaarif](https://devshaarif.com). Fonts: Inter Tight and Montserrat (SIL Open Font License).

## License

MIT
