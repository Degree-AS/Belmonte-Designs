// Dumps published Bona Fide content from Belmonte's public Crystallize catalogue API to JSON files.
import { writeFileSync } from 'node:fs';
const API = 'https://api.crystallize.com/belmonte/catalogue';
const out = process.argv[2];

const leaf = `
  ... on SingleLineContent { text }
  ... on RichTextContent { plainText html }
  ... on ImageContent { images { url altText width height } }
  ... on SelectionContent { options { key value } }
  ... on NumericContent { number unit }
  ... on BooleanContent { value }
  ... on PropertiesTableContent { sections { title properties { key value } } }
  ... on ParagraphCollectionContent { paragraphs { title { text } body { plainText html } images { url altText } } }
  ... on ItemRelationsContent { items { name path } }
  ... on GridRelationsContent { grids { name } }
  ... on LocationContent { lat long }
  ... on DatetimeContent { datetime }
  ... on VideoContent { videos { title } }
  ... on FileContent { files { url title } }`;
const comp = (inner) => `id type content { ${leaf} ${inner} }`;
const lvl3 = comp('');
const lvl2 = comp(`
  ... on ComponentChoiceContent { selectedComponent { ${lvl3} } }
  ... on ComponentMultipleChoiceContent { selectedComponents { ${lvl3} } }
  ... on ContentChunkContent { chunks { ${lvl3} } }
  ... on PieceContent { components { ${lvl3} } }`);
const lvl1 = comp(`
  ... on ComponentChoiceContent { selectedComponent { ${lvl2} } }
  ... on ComponentMultipleChoiceContent { selectedComponents { ${lvl2} } }
  ... on ContentChunkContent { chunks { ${lvl2} } }
  ... on PieceContent { components { ${lvl2} } }`);
const top = comp(`
  ... on ComponentChoiceContent { selectedComponent { ${lvl1} } }
  ... on ComponentMultipleChoiceContent { selectedComponents { ${lvl1} } }
  ... on ContentChunkContent { chunks { ${lvl1} } }
  ... on PieceContent { components { ${lvl1} } }`);
const itemFields = `name path shape { identifier } components { ${top} }
  ... on Product { variants { sku name isDefault price images { url altText } } }`;

async function q(query, variables = {}) {
  for (let tries = 0; tries < 3; tries++) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) });
    const j = await r.json();
    if (j.errors) { console.error(JSON.stringify(j.errors).slice(0, 400)); if (tries === 2) return null; continue; }
    return j.data;
  }
}
const item = async (path, language = 'no') => (await q(`query($p:String!,$l:String!){ catalogue(path:$p, language:$l){ ${itemFields} children { name path shape { identifier } } } }`, { p: path, l: language }))?.catalogue;

const save = (name, data) => { writeFileSync(`${out}/${name}.json`, JSON.stringify(data, null, 1)); console.log(name, JSON.stringify(data).length); };

const root = await item('/bona-fide');
save('domain', root);
for (const c of root.children) {
  if (c.path.endsWith('/producers')) continue; // producers come from /bbg/producers (2-dump-producers.mjs)
  const it = await item(c.path);
  const kids = [];
  for (const k of it?.children || []) kids.push(await item(k.path));
  save(c.path.split('/').pop(), { ...it, childItems: kids });
}
