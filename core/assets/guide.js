/* Core prototype guides: step-by-step guided tours of the Tenders and Core Bar flows, for client reviews and for
   testing on your own. Prototype only, like the page navigator: not part of the design, not built in the app.
   Loaded by core/index.html (before the engine, so it can add "Guides" to the navigator) and core/studio.html. The
   running tour is kept in localStorage, so a tour continues from the website to Core Studio and back.
   Open the list with "Guides" (navigator / Studio header) or ?guides; start one directly with ?tour=<id>. */
(() => {
  "use strict";
  const B = window.BRAND || {};
  const TR = B.trade || { recipes: [], events: [], sampleMembers: [] };
  const STUDIO = /studio\.html$/i.test(location.pathname);
  const PAGE = STUDIO ? "studio" : "site";
  const KEY = "core-guide";
  const MEM = "core-bar-members", SIGN = "core-bar-signups", SESSION = "core-bar-session", APPS = "core-studio-applications", STUDIO_KEY = "core-studio-v1";
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };
  const drop = (k) => { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } };
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const $ = (s, el = document) => el.querySelector(s);
  const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const find = (sel) => [].concat(sel || []).map((s) => [...document.querySelectorAll(s)].find(visible)).find(Boolean) || null;
  const hash = () => location.hash || "";
  const on = (page, re) => PAGE === page && (!re || re.test(hash()));
  const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const today = () => new Date().toISOString().slice(0, 10);

  // ---------- Prototype data (the same localStorage keys as core-bar.js, cms-overrides.js and Studio) ----------
  const members = () => read(MEM) || TR.sampleMembers || [];
  const active = (m) => m && m.status === "approved" && m.activated;
  const loggedIn = () => { const id = read(SESSION); return members().find((m) => m.id === id && active(m)) || null; };
  const activeMember = () => members().find(active) || null;
  const newestPending = () => members().filter((m) => m.status === "pending").sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] || null;
  const apps = () => read(APPS) || [];
  const studioData = () => read(STUDIO_KEY) || {};
  const tenders = () => (studioData().tenders || B.tenders?.items || []).filter((x) => x.status !== "draft");
  const firstOpenTender = () => tenders().filter((x) => x.deadline >= today()).sort((a, b) => a.deadline.localeCompare(b.deadline))[0] || tenders()[0];
  const events = () => (studioData().events || TR.events || []).filter((x) => x.status !== "draft");
  const firstSignupEvent = () => events().filter((e) => e.signup && e.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0] || events()[0];
  const recipes = () => (studioData().recipes || TR.recipes || []).filter((x) => x.status !== "draft");
  // Re-render the current page (the site and Studio both render on hashchange)
  const rerender = () => window.dispatchEvent(new HashChangeEvent("hashchange"));
  const logout = () => { if (read(SESSION)) { drop(SESSION); if (PAGE === "site") rerender(); } };
  const ensureLogin = () => { if (loggedIn()) return; const m = activeMember(); if (m) { write(SESSION, m.id); if (PAGE === "site") rerender(); } };
  // Capture the id in the hash (e.g. #members/<id>) into the tour context
  const grab = (re, key) => (c) => { const m = hash().match(re); if (m && m[1] !== "new") { c[key] = decodeURIComponent(m[1]); return true; } return false; };

  // ---------- Filling forms ("Fill in example") ----------
  function setVal(el, v) {
    if (!el) return;
    if (el.matches("[data-rich]")) el.innerHTML = v;
    else if (el.type === "checkbox" || el.type === "radio") el.checked = !!v;
    else el.value = v;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  const fill = (root, data) => { if (!root) return; Object.entries(data).forEach(([k, v]) => setVal(root.querySelector(`[name="${k}"]:not([type=radio]), [data-k="${k}"]`), v)); };
  const focusEl = (sel) => { const el = find(sel); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.focus({ preventScroll: true }); } };

  function fillTender() {
    const f = $("form[data-tender-form]");
    if (!f) return;
    if (!$("[name=supplier]:checked", f)) setVal($('[name=supplier][value="new"]', f), true);
    fill(f, { producer: "Cantina Esempio", contact: "Giulia Rossi", email: "giulia@cantina-esempio.example", phone: "+39 0173 000 000", wine: "Langhe Nascetta 2025", country: "Italy", region: "Langhe DOC", vintage: "2025", sugar: "2.1", price: "6.40", quantity: "6000", notes: "100% Nascetta. Organic (EU). Screw cap, 75 cl. The technical sheet follows by email.", consent: true });
    focusEl("form[data-tender-form] .tender-submit");
  }
  function fillNewTender() {
    fill($('[data-editor="tender"]'), { title: "Riesling Kabinett, Mosel", ref: "EXAMPLE-2027-01", category: "White wine", country: "Germany", region: "Mosel", vintage: "2025", maxSugar: "45", deadline: inDays(21), deadlineLabel: "Core deadline", requirements: "<p>Riesling Kabinett from the Mosel, vintage 2025, in a fruity style with 40–50 g/l sugar.</p><ul><li>Screw cap, 75 cl</li><li>About 8,000 bottles a year</li></ul>", sample: true });
    focusEl('[data-save="publish"]');
  }
  function fillApply() {
    const f = $("form[data-bar-apply]");
    if (!f) return;
    if (!$("[name=orgnr]", f).value) setVal($("[name=orgnr]", f), "953149117");
    const role = $("[name=role]", f);
    fill(f, { name: "Kari Nordmann", email: "kari.nordmann@hotel.example", company: $("[name=company]", f).value || "Scandic Hotels AS", consent: true });
    if (role && !role.value) setVal(role, role.options[1]?.value || "");
    focusEl("form[data-bar-apply] .tender-submit");
  }
  function fillEvent() {
    fill($('[data-editor="event"]'), { title: "Rum and tiki: a course for bar staff", kind: "Course", city: "Oslo", date: inDays(45), time: "14:00–17:00", place: "Core Beverages, Oslo", host: "Core Beverages and Takamaka Rum", summary: "Three hours on rum styles and tiki classics, with a tasting of the Takamaka range.", body: "<p>A hands-on course for bartenders: rum styles, balance and batching for service.</p><ul><li>Tasting of six rums</li><li>Four tiki classics behind the bar</li></ul>", signup: true, capacity: "14", signupBy: inDays(38) });
    focusEl('[data-save="publish"]');
  }
  function fillRecipe() {
    fill($('[data-editor="recipe"]'), { title: "Seychelles Daiquiri", category: "Classic", glass: "coupe", method: "Shake", garnish: "Lime wheel", intro: "A clean, bright daiquiri with Takamaka's white rum.", ingredients: "50 ml | Takamaka Rum Blanc\n25 ml | Fresh lime juice\n15 ml | Sugar syrup (1:1)", steps: "Shake hard with ice.\nDouble strain into a chilled coupe.", tip: "Taste the lime first: adjust the syrup by 5 ml if the limes are very sour.", color: "#E6E2C8" });
    focusEl('[data-save="publish"]');
  }

  function vmExample() {
    const i = $('[data-editor="newproduct"] [data-k=vm]');
    if (!i) return;
    setVal(i, "21226001");
    $("[data-vm-fetch]")?.click();
  }
  function fillProduct() {
    const ed = $('[data-editor="newproduct"]');
    if (!ed) return;
    if (!$("[data-k=name]", ed).value) vmExample();
    const prod = $("[data-k=producer]", ed);
    if (prod && !prod.value) setVal(prod, "takamaka");
    fill(ed, { char: "A small-batch rum from Takamaka's distillery on Mahé in the Seychelles.", desc: "Pti Lakaz is a limited batch from Takamaka's Trois Frères distillery on Mahé, bottled at 48.1 %.", pairing: "Neat, Rum cocktails" });
    focusEl('[data-save="publish"]');
  }
  function fillProducer() {
    fill($('[data-editor="newproducer"]'), { name: "Bodega Ejemplo (example)", country: "Spain", region: "Jerez", style: "Sherry", founded: "1990", intro: "An example producer for trying Core Studio: a family-owned bodega in Jerez that makes sherry." });
    focusEl('[data-save="publish"]');
  }

  // ---------- The tours ----------
  // Step: { page: "site"|"studio", at: /hash/ (where it happens), go: hash or (ctx) => hash (where to go if not there),
  //         el: selector(s) to highlight, title, text (html or (ctx) => html), fill: [label, fn], done: (ctx) => bool
  //         (moves on by itself when it becomes true), enter: fn (runs when the step starts), next: label }
  const NO_MAIL = "<b>The prototype sends no real emails.</b>";
  const TOURS = [
    {
      id: "tender-apply", group: "Tenders", who: "As a producer, on the website", title: "Apply for a tender",
      desc: "Find an open tender, send an offer and see what Core receives.",
      steps: [
        { page: "site", go: "#home", el: [".hdr-links a[href='#tenders']", ".menu-btn"], title: "Tenders in the main menu",
          text: "Producers find Core's open tenders under <b>Tenders</b> in the main menu. Click <b>Tenders</b>.", done: () => on("site", /^#tenders/) },
        { page: "site", at: /^#tenders/, go: "#tenders", el: "[data-tlist] .tender-tile:not(.closed)", title: "The open tenders",
          text: "Only open tenders are listed, nearest deadline first: expired ones leave the list by themselves. Producers can search and filter by category.<br>Click a tender.", done: () => on("site", /^#t\./) },
        { page: "site", at: /^#t\./, go: () => "#t." + firstOpenTender().slug, el: ".tender-info", title: "Everything from Vinmonopolet",
          text: "The requirements, required documents and rules, copied from Vinmonopolet's tender into Core Studio. The deadline is Core's own." },
        { page: "site", at: /^#t\./, go: () => "#t." + firstOpenTender().slug, el: ".tf-radio", title: "New or current producer?",
          text: "Both new producers and producers Core already works with can apply. New producers are marked in the email and in Studio.<br>Choose an answer.",
          done: () => !!$(".tf-radio input:checked") },
        { page: "site", at: /^#t\./, go: () => "#t." + firstOpenTender().slug, el: "form[data-tender-form]", title: "Fill in the offer",
          text: "Wine, origin, sugar, ex-cellar price, number of bottles and a technical sheet. Fill in the form or click <b>Fill in example</b>, then click <b>Send application</b>.",
          fill: ["Fill in example", fillTender], done: () => !!find(".tender-apply.sent .tender-done") },
        { page: "site", at: /^#t\./, el: ".tender-done .proto-note", title: "What Core receives",
          text: `In the real site, the application is emailed to Core (the address is set in Studio) with the technical sheet attached, and the producer gets a copy. ${NO_MAIL} This box shows the email instead.<br>The application is also listed in Core Studio.` },
      ],
      then: ["tender-inbox"],
    },
    {
      id: "tender-inbox", group: "Tenders", who: "As Core, in Core Studio", title: "Handle the applications",
      desc: "Find new applications, filter them, open one and set its status.",
      start: () => { if (!apps().length) { const x = firstOpenTender(); write(APPS, [{ id: "guide-example", at: new Date().toISOString(), tender: x.slug, ref: x.ref, title: x.title, supplier: "new", producer: "Cantina Esempio (example)", contact: "Giulia Rossi", email: "giulia@cantina-esempio.example", wine: "Langhe Nascetta 2025", country: "Italy", region: "Langhe DOC", vintage: "2025", sugar: "2.1", price: "6.40", quantity: "6000", notes: "Example application from the guide.", files: [], status: "new" }]); } },
      steps: [
        { page: "studio", go: "#overview", el: "[data-nav=applications]", title: "New applications",
          text: "Studio counts new applications in the menu. Each one is also emailed to Core. Click <b>Applications</b>.", done: () => on("studio", /^#applications/) },
        { page: "studio", at: /^#applications(\?|$)/, go: "#applications", el: ".tools", title: "Filter the list",
          text: "Show one tender at a time, or only new or current producers. <b>Export CSV</b> (top right) downloads the list for Excel." },
        { page: "studio", at: /^#applications(\?|$)/, go: "#applications", el: ".list .row", title: "Open an application",
          text: "Click the newest application.", done: () => on("studio", /^#applications\/./) },
        { page: "studio", at: /^#applications\/./, go: () => "#applications/" + (apps()[0]?.id || ""), el: ".app-detail", title: "Everything in one place",
          text: "All the details from the form. <b>Works with Core</b> shows whether it is a new producer. <b>Reply by email</b> (top right) opens your email program with the subject filled in." },
        { page: "studio", at: /^#applications\/./, go: () => "#applications/" + (apps()[0]?.id || ""), el: ".side-panel .panel", title: "Keep track",
          text: "Opening an application marks it as read. Mark it <b>Shortlisted</b>, <b>Declined</b> or <b>Handled</b> so everyone sees where it stands. Try one.",
          done: () => { const c = $("[data-app-status]:checked"); return !!c && c.value !== "read"; } },
      ],
      then: ["tender-new"],
    },
    {
      id: "tender-new", group: "Tenders", who: "As Core, in Core Studio", title: "Publish a new tender",
      desc: "Copy a tender from Vinmonopolet into Studio and see it on the website.",
      steps: [
        { page: "studio", at: /^#tenders(\?|$)/, go: "#tenders", el: '.page-head a[href="#tenders/new"]', title: "Tenders in Studio",
          text: "All tenders with their number of applications. Under <b>Settings</b> you choose the email address applications go to. Click <b>New tender</b>.", done: () => on("studio", /^#tenders\/new/) },
        { page: "studio", at: /^#tenders\/new/, go: "#tenders/new", el: '[data-editor="tender"] .form', title: "Copy from Vinmonopolet",
          text: "Title, Vinmonopolet's reference, origin, vintage, maximum sugar, Core's deadline and the requirements. Fill in the form or click <b>Fill in example</b>.", fill: ["Fill in example", fillNewTender] },
        { page: "studio", at: /^#tenders\/./, go: "#tenders/new", el: '[data-save="publish"]', title: "Publish",
          text: "<b>Publish</b> puts it on the Tenders page at once; <b>Save draft</b> keeps it in Studio. Click <b>Publish</b>.", done: grab(/^#tenders\/([^?]+)/, "tender") },
        { page: "site", at: /^#t\./, go: (c) => (c.tender ? "#t." + c.tender : "#tenders"), el: ".tender-head", title: "Live on the website",
          text: "This is the page producers see, with the application form. After the deadline it leaves the Tenders page by itself. In the real site, Studio saves to Crystallize." },
      ],
      then: ["bar-access"],
    },
    {
      id: "bar-access", group: "Core Bar", who: "As bar staff, then as Core in Studio", title: "From access request to member",
      desc: "Apply for access with a real organisation number, approve it in Studio and log in as the new member.",
      steps: [
        { page: "site", at: /^#bar$/, go: "#bar", enter: logout, el: ".bar-gate", title: "The public Core Bar page",
          text: "Everyone sees an introduction and two choices. Recipes and courses are only for approved members, because Norwegian law does not allow alcohol advertising to consumers." },
        { page: "site", at: /^#bar$/, go: "#bar", el: '.bar-gate a[href="#bar-apply"]', title: "Apply for access",
          text: "Click <b>Apply for access</b>.", done: () => on("site", /^#bar-apply/) },
        { page: "site", at: /^#bar-apply/, go: "#bar-apply", el: "form[data-bar-apply] .tf:has([name=orgnr])", title: "Checked against Brønnøysund",
          text: "The organisation number is looked up in the Brønnøysund Register Centre as soon as it is typed: the company name fills in, and Core sees the industry code. Type a number, or click <b>Use Scandic Hotels</b> (953 149 117).",
          fill: ["Use Scandic Hotels", () => setVal($("form[data-bar-apply] [name=orgnr]"), "953149117")], done: () => !!find(".tf-brreg.ok, .tf-brreg.bad") },
        { page: "site", at: /^#bar-apply/, go: "#bar-apply", el: "form[data-bar-apply]", title: "Name, work email and role",
          text: "Fill in the rest or click <b>Fill in example</b>, then click <b>Send request</b>. You can use your own email address: nothing is sent.",
          fill: ["Fill in example", fillApply], done: () => !!find("form[data-bar-apply] ~ .tender-done") },
        { page: "site", at: /^#bar-apply/, el: ".tender-done .proto-note", title: "The email Core gets", next: "Open Core Studio",
          text: `${NO_MAIL} This box shows the notification Core gets for each new request, at the address set in Studio (now ${esc(TR.notify || "Core's address")}), with the Brønnøysund result. The applicant gets a receipt.` },
        { page: "studio", at: /^#members(\?|$)/, go: "#members", el: ".list .row", title: "Waiting for approval",
          text: "The request waits in Core Studio under <b>Core Bar › Members</b>. Flags show what to check: a private email address, or a company that is not a bar, restaurant or hotel.<br>Click the request at the top.",
          done: grab(/^#members\/([^?]+)/, "member") },
        { page: "studio", at: /^#members\/./, go: (c) => "#members/" + (c.member || newestPending()?.id || ""), el: ".editor .panel:has(> .flags)", title: "Check the business",
          text: "The company in Brønnøysund and its industry code (55 and 56 are hotels and restaurants), with a link to the register. <b>History</b> logs everything that happens to the account." },
        { page: "studio", at: /^#members\/./, go: (c) => "#members/" + (c.member || newestPending()?.id || ""), el: ['[data-member="approve"]', '[data-member="resend"]'], title: "Approve",
          text: "Click <b>Approve</b>. (<b>Decline</b> sends a polite no.)", done: () => !!find(".mailnote a") },
        { page: "studio", at: /^#members\/./, el: ".mailnote", title: "The activation email",
          text: `The member gets this email. ${NO_MAIL} Click <b>Open the activation link</b> to continue as the member.<br><span class="gd-small">Not there any more? Click <b>Send the activation email again</b>.</span>`,
          done: () => PAGE === "site" && !!loggedIn() },
        { page: "site", at: /^#bar/, go: "#bar", el: ".bar-head", title: "Welcome to Core Bar",
          text: "The account is active and the member is logged in, for 30 days on this device. Now they see the recipes and the courses and events." },
      ],
      then: ["bar-member", "bar-close"],
    },
    {
      id: "bar-member", group: "Core Bar", who: "As a member, on the website", title: "Recipes and course sign-up",
      desc: "Browse the recipes, sign up for a course and see the sign-up list in Studio.",
      steps: [
        { page: "site", at: /^#bar$/, go: "#bar", enter: ensureLogin, el: ".member-bar", title: "Logged in as a member",
          text: () => { const m = loggedIn(); return `You are logged in as <b>${esc(m?.name || "a member")}</b>${m?.sample ? " (a sample member)" : ""}. The bar at the top shows who is logged in, with <b>Log out</b>.`; } },
        { page: "site", at: /^#bar$/, go: "#bar", el: ".bar-sec:has([data-rlist]) .module-head", title: "Cocktail recipes",
          text: "Recipes with the spirits in Core's range, written in Core Studio. Filter by category, then click a recipe.", done: () => on("site", /^#bar-recipe\./) },
        { page: "site", at: /^#bar-recipe\./, go: () => "#bar-recipe." + (recipes()[0]?.slug || ""), el: ".ing", title: "Linked to the products",
          text: "Ingredients from Core's range link to their product pages, and the products are shown under the recipe. The glass is a drawing until Core has photos." },
        { page: "site", at: /^#bar$/, go: "#bar", el: ".ev-list", title: "Courses and events",
          text: "The next courses and events, with the places left. Click one that is open for sign-up.", done: grab(/^#bar-event\.(.+)/, "event") },
        { page: "site", at: /^#bar-event\./, go: (c) => "#bar-event." + (c.event || firstSignupEvent()?.slug || ""), enter: (c) => { const m = hash().match(/^#bar-event\.(.+)/); if (m) c.event = m[1]; }, el: ".bar-signup", title: "Sign up",
          text: "The member's details come from the account. Add allergies or a comment if you like, and click <b>Sign me up</b>. Members can cancel their place on the same page.",
          done: () => /signed up/i.test(find(".bar-signup .tender-done h2")?.textContent || find(".bar-signup > h2")?.textContent || "") },
        { page: "site", at: /^#bar-event\./, el: ".bar-signup", title: "Confirmation by email", next: "See it in Core Studio",
          text: `The member gets a confirmation with a calendar invitation. ${NO_MAIL} Core gets no email for each sign-up: the list is in Core Studio.` },
        { page: "studio", at: /^#events\/./, go: (c) => "#events/" + (c.event || firstSignupEvent()?.slug || ""), el: '.editor .panel:has(> h2)', title: "Who is coming",
          text: "Everyone who signed up, with their comments. Remove a person, email everyone (BCC) or export the list for the host." },
      ],
      then: ["bar-event", "bar-close"],
    },
    {
      id: "bar-login", group: "Core Bar", who: "As a member, on the website", title: "Log in with an email link",
      desc: "How members log in without a password, and why unknown addresses get no email.",
      steps: [
        { page: "site", at: /^#bar$/, go: "#bar", enter: logout, el: '.bar-gate a[href="#bar-login"]', title: "Log in",
          text: "Members log in with a link sent to their work email. There is no password to remember. Click <b>Log in</b>.", done: () => on("site", /^#bar-login/) },
        { page: "site", at: /^#bar-login/, go: "#bar-login", el: "form[data-bar-login]", title: "Type the work email",
          text: () => `Use an address that has access, e.g. the sample member <b>${esc(activeMember()?.email || "")}</b> (click <b>Use the sample member</b>), or an address you approved yourself. Then click <b>Send login link</b>.`,
          fill: ["Use the sample member", () => { setVal($("form[data-bar-login] [name=email]"), activeMember()?.email || ""); focusEl("form[data-bar-login] .tender-submit"); }],
          done: () => !!find("form[data-bar-login] ~ .tender-done") },
        { page: "site", at: /^#bar-login/, el: ".tender-done .proto-note", title: "The login email",
          text: `${NO_MAIL} The login link is shown here instead. In the real site it works once, for 15 minutes. Click <b>Open the login link</b>.<br><span class="gd-small">An address without access gets the same message on screen, but no email, so the form does not reveal who is a member.</span>`,
          done: () => on("site", /^#bar/) && !!loggedIn() && !!find(".member-bar") },
        { page: "site", at: /^#bar/, go: "#bar", el: ".member-bar", title: "Logged in",
          text: "The member stays logged in on this device for 30 days, and is logged out at once if Core closes the account." },
      ],
      then: ["bar-member", "bar-close"],
    },
    {
      id: "bar-close", group: "Core Bar", who: "As Core, in Core Studio", title: "Close an account",
      desc: "Close the account of someone who no longer works in the trade.",
      steps: [
        { page: "studio", at: /^#members\?tab=active/, go: "#members?tab=active", el: ".tabs", title: "Members by status",
          text: "The tabs sort members by status: waiting, active, approved but not activated, declined and closed." },
        { page: "studio", at: /^#members\?tab=active/, go: "#members?tab=active", el: ".list .row", title: "Open a member",
          text: "Click a member.", done: grab(/^#members\/([^?]+)/, "member") },
        { page: "studio", at: /^#members\/./, go: (c) => "#members/" + (c.member || activeMember()?.id || ""), el: ".side-panel .panel", title: "Close the account",
          text: "Choose the reason, e.g. <b>No longer works in the trade</b>, and click <b>Close account</b>.", done: () => !!find(".page-head .pill.closed") },
        { page: "studio", at: /^#members\/./, el: ".side-panel", title: "Logged out at once",
          text: "The member is logged out straight away and cannot log in again. The reason is kept in the history. <b>Reopen account</b> gives access again; <b>Delete for good</b> removes the person and their sign-ups (privacy)." },
      ],
      then: ["bar-event", "bar-recipe"],
    },
    {
      id: "bar-event", group: "Core Bar", who: "As Core, in Core Studio", title: "Add a course or event",
      desc: "Create a course with a number of places and see it on Core Bar.",
      steps: [
        { page: "studio", at: /^#events(\?|$)/, go: "#events", el: '.page-head a[href="#events/new"]', title: "Courses and events",
          text: "Upcoming and past courses and events, with their sign-ups. Click <b>New course or event</b>.", done: () => on("studio", /^#events\/new/) },
        { page: "studio", at: /^#events\/new/, go: "#events/new", el: '[data-editor="event"] .form', title: "The details",
          text: "Title, type, date, place and a description. Choose whether members can sign up, how many places there are and the last day to sign up. Fill in the form or click <b>Fill in example</b>.", fill: ["Fill in example", fillEvent] },
        { page: "studio", at: /^#events\/./, go: "#events/new", el: '[data-save="publish"]', title: "Publish",
          text: "Click <b>Publish</b>. Only members see it on the website.", done: grab(/^#events\/([^?]+)/, "event") },
        { page: "site", at: /^#bar-event\./, go: (c) => "#bar-event." + (c.event || ""), enter: ensureLogin, el: ".tender-head", title: "Live for members",
          text: () => `Members see it on the Core Bar page and can sign up.${loggedIn()?.sample ? " (You are logged in as the sample member " + esc(loggedIn().name) + " to see it.)" : ""}` },
      ],
      then: ["bar-recipe"],
    },
    {
      id: "bar-recipe", group: "Core Bar", who: "As Core, in Core Studio", title: "Add a recipe",
      desc: "Write a recipe; products from the range are linked automatically.",
      steps: [
        { page: "studio", at: /^#recipes(\?|$)/, go: "#recipes", el: '.page-head a[href="#recipes/new"]', title: "Recipes",
          text: "All recipes, with the products they use. Click <b>New recipe</b>.", done: () => on("studio", /^#recipes\/new/) },
        { page: "studio", at: /^#recipes\/new/, go: "#recipes/new", el: '[data-editor="recipe"] .form', title: "Write the recipe",
          text: "One ingredient per line, as <b>amount | ingredient</b>. Products from Core's range are linked to their product page by name. Add a photo, or the site draws a glass in the drink's colour. Fill in the form or click <b>Fill in example</b>.", fill: ["Fill in example", fillRecipe] },
        { page: "studio", at: /^#recipes\/./, go: "#recipes/new", el: '[data-save="publish"]', title: "Publish",
          text: "Click <b>Publish</b>.", done: grab(/^#recipes\/([^?]+)/, "recipe") },
        { page: "site", at: /^#bar-recipe\./, go: (c) => "#bar-recipe." + (c.recipe || ""), enter: ensureLogin, el: ".ing", title: "Live for members",
          text: "The recipe is on Core Bar for members. <b>Takamaka Rum Blanc</b> became a link to its product page, and the product is shown under the recipe." },
      ],
      then: ["catalogue-product"],
    },
    {
      id: "catalogue-product", group: "Catalogue", who: "As Core, in Core Studio", title: "Add a product by Vinmonopolet number",
      desc: "Type the Vinmonopolet number: name, type, alcohol, volume, price and photo fill in by themselves.",
      steps: [
        { page: "studio", at: /^#products(\?|$)/, go: "#products", el: '.page-head a[href="#products/new"]', title: "Products in Studio",
          text: "All products on the site. Until the ERP integration is ready, new products are added here. Click <b>New product</b>.", done: () => on("studio", /^#products\/new/) },
        { page: "studio", at: /^#products\/new/, go: "#products/new", el: ".vm-look", title: "The Vinmonopolet number",
          text: "Type the number and click <b>Fetch from Vinmonopolet</b>, or click <b>Use an example number</b> (Takamaka Pti Lakaz Batch #4, 21226001). The name, type, alcohol, volume, price and photo fill in by themselves.",
          fill: ["Use an example number", vmExample], done: () => !!find(".vm-out b") },
        { page: "studio", at: /^#products\/new/, go: "#products/new", el: '[data-editor="newproduct"] .form', title: "Check and describe",
          text: "Check the fields and the producer (Studio guesses it from the name), and write the two descriptions, short and factual. Or click <b>Fill in example</b>. Taste values can be added later.", fill: ["Fill in example", fillProduct] },
        { page: "studio", at: /^#products\/./, go: "#products/new", el: '[data-save="publish"]', title: "Publish",
          text: "Click <b>Publish</b>.", done: grab(/^#products\/([^?]+)/, "product") },
        { page: "site", at: /^#p\./, go: (c) => (c.product ? "#p." + c.product : "#products"), el: ".pd", title: "Live on the website",
          text: "The product page, with Vinmonopolet's photo, price and number. The product is also listed under <b>Our selection</b> and on the producer's page." },
      ],
      then: ["catalogue-producer"],
    },
    {
      id: "catalogue-producer", group: "Catalogue", who: "As Core, in Core Studio", title: "Add a producer",
      desc: "Create a new producer, publish it to Core and add its products.",
      steps: [
        { page: "studio", at: /^#producers(\?|$)/, go: "#producers", el: '.page-head a[href="#producers/new"]', title: "Producers in Studio",
          text: "The producers on the site. Producers are shared by all Belmonte sites: a new one is created in the shared catalogue and published to Core. Click <b>New producer</b>.", done: () => on("studio", /^#producers\/new/) },
        { page: "studio", at: /^#producers\/new/, go: "#producers/new", el: '[data-editor="newproducer"] .form', title: "About the producer",
          text: "Name, country, region, what they make and a short, factual introduction, plus a hero image if you have one. Fill in the form or click <b>Fill in example</b>.", fill: ["Fill in example", fillProducer] },
        { page: "studio", at: /^#producers\/./, go: "#producers/new", el: '[data-save="publish"]', title: "Publish",
          text: "Click <b>Publish</b>.", done: grab(/^#producers\/([^?]+)/, "producer") },
        { page: "studio", at: /^#producers\/./, el: 'a[href^="#products/new?producer="]', title: "Add its products",
          text: "From the producer you can add its products straight away, by Vinmonopolet number. The producer is then chosen for you." },
        { page: "site", at: /^#pr\./, go: (c) => (c.producer ? "#pr." + c.producer : "#producers"), el: ".producer-head", title: "Live on the website",
          text: "The producer's page on corebeverages.no. Its products are listed here when you add them." },
      ],
    },
  ];
  const TOUR = Object.fromEntries(TOURS.map((t) => [t.id, t]));

  // ---------- State ----------
  // { id, i, ctx, base } — base: whether the step's done() was already true when it started (then it waits for Next)
  let st = read(KEY);
  if (st && !TOUR[st.id]) st = null;
  const save = () => (st ? write(KEY, st) : drop(KEY));
  const tour = () => st && TOUR[st.id];
  const step = () => tour()?.steps[st.i];
  const val = (x, ...a) => (typeof x === "function" ? x(...a) : x);
  const here = (s) => !s.page || (PAGE === s.page && (!s.at || s.at.test(hash())));
  const isDone = (s) => { try { return !!(s.done && s.done(st.ctx)); } catch (e) { return false; } };

  function goto(s) {
    const h = val(s.go, st.ctx) || "";
    if (s.page === PAGE) { if (h && location.hash !== h) location.hash = h; return; }
    location.href = (s.page === "studio" ? "studio.html" : "index.html") + h;
  }
  function activate(i) {
    st.i = i;
    const s = step();
    scrolled = "";
    if (s.enter) s.enter(st.ctx);
    if (!here(s) && s.go !== undefined) goto(s);
    st.base = isDone(s);
    save();
    draw();
  }
  function startTour(id) {
    const t = TOUR[id];
    if (!t) return;
    closeMenu();
    st = { id, i: 0, ctx: {}, base: false };
    if (t.start) t.start();
    activate(0);
  }
  function endTour() { st = null; save(); draw(); }

  // ---------- UI ----------
  const CSS = `
  .gd-spot { position: fixed; z-index: 9990; pointer-events: none; border-radius: 6px; box-shadow: 0 0 0 3px var(--core-amber, #C98A3A), 0 0 0 9999px rgba(11, 15, 15, .38); transition: top .2s, left .2s, width .2s, height .2s; }
  .gd-card, .gd-menu { font: 400 14px/1.5 var(--core-font-sans, system-ui, sans-serif); color: var(--core-ink, #0B0F0F); -webkit-font-smoothing: antialiased; }
  .gd-card { position: fixed; z-index: 9995; bottom: ${STUDIO ? 20 : 76}px; width: min(380px, calc(100vw - 24px)); background: #fff; border: 1px solid var(--core-ink, #0B0F0F); box-shadow: 0 18px 50px rgba(0, 0, 0, .25); padding: 16px 18px 14px; display: grid; gap: 8px; }
  .gd-card.left { left: ${STUDIO ? 268 : 20}px; } .gd-card.right { right: 20px; }
  .gd-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .gd-tag { font: 600 11px/1.2 var(--core-font-sans, sans-serif); letter-spacing: .08em; text-transform: uppercase; color: #8A5A1C; }
  .gd-x { border: 0; background: none; font-size: 22px; line-height: 1; cursor: pointer; padding: 0 2px; color: inherit; }
  .gd-bar { height: 3px; background: rgba(11, 15, 15, .1); } .gd-bar span { display: block; height: 100%; background: var(--core-amber, #C98A3A); transition: width .3s; }
  .gd-card h3 { margin: 4px 0 0; font: 600 19px/1.2 var(--core-font-display, sans-serif); font-stretch: var(--core-display-stretch, 100%); letter-spacing: -.01em; }
  .gd-text { margin: 0; } .gd-text b { font-weight: 600; } .gd-small { display: inline-block; margin-top: 6px; font-size: 12.5px; color: #555; }
  .gd-off { margin: 0; padding: 8px 10px; background: #FFF4E0; font-size: 13px; }
  .gd-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .gd-row.nav { justify-content: space-between; margin-top: 4px; }
  .gd-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border: 1px solid var(--core-ink, #0B0F0F); background: transparent; color: inherit; font: 600 13px/1.2 var(--core-font-sans, sans-serif); cursor: pointer; text-decoration: none; }
  .gd-btn.primary { background: var(--core-ink, #0B0F0F); color: #fff; } .gd-btn.fill { border-color: var(--core-amber, #C98A3A); background: #FFF4E0; }
  .gd-btn.ghost { border-color: transparent; padding-inline: 6px; text-decoration: underline; } .gd-btn[disabled] { opacity: .35; cursor: default; }
  .gd-wait { font-size: 12.5px; color: #8A5A1C; font-weight: 600; }
  .gd-then { display: grid; gap: 6px; padding-top: 8px; border-top: 1px solid rgba(11, 15, 15, .12); } .gd-then span { font-size: 12.5px; color: #555; }
  .gd-shade { position: fixed; inset: 0; z-index: 9996; background: rgba(11, 15, 15, .45); display: flex; align-items: center; justify-content: center; padding: 16px; }
  .gd-menu { width: min(760px, 100%); max-height: calc(100vh - 32px); overflow: auto; background: var(--core-mist, #E0E1D8); border: 1px solid var(--core-ink, #0B0F0F); padding: 24px; display: grid; gap: 18px; box-shadow: 0 24px 70px rgba(0, 0, 0, .3); }
  .gd-menu h2 { margin: 0; font: 600 26px/1.1 var(--core-font-display, sans-serif); font-stretch: var(--core-display-stretch, 100%); }
  .gd-menu .gd-lead { margin: 6px 0 0; color: #333; }
  .gd-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .gd-group h3 { margin: 0 0 8px; font: 600 12px/1.2 var(--core-font-sans, sans-serif); letter-spacing: .08em; text-transform: uppercase; }
  .gd-item { display: grid; gap: 2px; width: 100%; text-align: left; padding: 12px 14px; margin-bottom: 8px; background: #fff; border: 1px solid rgba(11, 15, 15, .16); cursor: pointer; font: inherit; color: inherit; }
  .gd-item:hover, .gd-item:focus-visible { border-color: var(--core-ink, #0B0F0F); outline: none; }
  .gd-item b { font-size: 15px; } .gd-item .who { font-size: 12px; color: #8A5A1C; font-weight: 600; } .gd-item .d { font-size: 13px; color: #444; }
  .gd-note { margin: 0; padding: 12px 14px; border: 1px dashed rgba(11, 15, 15, .4); font-size: 13px; }
  .gd-menu .gd-row.nav { margin: 0; }
  .proto a.gd-launch { color: var(--core-amber, #C98A3A); font-weight: 700; }
  @media (max-width: 720px) {
    .gd-card, .gd-card.left, .gd-card.right { left: 12px; right: 12px; width: auto; bottom: ${STUDIO ? 12 : 70}px; max-height: 46vh; overflow: auto; }
    .gd-cols { grid-template-columns: 1fr; } .gd-menu { padding: 18px; }
  }`;
  let root, spot, scrolled = "", lastKey = "";

  function mount() {
    if (root) return;
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    root = document.createElement("div");
    root.className = "gd-root";
    spot = document.createElement("div");
    spot.className = "gd-spot";
    spot.hidden = true;
    document.body.append(spot, root);
  }

  function draw() {
    mount();
    const s = step();
    let card = $(".gd-card", root);
    if (!s) { card?.remove(); spot.hidden = true; lastKey = ""; return; }
    const t = tour(), last = st.i === t.steps.length - 1, off = !here(s), waiting = !!s.done && !st.base;
    const key = [st.id, st.i, off, waiting].join("|");
    if (key === lastKey && card) return;
    lastKey = key;
    if (!card) { card = document.createElement("div"); card.className = "gd-card right"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Guide"); root.appendChild(card); }
    card.innerHTML = `
      <div class="gd-top"><span class="gd-tag">Guide · ${esc(t.title)}</span><button class="gd-x" type="button" data-gd="close" aria-label="Close the guide">×</button></div>
      <div class="gd-bar"><span style="width:${Math.round(((st.i + 1) / t.steps.length) * 100)}%"></span></div>
      <h3>${esc(s.title)}</h3>
      <p class="gd-text">${val(s.text, st.ctx)}</p>
      ${off && s.go !== undefined ? `<p class="gd-off">This step is on another page. <button class="gd-btn ghost" type="button" data-gd="goto">Take me there</button></p>` : ""}
      ${s.fill && !off ? `<div class="gd-row"><button class="gd-btn fill" type="button" data-gd="fill">${esc(s.fill[0])}</button></div>` : ""}
      ${last ? `<div class="gd-then"><span>${t.then ? "Next guide" : "That was the last guide"}</span><div class="gd-row">${(t.then || []).map((id) => `<button class="gd-btn" type="button" data-gd-start="${id}">${esc(TOUR[id].title)}</button>`).join("")}<button class="gd-btn ghost" type="button" data-gd="menu">All guides</button></div></div>` : ""}
      <div class="gd-row nav">
        <span class="gd-row"><button class="gd-btn ghost" type="button" data-gd="back" ${st.i ? "" : "disabled"}>Back</button><span class="gd-wait">${st.i + 1} of ${t.steps.length}</span></span>
        <span class="gd-row">${waiting && !off ? `<span class="gd-wait">Do this to continue</span><button class="gd-btn ghost" type="button" data-gd="next">Skip</button>` : `<button class="gd-btn primary" type="button" data-gd="next">${esc(last ? "Finish" : s.next || "Next")}</button>`}</span>
      </div>`;
    place();
  }

  // Highlight the step's element and keep the card out of its way
  function place() {
    const s = step(), card = $(".gd-card", root);
    if (!s || !card) { if (spot) spot.hidden = true; return; }
    const el = here(s) ? find(val(s.el, st.ctx)) : null;
    if (!el) { spot.hidden = true; return; }
    const k = st.id + st.i + hash();
    let r = el.getBoundingClientRect();
    if (scrolled !== k) {
      scrolled = k;
      if (r.top < 70 || r.bottom > innerHeight - 40) { el.scrollIntoView({ behavior: "smooth", block: r.height > innerHeight * 0.7 ? "start" : "center" }); }
    }
    r = el.getBoundingClientRect();
    const pad = 6;
    Object.assign(spot.style, { top: r.top - pad + "px", left: r.left - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
    spot.hidden = false;
    const side = r.left + r.width / 2 > innerWidth / 2 ? "left" : "right";
    card.classList.toggle("left", side === "left");
    card.classList.toggle("right", side === "right");
  }

  function tick() {
    const s = step();
    if (!s) return;
    const d = isDone(s);
    if (st.base && !d) { st.base = false; save(); draw(); }
    else if (d && !st.base) {
      if (st.i < tour().steps.length - 1) activate(st.i + 1);
      else { st.base = true; save(); draw(); }
      return;
    }
    draw();
    place();
  }

  // ---------- The list of guides ----------
  function openMenu() {
    mount();
    closeMenu();
    const groups = [...new Set(TOURS.map((t) => t.group))];
    const shade = document.createElement("div");
    shade.className = "gd-shade";
    shade.innerHTML = `<div class="gd-menu" role="dialog" aria-modal="true" aria-label="Guides">
      <div class="gd-top"><div><h2>Guides</h2><p class="gd-lead">Step-by-step tours of the new features. Each guide shows what to click and moves on when you have done it.</p></div><button class="gd-x" type="button" data-gd="menu-close" aria-label="Close">×</button></div>
      <p class="gd-note"><b>About the prototype:</b> no real emails are sent. They are shown on screen in dashed “Prototype” boxes, with the link the person would get. Everything is saved in this browser only, so use the same browser for the website and Core Studio.</p>
      <div class="gd-cols">${groups.map((g) => `<div class="gd-group"><h3>${esc(g)}</h3>${TOURS.filter((t) => t.group === g).map((t) => `<button class="gd-item" type="button" data-gd-start="${t.id}"><span class="who">${esc(t.who)}</span><b>${esc(t.title)}</b><span class="d">${esc(t.desc)} · ${t.steps.length} steps</span></button>`).join("")}</div>`).join("")}</div>
      <div class="gd-row nav"><button class="gd-btn ghost" type="button" data-gd="reset">Reset prototype data</button><button class="gd-btn primary" type="button" data-gd="menu-close">Close</button></div>
    </div>`;
    root.appendChild(shade);
    $(".gd-item", shade)?.focus();
  }
  function closeMenu() { $(".gd-shade", root || document)?.remove(); }

  // ---------- Events ----------
  document.addEventListener("click", (e) => {
    const open = e.target.closest('a[href="#guides"], [data-guide-open]');
    if (open) { e.preventDefault(); e.stopPropagation(); openMenu(); return; }
    // During a tour, keep links between the website and Studio in this tab (the tour continues there)
    const a = e.target.closest("a[target=_blank]");
    if (a && st && /^(index|studio)\.html/.test(a.getAttribute("href") || "")) { e.preventDefault(); e.stopPropagation(); location.href = a.getAttribute("href"); return; }
    const b = e.target.closest("[data-gd], [data-gd-start]");
    if (!b || !root?.contains(b)) { if (e.target.classList?.contains("gd-shade")) closeMenu(); return; }
    if (b.dataset.gdStart) return startTour(b.dataset.gdStart);
    const s = step();
    switch (b.dataset.gd) {
      case "close": return endTour();
      case "next": return st.i < tour().steps.length - 1 ? activate(st.i + 1) : endTour();
      case "back": return activate(Math.max(0, st.i - 1));
      case "goto": return s && goto(s);
      case "fill": return s?.fill && s.fill[1]();
      case "menu-close": return closeMenu();
      case "menu": endTour(); return openMenu();
      case "reset":
        if (!confirm("Remove all changes, applications and Core Bar members made in this browser, and go back to the prototype content?")) return;
        [STUDIO_KEY, APPS, MEM, SIGN, SESSION, KEY].forEach(drop);
        location.href = (STUDIO ? "studio.html#overview" : "index.html#home");
        setTimeout(() => location.reload(), 50);
    }
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $(".gd-shade", root || document)) closeMenu(); });
  addEventListener("scroll", () => place(), { passive: true });
  addEventListener("resize", () => place());
  addEventListener("hashchange", () => setTimeout(tick, 60));

  // "Guides" in the site's page navigator (Studio has its own button in the header)
  if (!STUDIO) B.protoLinks = [...(B.protoLinks || []), ["Guides", "#guides"]];
  // The navigator scrolls sideways on narrow screens, so put Guides first (after the title) where it is always visible
  const frontGuides = () => {
    const nav = document.querySelector("nav.proto"), a = nav && nav.querySelector('a[href="#guides"]'), title = nav && nav.querySelector(".t");
    if (!a || !title || title.nextElementSibling === a) return;
    a.classList.add("gd-launch");
    title.after(a);
  };
  if (!STUDIO) new MutationObserver(frontGuides).observe(document.documentElement, { childList: true, subtree: true });

  function boot() {
    mount();
    const q = new URLSearchParams(location.search);
    const id = q.get("tour"), menu = q.has("guides");
    if (q.has("tour") || menu) { q.delete("tour"); q.delete("guides"); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); }
    if (id && TOUR[id]) startTour(id);
    else if (menu) openMenu();
    draw();
    setInterval(tick, 300);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
