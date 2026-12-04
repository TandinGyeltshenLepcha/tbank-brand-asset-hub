/**
 * Section content registry for the content page.
 *
 * Hierarchy:  Book > Section > Panel > Asset
 *   - Book/Section come from BOOKS in app.js (ids are the existing slugs).
 *   - A Panel is one horizontal view of a section (one ruler tick).
 *   - An Asset is a file/swatch/specimen shown inside a panel.
 *
 * Only content that really exists in the project is listed here. A section with
 * no entry falls back to one honest "not available yet" panel — nothing is
 * invented. Add real content by adding an entry to SECTION_CONTENT.
 *
 * @typedef {{label?:string, src:string, bg:string, fg:string, filter?:string,
 *            download?:{href:string, filename:string, label:string}}} LogoCard
 * @typedef {{title?:string, kind:'cards'|'swatches'|'specimens'|'palette'|'elements'|'empty',
 *            items?:any[], note?:string}} Panel
 */

// One naming convention for displayed assets and browser-saved downloads.
const tBankAssetName = value => 'T Bank ' + String(value)
 .replace(/^t\s*bank[\s_-]*/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
const tBankDownloadName = value => {
 const file = decodeURIComponent(String(value).split('?')[0].split('/').pop());
 const dot = file.lastIndexOf('.');
 const aliases = {'tbank-logo-primary':'Primary Logo','tbank-logo-inverse':'Inverse Logo','tbank-logo-monochrome-negative':'Monochrome White Logo','tbank-logo-monochrome-positive':'Monochrome Black Logo','tbank-symbol':'Logo Symbol','Monochrome Black':'Monochrome Black Logo','tbank-brand-book':'Brand Book','tbank-social-square-templates':'Social Post Templates','tbank-social-story-templates':'Social Story Templates'};
 const stem = dot > 0 ? file.slice(0,dot) : file;
 return tBankAssetName(aliases[stem] || stem) + (dot > 0 ? file.slice(dot).toLowerCase() : '');
};

const LOGO_SRC = 'assets/logos/tbank-logo-display.svg';

/** Shown under the section title when a section has no description of its own. */
const FALLBACK_DESC = 'Placeholder content. Approved T Bank assets and downloads will be connected here; nothing on this page is an official file.';

/* Existing palette data (previously inline in app.js renderPanel). [name, hex, ink] */
const COLOUR_SWATCHES = [
  ['Royal Purple', '#381F68', '#fff'], ['Prosperity Orange', '#F58113', '#1A1A1A'],
  ['Sernya Gold', '#FAD409', '#1A1A1A'], ['Heritage Amber', '#F79F1F', '#1A1A1A'],
  ['Sweet Cream', '#F7F5F0', '#1A1A1A'], ['Midnight Dark', '#242127', '#fff']
];

/* Existing type data (previously inline in app.js renderPanel). */
const TYPE_SPECIMENS = [
  { name: 'Playfair Display', sample: 'Aa', font: 'var(--serif)', use: 'Headlines, statements and key brand messaging' },
  { name: 'IBM Plex Sans', sample: 'Aa', font: 'var(--sans)', use: 'Body copy, interface labels, captions and supporting information' },
  { name: 'Font files', empty: true, use: 'See the Typography section for downloads.' }
];

const GLYPH_PAIRS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c => c + c.toLowerCase());
const GLYPH_NUMS = '0 1 2 3 4 5 6 7 8 9'.split(' ');
const GLYPH_SYMS = '~ ` ! @ # $ % ^ & * ( ) _ - : ; \u201c \u2018 , ? / |'.split(' ');
/** Real font files bundled in assets/fonts (both families are SIL Open Font License, which allows redistribution). */
const fontFiles = (dir, base) => [
  { label: 'Regular', href: `assets/fonts/${dir}/${base}-Variable.ttf`, filename: `${base}-Variable.ttf` },
  { label: 'Italic', href: `assets/fonts/${dir}/${base}-Italic-Variable.ttf`, filename: `${base}-Italic-Variable.ttf` },
  { label: 'License', href: `assets/fonts/${dir}/OFL.txt`, filename: `${base}-OFL.txt` }
];
const typeface = (name, font, role, files) => ({ name, font, role, files, pairs: GLYPH_PAIRS, nums: GLYPH_NUMS, syms: GLYPH_SYMS });

const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', ');

/** Logo files bundled in assets/logos. `dl` = label used in the download button. */
const L = f => `assets/logos/${f}`;
const logoCard = (label, file, bg, fg, dl, desc) => ({
  label, desc, src: L(file), bg, fg,
  download: { href: L(file), filename: file, label: `Download ${dl} (${file.split('.').pop().toUpperCase()})` }
});
const LOGO_CARDS = {
  primary: () => ({ ...logoCard('Primary logo', 'tbank-logo-primary.svg', '#fff', 'var(--purple)', 'primary logo', 'Use the full-colour logo on light backgrounds.'), src: L('tbank-logo-display.svg?v=transparent-2') }),
  symbol: () => logoCard('Symbol', 'tbank-symbol.png', '#fff', 'var(--purple)', 'symbol', 'The symbol on its own, for small or square spaces.'),
  inverse: () => logoCard('Inverse logo', 'tbank-logo-inverse.png', '#59447D', '#fff', 'inverse logo', 'Use on dark or brand-coloured backgrounds.'),
  negative: () => logoCard('Monochrome negative', 'tbank-logo-monochrome-negative.png', '#000', '#fff', 'monochrome negative logo', 'Use on dark backgrounds when only one colour is available.'),
  positive: () => logoCard('Monochrome positive', 'tbank-logo-monochrome-positive.png', '#fff', '#1A1A1A', 'monochrome positive logo', 'Use on light backgrounds when only one colour is available.')
};
// Preserve the transparent previews and offer the supplied editable sources.
const logoSourceFiles = {
 primary: ['tbank-logo-primary.svg','tbank-logo-primary.png','Primary Logo.psd'],
 inverse: ['tbank-logo-inverse.png','Inverse Logo.psd'],
 negative: ['tbank-logo-monochrome-negative.png','Monochrome White Logo.psd','Monochrome Logo.psd'],
 positive: ['tbank-logo-monochrome-positive.png','Monochrome Black.psd']
};
Object.entries(logoSourceFiles).forEach(([key,files])=>{
 const make=LOGO_CARDS[key];
 LOGO_CARDS[key]=()=>({...make(),downloads:files.map(filename=>({href:L(filename),filename,label:`Download ${filename}`}))});
});
/** Kept for the Official Logos section: the primary logo plus symbol. */
const primaryLogoCard = () => LOGO_CARDS.primary();

/** A graphic-element file pair under assets/elements/ (SVG is shown and downloadable, PNG is the transparent raster). */
const elFile = (id, label) => ({ id, label, svg: `assets/elements/svg/${id}.svg`, png: `assets/elements/png/${id}.png` });

/** @type {Record<string,{desc?:string, panels:Panel[]}>}  key = `${book.id}/${section.id}` */
const SECTION_CONTENT = {
  'identity/logo': {
    desc: 'The official marks that represent T Bank. Find the right version for your next design.',
    panels: [
      { label: 'Primary Logo', kind: 'logo-feature', primary: LOGO_CARDS.primary(), symbol: LOGO_CARDS.symbol() },
      {
        title: 'Logo Variations', label: 'Logo Variations', kind: 'cards',
        items: [LOGO_CARDS.inverse(), LOGO_CARDS.negative(), LOGO_CARDS.positive()]
      }
    ]
  },
  // Brand Guidelines: the supplied brand book PDF, shown page by page (JPG renders of the PDF) with the PDF itself for download.
  'guidelines/brand-book': {
    desc: 'The complete T Bank brand book. Page through it here or download the PDF.',
    panels: [
      { label: 'Brand Book', kind: 'pdf',
        pdf: { file: 'assets/brandbook/tbank-brand-book.pdf', filename: 'TBank-Brand-Book.pdf', size: '1.1 MB', pages: 43,
          page: n => `assets/brandbook/pages/p-${String(n).padStart(2, '0')}.jpg?v=latest-20261204`,
          chapters: [['Cover',1],['Contents',2],['Foundations',3],['Logo',11],['Colour',21],['Typography',26],['Graphic',31],['Imagery',33],['Voice',36],['Icons',40]] } }
    ]
  },
  // Social Media Templates > Colour-Based Template System: one editorial spread (intro + four colour blocks).
  'social/colour-based-template-system': {
    desc: 'Pick the colour first. It tells people what the message is for.',
    panels: [
      { label: 'Colour System', kind: 'spread',
        eyebrow: 'Colour-based template system', heading: ['Four Colours.', 'Four Jobs.'],
        body: ['Prosperity Orange asks for action. Royal Purple builds trust. Midnight Dark signals security. Sweet Cream keeps everything in order.'],
        items: [
          { num: '01', name: 'Prosperity Orange', role: 'Action', hex: '#F58113', cmyk: '0 45 92 4', ink: '#242127' },
          { num: '02', name: 'Royal Purple', role: 'Trust, premium & information', hex: '#381F68', cmyk: '43 70 0 59', ink: '#FFFFFF' },
          { num: '03', name: 'Midnight Dark', role: 'Security & serious communication', hex: '#242127', cmyk: '8 15 0 85', ink: '#FFFFFF' },
          { num: '04', name: 'Sweet Cream', role: 'Structural neutral', hex: '#F7F5F0', cmyk: '0 1 3 3', ink: '#381F68' }
        ] }
    ]
  },
  // Social Media Templates > Template Gallery: four square templates in one master .ai (one artboard each); previews are exported from that file.
  'social/template-gallery': {
    desc: 'Ready-to-edit posts and stories for Instagram and Facebook. Choose a template, download the file, replace the content.',
    panels: [
      { title: 'Post Templates', label: 'Post Templates', kind: 'gallery', spec: '1080 \u00d7 1080 px \u00b7 Instagram & Facebook feed',
        file: { href: 'assets/social/templates/tbank-social-square-templates.ai', filename: 'TBank-Social-Square-Templates.ai', size: '13.8 MB', format: 'Adobe Illustrator' },
        fonts: [
          { label: 'Playfair Display', href: 'assets/fonts/playfair-display/PlayfairDisplay-Variable.ttf', filename: 'PlayfairDisplay-Variable.ttf' },
          { label: 'IBM Plex Sans', href: 'assets/fonts/ibm-plex-sans/IBMPlexSans-Variable.ttf', filename: 'IBMPlexSans-Variable.ttf' }
        ],
        items: [
          { num: '01', name: 'Product Highlight', use: 'Cards and everyday products', colour: 'Royal Purple', hex: '#381F68', role: 'Trust & information', artboard: 1, img: 'assets/social/templates/01-product-highlight.jpg' },
          { num: '02', name: 'Recruitment', use: 'Hiring and careers', colour: 'Prosperity Orange', hex: '#F58113', role: 'Action', artboard: 2, img: 'assets/social/templates/02-recruitment.jpg' },
          { num: '03', name: 'Rate & Offer', use: 'Deposits, rates and offers', colour: 'Royal Purple', hex: '#381F68', role: 'Trust & information', artboard: 3, img: 'assets/social/templates/03-rate-and-offer.jpg' },
          { num: '04', name: 'Security Alert', use: 'Fraud awareness and security notices', colour: 'Midnight Dark', hex: '#242127', role: 'Security', artboard: 4, img: 'assets/social/templates/04-security-alert.jpg' }
        ] },
      { title: 'Story Templates', label: 'Story Templates', kind: 'gallery', ratio: '9/16', spec: '1080 \u00d7 1920 px \u00b7 Instagram & Facebook Stories',
        file: { href: 'assets/social/stories/tbank-social-story-templates.ai', filename: 'TBank-Social-Story-Templates.ai', size: '11.0 MB', format: 'Adobe Illustrator' },
        fonts: [
          { label: 'Playfair Display', href: 'assets/fonts/playfair-display/PlayfairDisplay-Variable.ttf', filename: 'PlayfairDisplay-Variable.ttf' },
          { label: 'IBM Plex Sans', href: 'assets/fonts/ibm-plex-sans/IBMPlexSans-Variable.ttf', filename: 'IBMPlexSans-Variable.ttf' }
        ],
        items: [
          { num: '01', name: 'Product Highlight', use: 'Cards and everyday products', colour: 'Royal Purple', hex: '#381F68', role: 'Trust & information', artboard: 3, img: 'assets/social/stories/01-product-highlight.jpg' },
          { num: '02', name: 'Recruitment', use: 'Hiring and careers', colour: 'Prosperity Orange', hex: '#F58113', role: 'Action', artboard: 4, img: 'assets/social/stories/02-recruitment.jpg' },
          { num: '03', name: 'Rate & Offer', use: 'Deposits, rates and offers', colour: 'Royal Purple', hex: '#381F68', role: 'Trust & information', artboard: 2, img: 'assets/social/stories/03-rate-and-offer.jpg' },
          { num: '04', name: 'Security Alert', use: 'Fraud awareness and security notices', colour: 'Midnight Dark', hex: '#242127', role: 'Security', artboard: 1, img: 'assets/social/stories/04-security-alert.jpg' }
        ] }
    ]
  },
  // Social Media Templates > Platform Adaptations: the two formats, with size, ratio and design guidelines.
  'social/platform-adaptations': {
    desc: 'The same message, shaped for each format. Check the size and follow the guidelines when adapting a layout.',
    panels: [
      { label: 'Square Post', kind: 'platforms', items: [
          { num: '01', name: 'Square Post', size: '1080 \u00d7 1080 px', ratio: '1:1 ratio', ar: '1/1', img: 'assets/social/templates/01-product-highlight.jpg',
            desc: 'Designed for Instagram and Facebook feed posts.',
            rules: ['Keep the logo, headline, and supporting message within safe margins.', 'Use the approved colour system for the message being communicated.', 'Maintain the signature rule line and typography hierarchy.', 'Keep product photography within the intended composition, allowing approved edge bleed.'] }
        ] },
      { label: 'Story', kind: 'platforms', items: [
          { num: '02', name: 'Story', size: '1080 \u00d7 1920 px', ratio: '9:16 ratio', ar: '9/16', img: 'assets/social/stories/02-recruitment.jpg',
            desc: 'Designed for Instagram and Facebook Stories.',
            rules: ['Adapt the composition for vertical viewing rather than stretching the square.', 'Position key text away from the top and bottom interface overlays.', 'Extend or reframe photography to fill the taller canvas.', 'Preserve the headline hierarchy, brand colours, and logo legibility.'] }
        ] }
    ]
  },
  // Colour Palette: each item is a base colour; the page derives its tints/shades (3 dots per row) and the hover wash from it.
  'identity/colour-palette': {
    desc: 'The colours that represent T Bank. Hover or tap a tint to preview it. Click a value to copy it.',
    panels: [
      { title: 'Primary Color', kind: 'palette', items: [{ name: 'Royal Purple', hex: '#381F68' }, { name: 'Prosperity Orange', hex: '#F58113' }] },
      { title: 'Secondary Color', kind: 'palette', items: [{ name: 'Sernya Gold', hex: '#FAD409' }, { name: 'Heritage Amber', hex: '#F79F1F' }] },
      { title: 'Neutral Color', kind: 'palette', items: [{ name: 'Midnight Dark', hex: '#242127' }, { name: 'Sweet Cream', hex: '#F7F5F0' }] }
    ]
  },
  // Typography: primary + secondary typeface (copy supplied by the brand team).
  'identity/typography': {
    desc: 'The typefaces that give T Bank its voice. Playfair Display leads, IBM Plex Sans supports.',
    panels: [
      { title: 'Primary Typeface', label: 'Primary Typeface', kind: 'typeface',
        text: 'Playfair Display is T Bank\u2019s primary typeface, used for headlines, statements, and key brand messaging because it conveys trust, elegance, and authority. With its refined letterforms and timeless character, Playfair Display reflects the personality of T Bank: confident, forward-looking and people-focused.',
        items: [typeface('Playfair Display', 'var(--serif)', 'Headlines \u00b7 Statements \u00b7 Key messaging', fontFiles('playfair-display', 'PlayfairDisplay'))],
        note: 'Variable TTF files under the SIL Open Font License.' },
      { title: 'Secondary Typeface', label: 'Secondary Typeface', kind: 'typeface',
        text: 'IBM Plex Sans is T Bank\u2019s secondary typeface, used for body copy, interface labels, captions and supporting information. With its clean, modern forms and excellent readability, IBM Plex Sans brings clarity and versatility to the brand, complementing our primary typeface while ensuring a consistent and accessible voice across all touch points.',
        items: [typeface('IBM Plex Sans', 'var(--sans)', 'Body \u00b7 Labels \u00b7 Captions', fontFiles('ibm-plex-sans', 'IBMPlexSans'))],
        note: 'Variable TTF files under the SIL Open Font License.' }
    ]
  },
  // Graphic Elements: the supplied pattern files (SVG + PNG). Each family = a main panel + a variations panel.
  // `label` is the short name used on the ruler. Icons have no files yet, so that panel shows the honest empty state.
  'identity/graphic-elements': {
    desc: 'The graphic shapes that support the T Bank brand. Download the version you need for your next design.',
    panels: [
      { title: 'Flowing Band', label: 'Flowing Band', kind: 'elements', size: 'main', items: [elFile('01-flowing-band-main', 'Main')],
        note: 'These are vector reconstructions of the reference artwork, not original master files.' },
      { title: 'Flowing Band Variations', label: 'Band Variants', kind: 'elements', cols: 2, items: [
        elFile('01-flowing-band-v01', 'Slim Ribbon'), elFile('01-flowing-band-v02', 'Shallow Orange Wedge'),
        elFile('01-flowing-band-v03', 'Fine Outlines'), elFile('01-flowing-band-v04', 'Broad Layered Ribbon')] },
      { title: 'Corner Sweep', label: 'Corner Sweep', kind: 'elements', size: 'main', items: [elFile('02-corner-sweep-main', 'Main')] },
      { title: 'Corner Sweep Variations', label: 'Sweep Variants', kind: 'elements', cols: 3, items: [
        elFile('02-corner-sweep-v01', 'Lower Right'), elFile('02-corner-sweep-v02', 'Upper Right'), elFile('02-corner-sweep-v03', 'Lower Left'),
        elFile('02-corner-sweep-v04', 'Rising Ribbon'), elFile('02-corner-sweep-v05', 'Shallow Lower Right'), elFile('02-corner-sweep-v06', 'Steep Lower Right')] },
      { title: 'Circle Motif', label: 'Circle Motif', kind: 'elements', size: 'main', items: [elFile('03-circle-motif-main', 'Main')] },
      { title: 'Circle Motif Variations', label: 'Circle Variants', kind: 'elements', cols: 3, items: [1, 2, 3, 4, 5, 6].map(n => elFile(`03-circle-motif-v0${n}`, `Variation 0${n}`)) },
      { title: 'Icons', label: 'Icons', kind: 'empty' }
    ]
  },
  // Downloads & Support > Official Logos: the same real file, as a download resource.
  'downloads/official-logos': {
    desc: 'The official marks that represent T Bank, ready to download.',
    panels: [
      { title: 'Primary Logo', label: 'Primary Logo', kind: 'cards', items: [LOGO_CARDS.primary(), LOGO_CARDS.symbol()] },
      { title: 'Logo Variations', label: 'Logo Variations', kind: 'cards', items: [LOGO_CARDS.inverse(), LOGO_CARDS.negative(), LOGO_CARDS.positive()] }
    ]
  }
};

/**
 * Resolve what to display for a section.
 * Matching on the section *name* for colour/type keeps the behaviour the old
 * placeholder panel had (it matched /colo/ and /typo/ the same way).
 * @returns {{desc:string, panels:Panel[]}}
 */
function contentFor(book, sec) {
  const hit = SECTION_CONTENT[`${book.id}/${sec.id}`];
  if (hit) return { desc: hit.desc || FALLBACK_DESC, panels: hit.panels };
  if (/colo/i.test(sec.n)) {
    return {
      desc: FALLBACK_DESC,
      panels: [{
        kind: 'swatches',
        items: COLOUR_SWATCHES.map(c => ({ name: c[0], hex: c[1], ink: c[2], rgb: rgbOf(c[1]) }))
      }]
    };
  }
  if (/typo/i.test(sec.n)) {
    return { desc: FALLBACK_DESC, panels: [{ kind: 'specimens', items: TYPE_SPECIMENS }] };
  }
  return { desc: FALLBACK_DESC, panels: [{ kind: 'empty' }] };
}
