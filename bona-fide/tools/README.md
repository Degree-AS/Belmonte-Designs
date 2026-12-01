# Bona Fide content sync

`assets/brand.js` is generated from the live content, so the prototype can be refreshed when the site changes.
Node 18+ only, no packages. Run from the repository root; `tmp/` is git-ignored.

```bash
mkdir -p tmp/bona-fide
node bona-fide/tools/1-dump-bona-fide.mjs tmp/bona-fide                     # /bona-fide: home, layout, team, contact, about
node bona-fide/tools/2-dump-producers.mjs tmp/bona-fide/bf-producers.json   # /bbg/producers published to Bona Fide
node bona-fide/tools/3-vinmonopolet-products.mjs tmp/bona-fide/bf-producers.json tmp/bona-fide/bf-products.json
node bona-fide/tools/4-build-brand.mjs tmp/bona-fide bona-fide/assets/brand.js
```

1. Reads Belmonte's public Crystallize catalogue API (`https://api.crystallize.com/belmonte/catalogue`, tenant
   `belmonte`, language `no`). It only returns published content and needs no token. It is read-only.
2. Takes every producer in `/bbg/producers` whose `publish-in-domains` includes Bona Fide.
3. The live site lists no wines yet. This step looks up a few producers' wines at Vinmonopolet (public search and
   product endpoints) for the product pages. Edit `PICK` in the script to choose producers.
4. Writes `brand.js`: the data part from the dumps, then the hand-written settings (logos, colours, labels). Change
   the settings in `4-build-brand.mjs`, not in `brand.js`, or they are lost on the next sync.

Images stay on `media.crystallize.com` and `bilder.vinmonopolet.no`; nothing is downloaded.
