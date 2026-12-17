/* Core Studio (prototype): applies the content edited in studio.html to the prototype site, and records tender
   applications for the Studio inbox. Everything is kept in this browser's localStorage; without saved edits the
   prototype shows brand.js unchanged. In the app, Studio would write to Crystallize instead (see core/DESIGN.md). */
(() => {
  const B = window.BRAND;
  const KEY = "core-studio-v1", APPS = "core-studio-applications";
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const s = read(KEY);

  if (s) {
    // Drafts stay in Studio; only published items reach the site
    const published = (list) => (list || []).filter((x) => x.status !== "draft");
    if (s.articles && published(s.articles).length) B.articles = published(s.articles);
    if (s.tenders && B.tenders) B.tenders.items = published(s.tenders).length ? published(s.tenders) : B.tenders.items;
    if (s.notify && B.tenders) B.tenders.notify = s.notify;
    if (s.tendersIntro && B.tenders) B.tenders.intro = s.tendersIntro;
    // Core Bar (proposed): recipes, events, the request notification address and the page intro
    if (B.trade) {
      if (s.recipes) B.trade.recipes = published(s.recipes);
      if (s.events) B.trade.events = published(s.events);
      if (s.barNotify) B.trade.notify = s.barNotify;
      if (s.barIntro) B.trade.intro = s.barIntro;
    }
    for (const k of ["team", "contactGroups", "nav", "menu", "footerLinks", "home", "contact"]) if (s[k]) B[k] = s[k];
    if (s.producers) B.producers.forEach((p) => Object.assign(p, s.producers[p.slug] || {}));
    if (s.wines) B.wines.forEach((w) => Object.assign(w, s.wines[w.slug] || {}));
    // Producers and products added in Studio (until the ERP integration is ready; products by Vinmonopolet number)
    if (s.newProducers) B.producers.push(...published(s.newProducers));
    if (s.newProducts) B.wines.push(...published(s.newProducts).filter((w) => B.producers.some((p) => p.slug === w.producer)).map((w) => ({ shape: "spirit", glass: "amber", ...w })));
  }

  // Tender applications from the site go to the Studio inbox (in the app: emailed to Core and listed in Studio)
  B.onTenderSubmit = ({ tender, data, files }) => {
    const list = read(APPS) || [];
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    list.unshift({ id: Date.now().toString(36), at: new Date().toISOString(), tender: tender.slug, ref: tender.ref, title: tender.title, ...clean, files, status: "new" });
    write(APPS, list);
  };

  // Link to Studio in the prototype navigator
  B.protoLinks = [["Core Studio", "studio.html"]];
})();
