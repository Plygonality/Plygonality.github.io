# Plygonality.github.io

Personal website: https://plygonality.github.io

The pages are plain HTML, CSS and JavaScript. They are generated, so don't edit the HTML by hand.

- Page text: `_src/content.py`. Articles: `_src/posts/`. Layout: `_src/build.py`. Design tokens: top of `css/site.css`.
- Build: `CONTACT_EMAIL=<address> python _src/build.py` (Python 3.12 or newer, no packages needed). Without the address it stops, so the email links can't disappear unnoticed.
- Blog tags: `astronomy` (objects in space or data about them), `tools` (software you can run yourself) and `physics` (the post explains or simulates a physical process). A post can have several. The list is `TOPICS` in `_src/build.py`; the build stops at a tag that isn't in it.
- Tool demonstrations use `js/data/tools.js`. Refresh it with `python _src/data.py <folder with clones of the tool repositories>`.
- GitHub Pages does not publish `_src/`, because its name starts with an underscore. Don't add a `.nojekyll` file.

All artwork © 2026 Plygonality. All rights reserved.
Fonts: Achtkant, Funnel Sans, Inter and JetBrains Mono, SIL Open Font License.

## Sky viewer

`js/sky.js` is the viewer: Aladin Lite with live survey tiles from the CDS in Strasbourg. Every `[data-sky]` element opens it. Where those tiles can't be reached (no WebGL2, offline, or a preview that blocks other sites) it loads `js/sky-local.js`, which shows stored images from `art/sky/zoom/` with the same controls. Those images were rendered by the CDS hips2fits service from DSS2, DESI Legacy Surveys DR10, DECaPS DR2, 2MASS, COSMOS-Web DR1 (Webb, Hubble) and Euclid DR1. `art/sky/gaia-sky.webp` is the Gaia DR3 colour map in a Hammer projection.

Aladin Lite 3.9.5 (LGPL-3.0-or-later) is served from `js/vendor/`, an unmodified copy of the npm package, so no third-party script runs on the site. To update it, add the new version's folder there and change `LIB` in `js/sky.js`.

## Design notes

- **Colour.** Near-black, white and one mid grey. Only the renders and telescope images have colour. Two data series differ in brightness, line style or marker.
- **Type.** Achtkant for all headings (h1 to h6), Funnel Sans for text, JetBrains Mono in small capitals for labels, numbers and buttons. The opening of the home page uses Achtkant and Inter.
- **Sections** start with a number and a label (01 / About), then a large heading. Hairlines that end in a small cross separate them.
- **Buttons** are pills: white for the main action, outlined for the second. The chosen option is always white.
- **Motion** answers an action or shows how a figure is read. Nothing loops, and all of it is off when the visitor's system asks for reduced motion.
- **Home banner.** `art/hero-europa.jpg` and `art/hero-europa-phone.jpg`, set in `css/site.css` as `--hero-img`. The earlier Earth banner is still in `art/hero-desktop.jpg` and `art/13.jpg`.
- **ASCII effect on the home banner and the 404 page.** `js/ascii.js`; styles at the end of `css/site.css`. Patch size, trail length and the star area are at the top of the script. If the banner's position in the CSS changes, change `POS_Y` with it. The "ASCII / off/on" choice is stored in the visitor's browser. The 404 page is the reverse: all characters, and the pointer brings the image back. Which pages use it is listed at the end of the script.
