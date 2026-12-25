# Nullarc: animated website template for a software company

A corporate website built with Astro 7. A live WebGL backdrop changes shape as you scroll, charts draw themselves from data, and every page scores 100 in Lighthouse.

**[Live demo](https://it-company-template-pink.vercel.app/)**

[![Scrolling through the home page: the backdrop changes shape, diagrams move and case studies stack up](docs/images/preview.webp)](https://it-company-template-pink.vercel.app/)

Nullarc is a fictional Australian company. Its people, clients and figures are invented.

## What is inside

- **A backdrop with five formations.** About 9,000 marks, dashes for ones and rings for zeros, regroup into a magnetic ring, data streams, server racks, a terrain and a map of Australia. It is plain WebGL2 in a web worker, with no 3D library.
- **Animated charts and diagrams.** Nine components in inline SVG and CSS, drawn at build time from one data file.
- **Photo effects.** Mineral glitter that follows the pointer, a scan that resolves a photo from coarse marks, and strips that slide into register.
- **Dark and light themes.** The switch opens as a circle from the button.
- **Eleven pages.** Home, services, work, four case studies, about, contact, privacy and 404.
- **A contact form and map.** The form validates and then stops, because it is a demo. Google Maps loads only after a click.
- **Motion that can be turned off.** The header has a pause button, and the site follows the system setting for reduced motion.

| | |
| --- | --- |
| ![Services as an index with a live drawing](docs/images/services.webp) | ![Case studies that stack while scrolling](docs/images/work.webp) |
| ![Delivery board with a pipeline diagram](docs/images/delivery.webp) | ![Contact section with a map of Australia](docs/images/contact.webp) |

![Light theme and phone layout](docs/images/light-and-phone.webp)

## Lighthouse

| | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Desktop | 100 | 100 | 100 | 100 |
| Mobile | 100 | 100 | 100 | 100 |

Measured with Lighthouse 13.9 on the [live site](https://it-company-template-pink.vercel.app/) on 25 December 2026, on all ten pages. Performance is the median of three runs on mobile. A busy machine lowers the mobile score, so close heavy programs before you compare.

Run it yourself with `npm run build` and then `npm run audit -- / /services/ /work/`. The script needs Chrome. Add `--runs 3` for a median, or `--url https://example.com` to test a deployed site.

The site also passes the applicable Agentic Browsing checks. It serves [`/llms.txt`](https://llmstxt.org/), and the contact form describes itself to browser agents through WebMCP attributes. Crawlers look for `llms.txt` at the root of a domain, so host the site there rather than under a subpath.

## Run it

You need Node 22.23.4 or newer.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static files in dist/
npm run serve     # dist/ with compression, as a real host would serve it
npm run check     # types
```

## Make it yours

| To change | Edit |
| --- | --- |
| Company, contacts, services, cases, figures | `src/data/site.ts` |
| Longer text on the inner pages | `src/components/pages/notes.ts` |
| Colours, type scale, spacing | the tokens at the top of `src/styles/global.css` |
| Photos | `src/assets/photos/`, keeping the file names |
| Backdrop formation behind a section | its `data-scene` attribute: `ring`, `streams`, `stack`, `terrain` or `australia` |

```
src/
  components/
    charts/    charts and diagrams
    home/      sections of the home page
    layout/    header, footer, contact form, map
    media/     photos and their effects
    pages/     parts of the inner pages
    scene/     WebGL backdrop
  data/        all content
  pages/       routes
```

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frever273%2Fit-company-template)

**Vercel.** Use the button, or import your own copy of the repository. `vercel.json` holds the settings, and there are no variables to fill in. Every push to `main` then deploys.

**Anywhere else.** Upload `dist/`. Set `SITE_URL`, and `SITE_BASE` if the site lives under a subpath.

## Credits

- Designed and built by [rever273](https://github.com/rever273).
- Photos come from Pexels. Photographers are listed in [docs/photo-credits.md](docs/photo-credits.md).
- The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License.
- The coastline comes from [Natural Earth](https://www.naturalearthdata.com/) through [world-atlas](https://github.com/topojson/world-atlas).

## Licence

The code is under the [MIT licence](LICENSE). Photos and the typeface keep their own licences.
