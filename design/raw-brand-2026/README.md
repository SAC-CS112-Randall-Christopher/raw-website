# RAW brand kit - December 2026

This is the reusable AI and IT brand system for Randall Automation Works. It follows the supplied copper, charcoal, blue, and mountain business card and extends the website's existing Manrope / Source Serif 4 identity.

The canonical logo and marketing masters are in `public/brand/`. In the standalone kit, the same ready-to-use files are in `assets/`. All visible lettering in SVG logo and marketing assets is outlined, so rendering does not depend on a font installed by the recipient. PNG files are exports of those exact native SVGs; no raster image was traced or edited to create the marks.

## Identity

- Full company name: **Randall Automation Works**
- Short name: **RAW**
- Descriptor: **AI & IT Services for Small Businesses**
- Area: **Montrose / Western Colorado**
- Primary call to action: **Tell us what you need help with.**

The company name remains unchanged. The descriptor makes the broader service offering clear. See the repository's `BRAND.md` for the current brand policy and the PDF guide for visual use.

## Asset map

| File | Use |
| --- | --- |
| `raw-logo-horizontal-dark.svg` / `.png` | Transparent copper and paper logo for dark surfaces; 960 x 180 SVG; 1920 x 360 PNG |
| `raw-logo-horizontal-light.svg` / `.png` | Transparent deep copper and charcoal logo for light surfaces; same geometry |
| `raw-logo-mono-white.svg` / `.png` | Single paper-color version for dark surfaces |
| `raw-logo-mono-black.svg` / `.png` | Single charcoal version for light surfaces |
| `raw-mark.svg` / `.png` | Compact copper RAW with arc and ridge; 420 x 220 SVG; 1260 x 660 PNG |
| `raw-mark-light.svg` / `.png` | Compact charcoal version |
| `raw-mark-mono-white.svg` / `.png` | Compact paper-color version |
| `raw-mark-simple.svg` / `.png` | RAW letters without the arc or ridge for smaller uses |
| `raw-favicon.svg`, `.ico`, and sized PNGs | Copper serif R and a restrained arc on a charcoal tile; favicon, touch icon, and app icon |
| `raw-social-share.svg` / `.png` | 1200 x 630 social and website sharing artwork |
| `raw-social-square.svg` / `.png` | 1080 x 1080 marketing graphic with four service families |
| `raw-contact-card.svg` / `.png` | 1125 x 675 digital contact layout; not a printer-approved bleed file |
| `raw-email-signature.html` | Inline-style email signature referencing the logo on RAW's website |
| `raw-brand-tokens.css` / `.json` | Exact colors, type roles, spacing, service names, and voice values |

The `-dark` suffix means **for use on dark backgrounds**. These files have transparent backgrounds. It does not mean the logo itself is dark.

## Logo use

Preserve proportions. Use at least one fifth of the RAW capital height as clear space on every side. Use the full horizontal logo at 240 CSS pixels wide or larger. Use a compact mark below that size, and use the dedicated favicon at icon sizes. Do not add texture, shadows, outlines, gradients, or additional text to the master mark.

The logo includes the company name only. Keep the descriptor, service lists, contact information, and campaign messages as separate layout elements.

## Color use

Use charcoal `#111617` and paper `#EEECE7` for the main surfaces. Copper `#DFAD86` works as the identity accent and primary button fill on charcoal. Clear blue `#73B5D9` is for links and accents on dark surfaces. Use deep blue `#245F79` for links on light surfaces, and charcoal text on copper buttons. Deep copper `#92552F` is available for accents on light surfaces. Blue-gray `#527889` is decorative, rather than normal-size text.

Calculated contrast ratios for flat colors: paper/charcoal 15.45:1; copper/charcoal 9.09:1; clear blue/charcoal 8.12:1; deep blue/paper 5.95:1. Copper/paper and clear blue/paper are too low for normal body text. This is a palette check, not a certification of a whole page's accessibility.

## Typography and font notices

Use **Manrope** for ordinary customer-facing text, navigation, headings, labels, and buttons. Use **Source Serif 4** for the logo and occasional editorial accents. The font files used to build the native artwork are the existing unmodified repository files:

- `public/fonts/manrope-81401990.woff2`
- `public/fonts/source-serif-4-f81edfa3.woff2`

Both fonts link to the SIL Open Font License in their metadata. The upstream Version 1.1 license texts and exact embedded copyright notices are in `licenses/`. Only temporary build instances are converted to TTF for PDF embedding; do not distribute these build intermediates as a separate font product.

## Rebuild

From the repository, run:

```sh
python3 -m pip install 'fonttools[woff]' brotli cairosvg reportlab svglib pillow
python3 design/raw-brand-2026/build_brand.py
```

The script writes native assets to `public/brand/`, a six-page PDF and self-contained HTML overview to this design directory, and a standalone review package to `../output/raw-brand/`. The standalone review package includes unmodified source fonts in `fonts/`. To rebuild that package, run `python3 build_brand.py` from its folder after installing the same dependencies. In the repository, font paths are resolved relative to `public/fonts/`. `build/` contains temporary static fonts and page renders and should not be committed or distributed.

The build script does not alter or regenerate `raw-terrain.png` or `raw-terrain.webp`. That separately generated decorative artwork is a supporting campaign asset; the logos remain native vectors. If the terrain files are present, the script includes unchanged copies in the handoff package. See `licenses/ARTWORK-PROVENANCE.md` for the origin of each artwork category.

## Email signature

The installation HTML points to `https://randallautomationworks.com/brand/raw-logo-horizontal-light.png`. Install it only after that asset is available on the live website. Text, telephone, and email links remain usable if an email client blocks images. The review package also contains a self-contained preview. Email clients may adapt styling or block remote images; send a test message before using the signature broadly.

## Print

SVG masters are resolution independent. The contact-card layout is a digital design reference. A print shop should prepare its required trim, bleed, safe margins, color conversion, and proof. Flat copper is a color, not metallic foil; the original card's metallic effect is a separate visual treatment.

## Verification

The logo proof includes dark/light masters, a compact mark, a 240-pixel header sample, and the favicon. The PDF is rendered and visually reviewed page by page. Marketing PNGs are rendered from the same native SVG masters. `asset-manifest.json` records file hashes for the current asset set.
