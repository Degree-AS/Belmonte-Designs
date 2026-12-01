// Finds Bona Fide producers' wines at Vinmonopolet and writes engine-ready product objects (Norwegian text).
// node vm-products.mjs <producers.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
const [prodFile, outFile] = process.argv.slice(2);
const producers = JSON.parse(readFileSync(prodFile, 'utf8'));
const UA = { 'User-Agent': 'Mozilla/5.0' };
const get = async (u) => { try { return await (await fetch(u, { headers: UA })).json(); } catch { return null; } };
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Producers to look up (slug in /bbg/producers → search text), two wines each at most
const PICK = [
  ['ridge-vineyards', 'ridge lytton springs', /^ridge/i], ['ridge-vineyards', 'ridge monte bello', /^ridge/i], ['weingut-robert-weil', 'robert weil'], ['the-sadie-family', 'sadie family'],
  ['schramsberg-vineyards', 'schramsberg'], ['kistler-vineyards', 'kistler'], ['au-bon-climat', 'au bon climat'],
  ['turley-wine-cellars', 'turley'], ['radford-dale', 'radford dale'], 
  ['weingut-maximin-grunhaus', 'maximin grunhaus'],
];
const out = [];
for (const [slug, q, must] of PICK) {
  if (!producers.find((p) => p.path.endsWith('/' + slug))) { console.log('no producer', slug); continue; }
  const s = await get(`https://www.vinmonopolet.no/vmpws/v2/vmp/products/search?q=${encodeURIComponent(q)}&searchType=product&pageSize=12&fields=FULL`);
  const hits = (s?.products || []).filter((p) => /vin/i.test(p.main_category?.name || '') && p.buyable !== false && (!must || must.test(p.name)) && !out.some((o) => o.vm === p.code)).slice(0, 2);
  for (const h of hits) {
    const d = await get(`https://www.vinmonopolet.no/vmpws/v3/vmp/products/${h.code}?fields=FULL`);
    if (!d || d.errors) continue;
    const ch = Object.fromEntries((d.content?.characteristics || []).map((c) => [c.name, +c.value]));
    const traits = Object.fromEntries((d.content?.traits || []).map((t) => [t.name, t.formattedValue || t.readableValue]));
    out.push({
      slug: slugify(d.name), name: d.name, producer: slug, type: d.main_category?.name || 'Vin',
      alc: (traits['Alkohol'] || (h.alcohol?.value + ' %')).replace(' prosent', ' %'),
      volume: (d.volume?.value / 100).toFixed(2).replace('.', ',').replace(/0$/, '') + ' L', price: d.price?.value,
      vm: d.code, vmPhoto: d.code,
      grapes: (d.content?.ingredients || []).map((i) => i.formattedValue).join(', '),
      pairing: [], sugar: traits['Sukker'] || '',
      taste: { body: ch['Fylde'] || 0, freshness: ch['Friskhet'] || 0, tannins: ch['Garvestoffer'] || 0, sweetness: ch['Sødme'] || 0, oak: 0, herb: 0, fruitness: 0 },
      char: d.taste || d.smell || '', desc: [d.color, d.smell].filter(Boolean).join(' '),
    });
    console.log(slug, '→', d.code, d.name, d.price?.value);
  }
}
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log('products', out.length);
