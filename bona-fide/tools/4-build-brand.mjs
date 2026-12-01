// Builds bona-fide/assets/brand.js from the Crystallize dumps (json/*.json) and Vinmonopolet products.
// node build-brand.mjs <json dir> <out brand.js>
import { readFileSync, writeFileSync } from 'node:fs';
const [dir, outFile] = process.argv.slice(2);
const J = (n) => JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8'));
const comp = (item, id) => item?.components?.find((c) => c.id === id)?.content;
const pieceComp = (piece, id) => piece?.content?.components?.find((c) => c.id === id)?.content;
const html = (rt) => (rt?.html || []).join('').trim();
const plain = (rt) => (rt?.plainText || []).map((s) => s.trim()).filter(Boolean);
const inner = (h) => h.replace(/^<p>/, '').replace(/<\/p>$/, '').trim();
// Pick a JPEG/PNG variant around the wanted width (Crystallize generates 100…1920 px variants)
const pick = (image, want = 1600) => {
  if (!image) return null;
  const v = (image.variants || []).filter((x) => /\.(jpe?g|png)$/i.test(x.url)).sort((a, b) => a.width - b.width);
  return (v.find((x) => x.width >= want) || v.at(-1) || image).url;
};
const slugOf = (path) => path.split('/').pop();

// ---------- Producers: every /bbg/producers item published to Bona Fide, sorted as the live list (country, name; descending)
const FACT_LABELS = { Founded: 'Grunnlagt', Country: 'Land', District: 'Distrikt', Winemaker: 'Vinmaker', 'Hectares of land': 'Hektar vinmark (ca.)', 'Numbers of different wines': 'Antall viner', 'Production per year': 'Produksjon per år', Varietals: 'Druesorter' };
const scenes = ['plum', 'dusk', 'field'];
const producers = J('bf-producers').map((p, i) => {
  const props = (comp(p, 'attributes')?.sections || []).flatMap((s) => s.properties);
  const prop = (k) => props.find((x) => x.key === k)?.value || '';
  const heroImg = comp(p, 'hero')?.images?.[0];
  const story = (comp(p, 'story')?.paragraphs || []).map((s) => ({
    title: s.title?.text || '', ...(html(s.body) ? { html: html(s.body) } : { body: plain(s.body).join(' ') }),
    ...(s.images?.[0] ? { image: { photo: pick(s.images[0]) } } : {}),
  })).filter((s) => s.title || s.body || s.html);
  const out = {
    slug: slugOf(p.path), name: comp(p, 'title')?.text || p.name,
    // The live list shows the Norwegian country from attributes; the ERP "country" field is sometimes an ISO code
    country: prop('Country') || comp(p, 'country')?.text || '', district: prop('District'), region: prop('District'),
    intro: plain(comp(p, 'intro')).join(' '), introHtml: html(comp(p, 'intro')) || undefined,
    facts: Object.keys(FACT_LABELS).map((k) => [FACT_LABELS[k], prop(k)]).filter(([, v]) => v),
    scene: scenes[i % scenes.length],
  };
  if (heroImg) out.photo = pick(heroImg);
  if (story.length) out.story = story;
  return out;
}).sort((a, b) => b.country.localeCompare(a.country, 'nb') || b.name.localeCompare(a.name, 'nb'));

// ---------- Products: real wines from Vinmonopolet (the live site lists no products yet)
const DROP = ['17490301', '20831305']; // older Lytton Springs vintage and the Monte Bello magnum
const wines = J('bf-products').filter((w) => !DROP.includes(w.vm));
const seen = new Set();
for (const w of wines) { while (seen.has(w.slug)) w.slug += '-2'; seen.add(w.slug); }

// ---------- Team (team-members › employee), live order: Thomas, Scott, Gunnar, Daniel
const people = J('bona-fide-wines').childItems.map((m) => ({
  name: m.name, role: comp(m, 'roles')?.chunks?.[0]?.find((c) => c.id === 'position')?.content?.text || '',
  email: comp(m, 'email')?.text || '', phone: comp(m, 'phone')?.text || '',
  photo: pick(comp(m, 'picture')?.images?.[0], 768),
  bio: plain(comp(m, 'bio')).flatMap((s) => s.split(/\n\s*\n/)).map((s) => s.trim()).filter(Boolean), bioHtml: html(comp(m, 'bio')),
}));
const ORDER = ['Thomas Grette', 'Scott Casban', 'Gunnar Skoglund', 'Daniel Johansson'];
people.sort((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));

// ---------- Home (domain › blocks)
const domain = J('domain');
const blocks = comp(domain, 'blocks').selectedComponents;
const block = (id) => blocks.find((b) => b.id === id);
const bg = block('banner-gallery'), im = block('intro-module'), nl = block('newsletter'), si = block('single-image-module'), pl = block('producer-list');
const home = [
  { type: 'bannerGallery', title: plain(pieceComp(bg, 'title')).join('<br>'), intro: inner(html(pieceComp(bg, 'intro'))), images: [] },
  { type: 'intro', layout: 'center', lead: plain(pieceComp(im, 'intro')).join(' '), leadHtml: inner(html(pieceComp(im, 'intro'))), body: plain(pieceComp(im, 'body')) },
  { type: 'newsletter', title: pieceComp(nl, 'form-title')?.text || '', checkboxes: ['Jeg aksepterer Bona Fide Wine’s', 'Ja, jeg ønsker å motta nyhetsbrev fra Bona Fide Wines'], done: 'Takk! Du er nå påmeldt nyhetsbrevet.' },
  { type: 'producerList', link: pieceComp(pl, 'all-producers-link')?.content?.components?.find((c) => c.id === 'name')?.content?.text || 'Produsenter', max: pieceComp(pl, 'max-quantity')?.number || 50 },
  { type: 'singleImage', image: { photo: pick(pieceComp(si, 'image')?.images?.[0]) } },
];

// ---------- About (/bona-fide/about, an article): intro, two rich texts, group image; no cover image on the live page
const about = J('about');
const ablocks = comp(about, 'blocks').selectedComponents;
const articleBlocks = ablocks.map((b) => {
  if (b.id === 'intro-module') return { type: 'intro', lead: plain(pieceComp(b, 'intro')).join(' '), leadHtml: inner(html(pieceComp(b, 'intro'))), body: plain(pieceComp(b, 'body')) };
  if (b.id === 'rich-text-module') return { type: 'richText', html: html(pieceComp(b, 'text')) };
  if (b.id === 'group-image-module') return { type: 'groupImage', reverse: !!pieceComp(b, 'reverse-order')?.value, large: { photo: pick(pieceComp(b, 'primary-image')?.images?.[0], 1024) }, small: { photo: pick(pieceComp(b, 'secondary-image')?.images?.[0], 768) } };
  return null;
}).filter(Boolean);
const articles = [{ slug: 'about', title: (comp(about, 'title')?.text || 'Bona Fide Wines').trim(), sub: comp(about, 'subtitle')?.text || '', cover: false, img: { photo: pick(comp(about, 'thumbnail')?.images?.[0], 1024) }, blocks: articleBlocks }];

// ---------- Contact (contact › introModule)
const contactItem = J('contact');
const cim = contactItem.components.find((c) => c.id === 'intro-module');
const contact = { label: (pieceComp(cim, 'label')?.text || 'Kontakt').trim(), lead: plain(pieceComp(cim, 'intro')).join(' '), body: html(pieceComp(cim, 'body')).split(/<br\s*\/?>|<\/p>/).map((s) => s.replace(/<[^>]+>/g, '').trim()).filter(Boolean), layout: 'center' };

const data = { producers, wines, articles, team: { lead: people[0], members: people.slice(1) }, home, contact };
const js = `/* Bona Fide Wines — content for the shared prototype engine (../../shared/prototype.js).
   Generated from the live content: Belmonte's Crystallize catalogue (tenant "belmonte", /bona-fide and the producers
   in /bbg/producers published to Bona Fide), language "no", on ${new Date().toISOString().slice(0, 10)}. Images are the CMS
   originals on media.crystallize.com. The live site lists no wines yet; the products are real wines from these
   producers as listed at Vinmonopolet (name, number, price, volume, alcohol, sugar, taste values, photo).
   Regenerate rather than hand-edit the data part; the settings below the data are hand-written. */
(() => {
  const DATA = ${JSON.stringify(data, null, 1)};

  window.BRAND = {
    key: "bona-fide",
    name: "Bona Fide Wines",
    shortName: "Bona Fide",
    // White header with purple artwork; the footer and menu are purple with orange (footer) or white (menu) artwork
    logo: {
      brandOnLight: "assets/wordmark-purple.svg",
      brandOnDark: "assets/wordmark-orange.svg",
      groupOnLight: "assets/belmonte-group-logo-purple.svg",
      groupOnDark: "assets/belmonte-group-logo-orange.svg",
    },
    fonts: { serif: "bona, Arial, sans-serif", sans: "global, Arial, sans-serif" },
    icons: {
      // Bona Fide ThemedLink arrow: straight, thin
      arrow: \`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h12M10 4l4 4-4 4"/></svg>\`,
      // Three-line menu icon, as the live header
      menu: \`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14"/></svg>\`,
    },
    colors: {
      labelPaper: "#FFFFFF", labelInk: "#400845", labelText: "#400845", labelMuted: "#6B4A6E",
      meter: "#400845",
      portraitBgs: ["#E9E3EA", "#F4E0D8", "#EBEBEB"], portraitInk: "#400845",
      cellar: { bg: "#400845", barrel: "#5A1F5F", line: "#F96339" },
      scenes: {
        plum: ["#F4E0D8", "#C99BB5", "#7A3F78", "#400845", "#F96339"],
        dusk: ["#400845", "#5A1F5F", "#28044A", "#1A0230", "#F96339"],
        field: ["#EBEBEB", "#D9DACD", "#A9AA98", "#400845", "#F96339"],
      },
      lightScenes: ["plum", "field"],
    },
    // layout › header: headerLinks and menuLinks; footer: no links (as in the CMS)
    nav: [["Produsenter", "#producers", "producer"]],
    menu: [["Om oss", "#a.about"], ["Teamet", "#team"], ["Nyheter", "#articles"], ["Kontakt", "#contact"]],
    footerLinks: [],
    footerSecondary: [],
    titles: { articles: "Nyheter", productsWord: "viner" },
    demo: { product: "ridge-lytton-springs-2023", producer: "ridge-vineyards" },
    storyScene: "dusk",
    teamTileBio: true,
    // Vinmonopolet's taste values for wine
    tasteMeters: [["Body", "body"], ["Freshness", "freshness"], ["Tannins", "tannins"], ["Sweetness", "sweetness"]],
    // The app's Norwegian translations of the interface labels the engine uses
    ui: {
      "part of Belmonte Beverage Group": "en del av Belmonte Beverage Group", "Back to home": "Tilbake til hjemmesiden",
      MENU: "MENY", CLOSE: "LUKK", Copyright: "Copyright",
      "Our producers": "Våre produsenter", "Search our producers": "Søk i våre produsenter", "Search producers": "Søk i produsenter",
      "All countries": "Alle land", Country: "Land", "No producers match your search.": "Ingen produsenter passer søket.",
      "All wines": "Alle viner", "{products} from {producer}": "{products} fra {producer}",
      "Our selection": "Vårt utvalg", "Search our selection": "Søk i vårt utvalg", Type: "Type", Price: "Pris", Producer: "Produsent",
      Relevance: "Relevans", "Name (Ascending)": "Navn (A–Å)", "Name (Descending)": "Navn (Å–A)", "Price (Lowest first)": "Pris (lavest først)", "Price (Highest first)": "Pris (høyest først)",
      "No viner match these filters.": "Ingen viner passer filtrene.", "Remove all": "Fjern alle",
      "price at Vinmonopolet incl. VAT": "pris på Vinmonopolet inkl. mva", "Price at Vinmonopolet incl. VAT": "Pris på Vinmonopolet inkl. mva",
      Characteristics: "Karakteristikk", "About wine": "Om vinen", Body: "Fylde", Freshness: "Friskhet", Tannins: "Garvestoffer", Sweetness: "Sødme",
      "Packaging type": "Emballasje", "Closure type": "Lukking", Sugar: "Sukker", Location: "Distrikt", Region: "Region",
      "Vinmonopol number": "Vinmonopol-nummer", Allergens: "Allergener", "Glass bottle": "Glassflaske", "Natural cork": "Naturkork",
      "Cork with muselet": "Kork med agraff", "Contains sulphites": "Inneholder sulfitter",
      "Download product sheet": "Last ned produktark", "Download product image": "Last ned produktbilde",
      "Alcohol use can have various harmful effects.": "Alkoholbruk kan ha ulike skadevirkninger.", "Click here to read more.": "Klikk her for å lese mer.",
      "About the producer": "Om produsenten", "Read more": "Les mer", "Read article": "Les artikkel", "All articles": "Alle artikler",
      "Our team": "Teamet", "View all team members": "Team", Email: "E-post", "Your email": "Din e-post", Subscribe: "Meld deg på",
    },
    ...DATA,
    producerStory: [],
  };
})();
`;
writeFileSync(outFile, js);
console.log('producers', producers.length, 'with story', producers.filter((p) => p.story).length, '| wines', wines.length, '| team', people.length, '| home blocks', home.length, '| about blocks', articleBlocks.length);
