/* Core Bar (proposed, Sabrina 2026-12-11): a closed area "For the trade" for people who work in bars, restaurants and
   hotels. Public intro with "Apply for access" and "Log in"; cocktail recipes and courses/events only for approved
   members. Members apply with name, work email, workplace, organisation number and role; Core approves, declines or
   closes accounts in Core Studio; approved members activate their account from an email and log in with an email
   link (no password). Members can sign up for courses and events.

   Prototype: members, sign-ups and the session live in this browser's localStorage (shared with studio.html), and the
   emails the app would send are shown in dashed "Prototype" boxes. In the app: members are Crystallize customers,
   recipes and events new shapes, and login a signed email link with a session cookie (see core/DESIGN.md).
   Loaded by core/index.html after brand.js and cms-overrides.js, before the engine (engine hook: B.extensions). */
(() => {
  const B = window.BRAND, TR = B.trade;
  if (!TR) return;

  // ---------- Prototype storage (the same keys as studio.html) ----------
  const MEM = "core-bar-members", SIGN = "core-bar-signups", SESSION = "core-bar-session", RETURN = "core-bar-return";
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or unavailable */ } };
  const clone = (x) => JSON.parse(JSON.stringify(x ?? null));
  const members = () => read(MEM) || clone(TR.sampleMembers || []);
  const signups = () => read(SIGN) || clone(TR.sampleSignups || []);
  const token = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const now = () => new Date().toISOString();
  const updateMember = (id, fn) => { const l = members(); const m = l.find((x) => x.id === id); if (m) { fn(m); write(MEM, l); } return m; };

  // The signed-in member; a closed or declined account loses its session at once
  function me() {
    const id = read(SESSION);
    if (!id) return null;
    const m = members().find((x) => x.id === id);
    if (m && m.status === "approved" && m.activated) return m;
    localStorage.removeItem(SESSION);
    return null;
  }

  // ---------- Organisation number: checksum (mod 11) and lookup in the Brønnøysund Register Centre ----------
  const orgOk = (nr) => {
    if (!/^\d{9}$/.test(nr)) return false;
    const sum = [3, 2, 7, 6, 5, 4, 3, 2].reduce((s, w, i) => s + w * +nr[i], 0);
    const c = 11 - (sum % 11);
    return (c === 11 ? 0 : c) === +nr[8];
  };
  // Returns { name, nace, hospitality, active }, null if not found, undefined if the register could not be reached.
  // Hospitality = NACE 55 (accommodation) or 56 (food and beverage service). Restaurants are often sub-units.
  async function brreg(nr) {
    for (const kind of ["enheter", "underenheter"]) {
      try {
        const r = await fetch(`https://data.brreg.no/enhetsregisteret/api/${kind}/${nr}`);
        if (!r.ok) continue;
        const j = await r.json();
        const code = j.naeringskode1?.kode || "";
        return { name: j.navn, nace: [code, j.naeringskode1?.beskrivelse].filter(Boolean).join(" "), hospitality: /^5[56]\./.test(code), active: !j.konkurs && !j.underAvvikling && !j.slettedato && !j.nedleggelsesdato };
      } catch (e) { return undefined; }
    }
    return null;
  }

  const ROLES = ["Bartender", "Head bartender", "Bar manager", "Sommelier", "Waiter", "Restaurant manager", "Chef", "Food & beverage manager", "General manager / owner", "Purchaser", "Other"];
  const fmtDay = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const today = () => new Date().toISOString().slice(0, 10);
  const upcoming = () => TR.events.filter((e) => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date));

  // Cocktail glass illustration (placeholder until Core has recipe photos): glass outline and the drink's colour
  const GLASSES = {
    coupe: { glass: "M44 70h112c0 30-26 46-56 46S44 100 44 70ZM100 116v74M72 192h56", drink: "M50 78h100c-3 22-24 32-50 32S53 100 50 78Z" },
    nick: { glass: "M60 50h80c0 46-16 70-40 70S60 96 60 50ZM100 120v70M74 192h52", drink: "M64 64h72c-2 30-16 48-36 48S66 94 64 64Z" },
    rocks: { glass: "M54 96h92l-6 96H60Z", drink: "M57 128h86l-4 60H61Z", ice: "M76 122l24-6 6 24-24 6Z" },
    highball: { glass: "M68 38h64l-4 158H72Z", drink: "M69 64h62l-3 128H72Z", ice: "M80 70l20-4 4 20-20 4ZM94 104l20-4 4 20-20 4Z" },
    flute: { glass: "M84 36h32c0 62-4 94-16 98-12-4-16-36-16-98ZM100 134v58M80 194h40", drink: "M86 56h28c-1 46-5 70-14 74-9-4-13-28-14-74Z" },
  };
  const glassArt = (r) => {
    if (r.photo) return `<img class="cover" src="${r.photo}" alt="" loading="lazy">`;
    const g = GLASSES[r.glass] || GLASSES.rocks;
    return `<span class="ph light" data-note="Recipe photo"><svg viewBox="0 0 200 230" role="img" aria-label="${String(r.title).replace(/[<>&"]/g, "")}">
      <path d="${g.drink}" fill="${r.color || "#C98A3A"}" opacity=".92"/>
      ${g.ice ? `<path d="${g.ice}" fill="#FFFFFF" opacity=".55"/>` : ""}
      <path d="${g.glass}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
    </svg></span>`;
  };

  B.extensions = [...(B.extensions || []), (api) => {
    const { esc, cms, fld, I, tlink, introModule, counters, productTile, W } = api;
    const NEW = "NEW: Core Bar";
    let flash = ""; // one-off message on the next Core Bar page (activation, login, logout)
    const rstate = { cat: "" };

    const back = (text, href) => tlink(text, href, "back");
    const field = (name, label, attrs = "", wide = false, hint = "") => `<label class="tf${wide ? " wide" : ""}"><span>${esc(label)}${/required/.test(attrs) ? "" : " <em>optional</em>"}${hint ? ` <em>${esc(hint)}</em>` : ""}</span><input name="${name}" ${attrs}></label>`;
    const memberBar = (m) => `<div class="container member-bar"${cms(NEW + ": session", "NEW: features/core-bar/member-bar", "Signed-in member (Crystallize customer) from the session cookie")}>
        <span>Signed in as <b>${esc(m.name)}</b> · ${esc(m.company)}</span><button type="button" class="tlink" data-bar-logout>Log out ${I.arrow}</button></div>`;
    const flashHtml = () => { const f = flash; flash = ""; return f ? `<div class="container"><p class="bar-flash">${f}</p></div>` : ""; };

    // ---------- Public: intro and the two choices ----------
    function gate(reason = "") {
      const ev = upcoming();
      return `${flashHtml()}
      ${introModule({ ...TR.intro, layout: "tenders-intro bar-intro", source: NEW + " (trade folder) › introModule" })}
      ${reason ? `<div class="container"><p class="bar-flash">${esc(reason)}</p></div>` : ""}
      <div class="container bar-gate"${cms(NEW + ": access", "NEW: features/core-bar/gate", "Public. Apply for access → request form; Log in → email link")}>
        <a class="bar-choice" href="#bar-apply"><span class="label rule">New here?</span><h2>Apply for access</h2><p>For people who work in bars, restaurants and hotels in Norway. It takes a minute.</p><span class="tlink">Apply for access ${I.arrow}</span></a>
        <a class="bar-choice dark" href="#bar-login"><span class="label rule">Already a member?</span><h2>Log in</h2><p>We email you a login link. No password needed.</p><span class="tlink">Log in ${I.arrow}</span></a>
      </div>
      <div class="container bar-inside">
        <p class="label rule">Inside Core Bar</p>
        <div class="bi-grid">
          <div><b>${TR.recipes.length}</b><h3>Cocktail recipes</h3><p>Specs, methods and bar tips for the spirits in our range.</p></div>
          <div><b>${ev.filter((e) => e.kind === "Course").length}</b><h3>Courses</h3><p>Hands-on training for bar staff, from modern classics to low-ABV menus.</p></div>
          <div><b>${ev.filter((e) => e.kind !== "Course").length}</b><h3>Events and masterclasses</h3><p>Meet the producers and taste the range. Sign up online.</p></div>
        </div>
        <p class="bar-legal">Core Bar is for professionals in the hospitality trade. Norwegian law does not allow alcohol advertising to consumers, so recipes and product content are shown only to approved members.</p>
      </div>`;
    }

    // ---------- Members area ----------
    const recipeTile = (r, i) => {
      const main = r.ingredients.find((x) => x[2] && W[x[2]]);
      return `<a class="r-tile" href="#bar-recipe.${esc(r.slug)}"${i === 0 ? cms("recipe (NEW shape)", "NEW: features/core-bar/recipe-tile", "Fields: title, image, category, ingredients (product relations)") : ""}>
        <div class="r-art"${i === 0 ? fld("NEW FIELD: image") : ""}>${glassArt(r)}</div>
        <div class="r-body"><span class="tt-cat"${i === 0 ? fld("NEW FIELD: category") : ""}>${esc(r.category)}</span><h3${i === 0 ? fld("NEW FIELD: title") : ""}>${esc(r.title)}</h3>${main ? `<p>${esc(W[main[2]].name)}</p>` : ""}</div>
      </a>`;
    };
    const eventStatus = (e, m) => {
      if (!e.signup) return "By invitation";
      const list = signups().filter((s) => s.event === e.slug);
      if (m && list.some((s) => s.member === m.id)) return "You are signed up";
      if (e.signupBy && e.signupBy < today()) return "Sign-up closed";
      const left = (e.capacity || 0) - list.length;
      return e.capacity ? (left > 0 ? `${left} of ${e.capacity} places left` : "Full") : "Open for sign-up";
    };
    const eventRow = (e, m, i) => {
      const d = new Date(e.date + "T12:00:00");
      const st = eventStatus(e, m);
      return `<a class="ev-row" href="#bar-event.${esc(e.slug)}"${i === 0 ? cms("event (NEW shape)", "NEW: features/core-bar/event-row", "Fields: kind, title, date, time, city, summary, signup, capacity, signupBy") : ""}>
        <span class="ev-date"><b>${d.getDate()}</b><span>${d.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</span></span>
        <span class="ev-main"><span class="ev-kind">${esc(e.kind)} · ${esc(e.city)}${e.sample ? " · Sample" : ""}</span><h3>${esc(e.title)}</h3><span class="ev-sum">${esc(e.summary)}</span></span>
        <span class="ev-status ${st === "You are signed up" ? "on" : ""}">${esc(st)}</span>
      </a>`;
    };
    function members_area(m) {
      const cats = [...new Set(TR.recipes.map((r) => r.category))];
      const ev = upcoming();
      return `${memberBar(m)}${flashHtml()}
      <section class="container bar-head"${cms(NEW + " (trade folder)", "NEW: views/core-bar (signed in)")}><span class="label rule">Core Bar · For the trade</span><h1>Welcome, ${esc(m.name.split(" ")[0])}.</h1><p>Recipes with our spirits, and the next courses and events.</p></section>
      <section class="container bar-sec">
        <div class="module-head"><p class="label rule">Cocktail recipes</p>
          <div class="sort"><label for="rcat" class="sr">Category</label><select id="rcat"><option value="">All recipes</option>${cats.map((c) => `<option ${rstate.cat === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>${I.chevron}</div></div>
        <div class="recipe-grid" data-rlist></div>
      </section>
      <section class="container bar-sec">
        <div class="module-head"><p class="label rule">Courses and events</p></div>
        <div class="ev-list">${ev.map((e, i) => eventRow(e, m, i)).join("") || `<p class="empty">No courses or events planned right now.</p>`}</div>
      </section>`;
    }
    function renderRecipes() {
      const el = document.querySelector("[data-rlist]");
      if (el) el.innerHTML = TR.recipes.filter((r) => !rstate.cat || r.category === rstate.cat).map(recipeTile).join("");
    }

    // ---------- Pages ----------
    const pages = {};
    pages.bar = () => { const m = me(); return m ? members_area(m) : gate(); };

    pages["bar-apply"] = () => `
      <div class="container tender-head">${back("Core Bar", "#bar")}<p class="tt-ref">Core Bar · For the trade</p><h1>Apply for access</h1></div>
      <div class="container tender-body bar-form-page">
        <div class="tender-text">
          <div class="rich"><p>Core Bar is for people who work in bars, restaurants and hotels. We check every request against the Brønnøysund Register Centre and reply by email, usually within a few working days.</p>
          <p>When your request is approved, you get an email with a link to activate your account. After that you log in with a link we send to your work email: no password to remember.</p></div>
          <p class="muted">Already a member? <a href="#bar-login">Log in</a></p>
        </div>
        <aside class="tender-apply"${cms("NEW: Core Bar access request", "NEW: features/core-bar/apply", "Server action: validates, checks the organisation number in Brønnøysund, creates a Crystallize customer (status pending), emails Core. Spam: honeypot + rate limit")}>
          <h2>Your details</h2>
          <form class="tender-form" data-ext-form data-bar-apply>
            ${field("name", "Full name", 'required autocomplete="name"', true)}
            ${field("email", "Work email", 'type="email" required autocomplete="email"', true, "the address at your workplace")}
            ${field("orgnr", "Organisation number", 'required inputmode="numeric" maxlength="11" placeholder="9 digits" autocomplete="off"')}
            ${field("company", "Workplace", 'required autocomplete="organization"')}
            <p class="tf-brreg wide" data-brreg aria-live="polite"></p>
            <label class="tf wide"><span>Role</span><select name="role" required><option value="">Choose your role</option>${ROLES.map((r) => `<option>${esc(r)}</option>`).join("")}</select></label>
            <label class="tf hp" aria-hidden="true"><span>Website</span><input name="website" tabindex="-1" autocomplete="off"></label>
            <label class="tf-check wide"><input type="checkbox" name="consent" required> <span>I work in the hospitality trade, and I agree that Core Beverages stores these details to manage my access. I can ask to have my account deleted at any time.</span></label>
            <button type="submit" class="tender-submit">Send request ${I.arrow}</button>
          </form>
          <div class="tender-done" hidden></div>
        </aside>
      </div>`;

    pages["bar-login"] = () => `
      <div class="container tender-head">${back("Core Bar", "#bar")}<p class="tt-ref">Core Bar · For the trade</p><h1>Log in</h1></div>
      <div class="container tender-body bar-form-page">
        <div class="tender-text"><div class="rich"><p>Enter your work email and we send you a login link. The link works for 15 minutes, and you stay logged in on this device for 30 days.</p></div>
          <p class="muted">Not a member yet? <a href="#bar-apply">Apply for access</a></p></div>
        <aside class="tender-apply"${cms("NEW: Core Bar login", "NEW: features/core-bar/login", "Server action: if the customer is approved and active, emails a signed one-time link (15 min). Same answer for every address, so the form does not reveal who is a member")}>
          <h2>Get a login link</h2>
          <form class="tender-form" data-ext-form data-bar-login>
            ${field("email", "Work email", 'type="email" required autocomplete="email"', true)}
            <button type="submit" class="tender-submit">Send login link ${I.arrow}</button>
          </form>
          <div class="tender-done" hidden></div>
        </aside>
      </div>`;

    // Deep links to recipes and events show the gate first, then return after login
    const gated = (fn) => (slug) => { const m = me(); if (m) return fn(slug, m); try { sessionStorage.setItem(RETURN, location.hash); } catch (e) { /* ignore */ } return gate("Log in to see this page. It is for Core Bar members."); };

    pages["bar-recipe"] = gated((slug, m) => {
      const r = TR.recipes.find((x) => x.slug === slug) || TR.recipes[0];
      if (!r) return members_area(m);
      const products = [...new Set(r.ingredients.map((x) => x[2]).filter((s) => s && W[s]))].map((s) => W[s]);
      return `${memberBar(m)}
      <div class="container tender-head"${cms("recipe (NEW shape)", "NEW: views/core-bar/recipe-view")}>${back("All recipes", "#bar")}<p class="tt-ref"${fld("NEW FIELD: category")}>${esc(r.category)}</p><h1${fld("NEW FIELD: title")}>${esc(r.title)}</h1><p class="tt-origin"${fld("NEW FIELD: intro")}>${esc(r.intro)}</p></div>
      <div class="container recipe">
        <div class="recipe-art"${fld("NEW FIELD: image")}>${glassArt(r)}</div>
        <div class="recipe-text">
          <dl class="recipe-specs"${fld("NEW FIELDS: glass, method, garnish")}><div><dt>Glass</dt><dd>${esc({ coupe: "Coupe", nick: "Nick & Nora", rocks: "Rocks", highball: "Highball", flute: "Flute" }[r.glass] || r.glass)}</dd></div><div><dt>Method</dt><dd>${esc(r.method)}</dd></div><div><dt>Garnish</dt><dd>${esc(r.garnish || "None")}</dd></div></dl>
          <h2>Ingredients</h2>
          <ul class="ing"${fld("NEW FIELD: ingredients (amount, text, product relation)")}>${r.ingredients.map(([amt, name, p]) => `<li><span class="amt">${esc(amt)}</span><span>${p && W[p] ? `<a href="#p.${esc(p)}">${esc(name)}</a>` : esc(name)}</span></li>`).join("")}</ul>
          <h2>Method</h2>
          <ol class="steps"${fld("NEW FIELD: method (steps)")}>${r.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
          ${r.tip ? `<p class="recipe-tip"${fld("NEW FIELD: tip")}><b>Bar tip</b>${esc(r.tip)}</p>` : ""}
        </div>
      </div>
      ${products.length ? `<section class="container related"${cms("recipe › ingredients (product relations)", "features/product-tile")}><div class="module-head"><p class="label rule">In this recipe</p></div><div class="product-list">${products.map(productTile).join("")}</div></section>` : ""}`;
    });

    pages["bar-event"] = gated((slug, m) => {
      const e = TR.events.find((x) => x.slug === slug) || TR.events[0];
      if (!e) return members_area(m);
      const list = signups().filter((s) => s.event === e.slug);
      const mine = list.find((s) => s.member === m.id);
      const st = eventStatus(e, m);
      const canSign = e.signup && !mine && st !== "Full" && st !== "Sign-up closed" && e.date >= today();
      return `${memberBar(m)}
      <div class="container tender-head"${cms("event (NEW shape)", "NEW: views/core-bar/event-view")}>${back("Courses and events", "#bar")}<p class="tt-ref"${fld("NEW FIELD: kind")}>${esc(e.kind)}${e.sample ? " · Sample" : ""}</p><h1${fld("NEW FIELD: title")}>${esc(e.title)}</h1><p class="tt-origin">${esc(e.summary)}</p></div>
      <div class="container tender-body">
        <div class="tender-info">
          ${counters([["Date", fmtDay(e.date)], ["Time", e.time || "—"], ["Place", e.city], ["Places", e.signup ? (e.capacity ? `${Math.max(0, e.capacity - list.length)} of ${e.capacity} left` : "Open") : "By invitation"]], 2, "event › date, time, city, capacity (NEW)")}
          <section class="tender-text"${cms("event › body, host, place (NEW)", "NEW: views/core-bar/event-view (rich text)")}>
            <h2>About</h2><div class="rich">${e.body}</div>
            <h2>Hosted by</h2><div class="rich"><p>${esc(e.host)}</p><p class="muted">${esc(e.place)}</p></div>
          </section>
        </div>
        <aside class="tender-apply bar-signup"${cms("NEW: event sign-up", "NEW: features/core-bar/event-signup", "Server action: stores the sign-up (customer ↔ event), emails the member a confirmation with a calendar file. Listed in Studio; no email to Core")}>
          ${mine ? `<h2>You are signed up</h2><p class="muted">We sent the confirmation, the address and a calendar invitation to ${esc(m.email)}.</p>${e.date >= today() ? `<button type="button" class="tender-submit ghost" data-bar-cancel="${esc(e.slug)}">Cancel my place</button>` : ""}`
          : !e.signup ? `<h2>By invitation</h2><p class="muted">There is no online sign-up for this event. Ask your Core sales contact if you would like to join.</p>${tlink("Contact us", "#contact")}`
          : !canSign ? `<h2>${esc(st)}</h2><p class="muted">${st === "Full" ? "All places are taken. Ask your Core sales contact about the next date." : "Sign-up for this event has closed."}</p>`
          : `<h2>Sign up</h2><p class="muted">${esc(st)}${e.signupBy ? ` · sign up by ${fmtDay(e.signupBy)}` : ""}</p>
            <form class="tender-form" data-ext-form data-bar-signup="${esc(e.slug)}">
              <dl class="bar-me wide"><div><dt>Name</dt><dd>${esc(m.name)}</dd></div><div><dt>Workplace</dt><dd>${esc(m.company)}</dd></div><div><dt>Email</dt><dd>${esc(m.email)}</dd></div></dl>
              <label class="tf wide"><span>Allergies or comments <em>optional</em></span><textarea name="note" rows="3"></textarea></label>
              <button type="submit" class="tender-submit">Sign me up ${I.arrow}</button>
            </form>`}
          <div class="tender-done" hidden></div>
        </aside>
      </div>`;
    });

    // Activation link (from the approval email) and login link (from the login form)
    pages["bar-activate"] = (tok) => {
      const m = members().find((x) => x.activationToken && x.activationToken === tok);
      if (!m || m.status !== "approved") { flash = "This activation link is no longer valid. Log in, or contact Core if you need help."; return gate(); }
      updateMember(m.id, (x) => { x.activated = true; x.activationToken = null; (x.log = x.log || []).push([now(), "Activated the account"]); });
      write(SESSION, m.id);
      flash = `Welcome to Core Bar, ${esc(m.name.split(" ")[0])}. Your account is active and you are logged in.`;
      return pages.bar();
    };
    pages["bar-link"] = (tok) => {
      const m = members().find((x) => x.loginToken && x.loginToken === tok);
      if (!m || m.status !== "approved" || !m.activated) { flash = "This login link is no longer valid. Ask for a new one."; return gate(); }
      updateMember(m.id, (x) => { x.loginToken = null; x.lastLogin = now(); });
      write(SESSION, m.id);
      let ret = ""; try { ret = sessionStorage.getItem(RETURN) || ""; sessionStorage.removeItem(RETURN); } catch (e) { /* ignore */ }
      if (ret && ret !== "#bar") { setTimeout(() => { location.hash = ret; }, 0); return ""; }
      flash = "You are logged in.";
      return pages.bar();
    };

    // ---------- Events ----------
    const doneBox = (form, html) => { const done = form.nextElementSibling; form.hidden = true; form.parentElement.classList.add("sent"); done.innerHTML = html; done.hidden = false; done.scrollIntoView({ behavior: "smooth", block: "start" }); };
    const proto = (title, rows, extra = "") => `<div class="proto-note"><b>Prototype: ${title}</b>${rows.length ? `<dl>${rows.filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : ""}${extra}</div>`;

    let lookup = 0;
    document.addEventListener("input", async (e) => {
      if (e.target.name !== "orgnr" || !e.target.closest("[data-bar-apply]")) return;
      const form = e.target.form, out = form.querySelector("[data-brreg]");
      const nr = e.target.value.replace(/\s/g, "");
      form.dataset.brregResult = "";
      if (nr.length < 9) { out.textContent = ""; out.className = "tf-brreg wide"; return; }
      if (!orgOk(nr)) { out.textContent = "This is not a valid Norwegian organisation number. Check the number."; out.className = "tf-brreg wide bad"; return; }
      const n = ++lookup;
      out.textContent = "Checking the Brønnøysund Register Centre…"; out.className = "tf-brreg wide";
      const r = await brreg(nr);
      if (n !== lookup) return;
      form.dataset.brregResult = JSON.stringify(r ?? null);
      if (r === undefined) { out.textContent = "Could not reach the Brønnøysund Register Centre. Core will check the number."; return; }
      if (r === null) { out.textContent = "Not found in the Brønnøysund Register Centre. Check the number, or send the request and Core will check it."; out.className = "tf-brreg wide bad"; return; }
      const company = form.querySelector("[name=company]");
      if (!company.value.trim()) company.value = r.name;
      out.innerHTML = `${I.check} <span><b>${esc(r.name)}</b> · ${esc(r.nace || "no industry code")}${r.active ? "" : " · <b>not active</b>"}</span>`;
      out.className = `tf-brreg wide ${r.active ? "ok" : "bad"}`;
    });

    document.addEventListener("submit", (e) => {
      const f = e.target;
      if (!f.matches("[data-ext-form]")) return;
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f));

      if (f.matches("[data-bar-apply]")) {
        if (d.website) return; // honeypot: spam
        const nr = d.orgnr.replace(/\s/g, "");
        if (!orgOk(nr)) { f.querySelector("[name=orgnr]").focus(); f.querySelector("[data-brreg]").textContent = "Enter a valid 9-digit organisation number."; f.querySelector("[data-brreg]").className = "tf-brreg wide bad"; return; }
        const email = d.email.trim().toLowerCase();
        const list = members();
        const old = list.find((m) => m.email.toLowerCase() === email);
        let brr = null; try { brr = JSON.parse(f.dataset.brregResult || "null"); } catch (err) { /* ignore */ }
        if (old && old.status === "approved") return doneBox(f, `<h2>You already have access</h2><p>${esc(email)} is a Core Bar member. <a href="#bar-login">Log in</a> with a link instead.</p>`);
        if (old && old.status === "pending") return doneBox(f, `<h2>We already have your request</h2><p>We will reply to ${esc(email)} as soon as it has been checked.</p>`);
        const m = old || { id: Date.now().toString(36) };
        Object.assign(m, { at: now(), name: d.name.trim(), email, company: d.company.trim(), orgnr: nr, role: d.role, status: "pending", brreg: brr, activated: false, isNew: true });
        (m.log = m.log || []).push([now(), old ? "Applied again" : "Requested access"]);
        if (!old) list.unshift(m);
        write(MEM, list);
        doneBox(f, `<h2>Thank you, your request has been sent</h2>
          <p>We check every request and reply to ${esc(email)}, usually within a few working days. When it is approved, you get an email with a link to activate your account.</p>
          ${proto("the email to Core", [["To", TR.notify], ["Subject", `New Core Bar access request: ${m.name}, ${m.company}`], ["Name", m.name], ["Work email", m.email], ["Workplace", m.company], ["Org. number", nr], ["Brønnøysund", brr ? `${brr.name} · ${brr.nace}${brr.hospitality ? "" : " (not a hospitality code)"}` : "not found or not checked"], ["Role", m.role], ["Approve", "Core Studio › Core Bar members"]])}
          ${proto("the receipt to the applicant", [["To", m.email], ["Subject", "We have received your request for Core Bar"]])}`);
        return;
      }

      if (f.matches("[data-bar-login]")) {
        const email = d.email.trim().toLowerCase();
        const m = members().find((x) => x.email.toLowerCase() === email);
        let note;
        if (m && m.status === "approved" && m.activated) {
          const tok = token();
          updateMember(m.id, (x) => { x.loginToken = tok; });
          note = proto("the login email", [["To", email], ["Subject", "Your login link for Core Bar"], ["Valid", "15 minutes, one use"]], `<p><a class="tlink" href="#bar-link.${tok}">Open the login link ${I.arrow}</a></p>`);
        } else if (m && m.status === "approved") {
          const tok = m.activationToken || token();
          updateMember(m.id, (x) => { x.activationToken = tok; });
          note = proto("the account is approved but not activated yet, so the activation email is sent again", [["To", email], ["Subject", "Activate your Core Bar account"]], `<p><a class="tlink" href="#bar-activate.${tok}">Open the activation link ${I.arrow}</a></p>`);
        } else {
          note = proto(m && m.status === "pending" ? "no email is sent: the request is waiting for approval in Core Studio" : "no email is sent: this address has no access (unknown, declined or closed)", []);
        }
        doneBox(f, `<h2>Check your email</h2><p>If ${esc(email)} has access to Core Bar, a login link is on its way. It works for 15 minutes.</p>
          <p class="muted">Nothing arrived? Check your spam folder, or <a href="#bar-apply">apply for access</a>.</p>${note}`);
        return;
      }

      if (f.matches("[data-bar-signup]")) {
        const m = me();
        if (!m) { location.hash = "#bar-login"; return; }
        const ev = TR.events.find((x) => x.slug === f.dataset.barSignup);
        const list = signups();
        if (!list.some((s) => s.event === ev.slug && s.member === m.id)) list.push({ event: ev.slug, member: m.id, at: now(), note: (d.note || "").trim() });
        write(SIGN, list);
        doneBox(f, `<h2>You are signed up</h2><p>See you on ${fmtDay(ev.date)}. The confirmation is on its way to ${esc(m.email)}.</p>
          ${proto("the confirmation to the member", [["To", m.email], ["Subject", `You are signed up: ${ev.title}, ${fmtDay(ev.date)}`], ["Attachment", "Calendar invitation (.ics)"]], "<p>Core gets no email; the sign-up is listed in Core Studio › Events.</p>")}`);
      }
    });

    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-bar-logout],[data-bar-cancel]");
      if (!t) return;
      if (t.matches("[data-bar-logout]")) { localStorage.removeItem(SESSION); flash = "You are logged out."; location.hash === "#bar" ? api.render() : (location.hash = "#bar"); }
      if (t.matches("[data-bar-cancel]")) {
        const m = me();
        if (!m || !confirm("Cancel your place?")) return;
        write(SIGN, signups().filter((s) => !(s.event === t.dataset.barCancel && s.member === m.id)));
        api.render();
      }
    });
    document.addEventListener("change", (e) => { if (e.target.id === "rcat") { rstate.cat = e.target.value; renderRecipes(); } });

    return {
      routes: [["bar", "Core Bar", "#bar"], ...(TR.recipes[0] ? [["bar-recipe", "Recipe", "#bar-recipe." + TR.recipes[0].slug]] : []), ...(TR.events[0] ? [["bar-event", "Event", "#bar-event." + (upcoming()[0] || TR.events[0]).slug]] : [])],
      pages,
      parse: (h) => {
        const m = h.match(/^(bar-recipe|bar-event|bar-activate|bar-link)\.(.+)$/);
        if (m) return [m[1], m[2]];
        return ["bar", "bar-apply", "bar-login"].includes(h) ? [h] : null;
      },
      after: (route) => {
        if (route === "bar-activate" || route === "bar-link") history.replaceState(null, "", "#bar");
        if (route === "bar" || route === "bar-activate" || route === "bar-link") renderRecipes();
      },
    };
  }];
})();
