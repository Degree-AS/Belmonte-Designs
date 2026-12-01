// All producers in /bbg/producers published to Bona Fide, with hero, intro, story, attributes (no + en intro).
import { writeFileSync } from 'node:fs';
const API = 'https://api.crystallize.com/belmonte/catalogue';
const img = `images { url altText width height variants { url width } }`;
const fields = `name path components { id content {
  ... on SingleLineContent { text }
  ... on RichTextContent { plainText html }
  ... on ImageContent { ${img} }
  ... on SelectionContent { options { key } }
  ... on PropertiesTableContent { sections { title properties { key value } } }
  ... on ParagraphCollectionContent { paragraphs { title { text } body { plainText html } ${img} } }
} }`;
const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: `{ catalogue(path:"/bbg/producers", language:"no") { children { ${fields} } } }` }) });
const j = await r.json();
if (j.errors) { console.log(JSON.stringify(j.errors).slice(0, 500)); process.exit(1); }
const all = j.data.catalogue.children;
const bf = all.filter((p) => (p.components.find((c) => c.id === 'publish-in-domains')?.content?.options || []).some((o) => o.key === 'Bona Fide'));
writeFileSync(process.argv[2], JSON.stringify(bf, null, 1));
console.log('all', all.length, 'bona fide', bf.length);
