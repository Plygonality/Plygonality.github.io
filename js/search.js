/* Site search. The panel is built, and its index (js/data/search.json) fetched, the first time it is opened.
   The index is written by _src/search.py on every build. No dependencies. */
(function () {
  var opener = document.querySelector(".search-open"), ROOT = new URL("../", document.currentScript.src).href;
  if (!opener || !window.HTMLDialogElement) return;
  var TYPES = [["", "All"], ["Page", "Pages"], ["Work", "Work"], ["Post", "Posts"], ["Article", "Articles"]];
  var panel, input, list, count, live, chips, pages = null, words = {}, loading = false, type = "", active = -1, timer = 0, closing = 0;

  /* ---------- matching ---------- */

  /* Lower case without accents. Keeps the length, so a position in the result is a position in the original */
  function plain(s) {
    var o = "";
    for (var i = 0; i < s.length; i++) o += s[i] === "\u2019" ? "'" : (s[i].toLowerCase().normalize("NFD")[0] || s[i]);
    return o;
  }
  var letter = function (c) { return c !== undefined && /[\p{L}\p{N}]/u.test(c); };

  /* Every place where a term occurs: whole word 1, start of a word .8, inside a word .5. One or two letters only count at the start of a word */
  function places(text, term) {
    var out = [], n = term.text.length, i = -1;
    while ((i = text.indexOf(term.text, i + 1)) > -1) {
      var a = !letter(text[i - 1]), z = !letter(text[i + n]);
      if (term.typo ? a && z : a || n > 2) out.push({ at: i, end: i + n, fit: (a && z ? 1 : a ? .8 : .5) * (term.typo ? .5 : 1) });
    }
    return out;
  }

  /* Number of typing errors between a term and a word (swapped letters count once), or the start of a word if that is closer */
  function errors(a, b) {
    var old, prev = [], row = [], i, j;
    for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) {
      old = prev; prev = row; row = [i];
      for (j = 1; j <= b.length; j++) {
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] !== b[j - 1]));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], old[j - 2] + 1);
      }
    }
    return Math.min(row[b.length], a[0] === b[0] ? Math.min.apply(null, row) + .5 : 99);
  }
  function similar(t) {
    var best = t.length < 3 ? 0 : t.length < 8 ? 1.5 : 2.5, found = [];
    Object.keys(words).forEach(function (w) {
      if (w.length < t.length - 2 || (t.length < 4 && (w.length !== t.length || w[0] !== t[0]))) return;
      var e = errors(t, w);
      if (e > 0 && e < best) { best = e; found = []; }
      if (e === best) found.push({ text: w, typo: true });
    });
    return found;
  }
  function known(t) { return pages.some(function (p) { return places(p.all, { text: t }).length; }); }

  /* What each typed word may stand for: itself, else its parts ("tic259784884"), else the closest words on the site */
  function terms(q, loose) {
    var out = [];
    q.split(/\s+/).forEach(function (t) {
      t = t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""); if (!t) return;
      if (known(t)) { out.push([{ text: t }].concat(loose ? similar(t) : [])); return; }
      var parts = t.match(/\p{L}+|\p{N}+/gu);
      (parts.length > 1 ? parts : [t]).forEach(function (p) { out.push(known(p) ? [{ text: p }] : similar(p)); });
    });
    return out;
  }

  var WEIGHT = { title: 100, tags: 40, text: 20, body: 10 };
  function rank(p, all, phrase) {
    var score = 0;
    for (var i = 0; i < all.length; i++) {
      var best = 0;
      Object.keys(WEIGHT).forEach(function (f) {
        all[i].forEach(function (term) {
          var hits = places(p.low[f], term); if (!hits.length) return;
          var fit = Math.max.apply(null, hits.map(function (h) { return h.fit; }));
          best = Math.max(best, WEIGHT[f] * fit + (f === "body" ? Math.min(5, Math.log2(hits.length)) : 0));
        });
      });
      if (!best) return 0;
      score += best;
    }
    if (all.length > 1) score += p.low.title.indexOf(phrase) > -1 ? 60 : (p.low.text + "\n" + p.low.body).indexOf(phrase) > -1 ? 12 : 0;
    return score / all.length + (p.type === "Page" ? 0 : 2); /* on equal terms the thing itself comes before a page that lists it */
  }
  function find(q) {
    var phrase = plain(q).trim().replace(/\s+/g, " ");
    for (var loose = 0; loose < 2; loose++) {
      var all = terms(phrase, loose); if (!all.length) return null;
      var hits = pages.map(function (p) { return { page: p, score: rank(p, all, phrase) }; }).filter(function (h) { return h.score; });
      if (hits.length) break;
    }
    hits.sort(function (a, b) { return b.score - a.score; });
    return { hits: hits, terms: all, phrase: phrase };
  }

  /* ---------- excerpt ---------- */

  function spans(text, found) {
    var low = plain(text), out = [], many = found.terms.length > 1, whole = many ? places(low, { text: found.phrase }) : [];
    var seen = 0;
    found.terms.forEach(function (alts) {
      var here = []; alts.forEach(function (t) { here = here.concat(places(low, t).filter(function (h) { return t.text.length > 2 || (h.fit === 1 && !whole.length) || !many; })); });
      if (here.length) seen++; out = out.concat(here);
    });
    out = out.concat(whole).sort(function (a, b) { return a.at - b.at || b.end - a.end; });
    return { list: out, seen: seen + (whole.length ? 2 : 0), first: whole.length ? whole[0].at : out.length ? out[0].at : 0 };
  }
  /* The passage that holds most of what was typed. The page's own summary wins a draw */
  function passage(p, found) {
    var best = null;
    [p.text].concat(p.body.split("\n")).forEach(function (t, i) {
      var s = spans(t, found), v = s.seen && s.seen + (i ? t.length < 40 ? 0 : .3 : .6);
      if (v && (!best || v > best.v)) best = { v: v, text: t, first: s.first };
    });
    if (!best) { var g = "Tags: " + p.tags; return p.tags && spans(g, found).seen ? g : p.text; }
    var a = 0, z = best.text.length;
    if (z > 170) {
      a = best.first < 70 ? 0 : best.text.lastIndexOf(" ", best.first - 45) + 1;
      if (a + 160 < z) z = best.text.lastIndexOf(" ", a + 160); else a = best.text.indexOf(" ", z - 160) + 1;
    }
    return (a ? "\u2026 " : "") + best.text.slice(a, z) + (z < best.text.length ? " \u2026" : "");
  }
  function marked(cls, text, found) {
    var el = make("span", cls), at = 0;
    spans(text, found).list.forEach(function (h) {
      if (h.end <= at) return; var from = Math.max(at, h.at);
      el.append(text.slice(at, from)); el.appendChild(make("mark", "", text.slice(from, h.end))); at = h.end;
    });
    el.append(text.slice(at)); return el;
  }

  /* ---------- panel ---------- */

  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function build() {
    panel = make("dialog", "search"); panel.setAttribute("aria-labelledby", "search-title");
    panel.innerHTML = '<div class="wrap search-in"><div class="search-side"><h2 id="search-title">Search</h2>' +
      '<p class="tag search-keys"><span><kbd>\u2191</kbd><kbd>\u2193</kbd> Move</span><span><kbd>Enter</kbd> Open</span><span><kbd>Esc</kbd> Close</span></p></div>' +
      '<div class="search-main"><div class="search-bar"><input class="field" type="text" role="combobox" aria-label="Search the site" aria-expanded="false" aria-controls="search-list" aria-autocomplete="list" ' +
      'placeholder="Search the site" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" autofocus><button class="mono" type="button">Close</button></div>' +
      '<div class="chips" role="group" aria-label="Filter results by type"></div><p class="soft search-count"></p><p class="visually-hidden" role="status"></p>' +
      '<div class="search-list" id="search-list" role="listbox" aria-label="Results" tabindex="-1"></div></div></div>';
    input = panel.querySelector("input"); list = panel.querySelector(".search-list"); count = panel.querySelector(".search-count"); live = panel.querySelector("[role=status]");
    chips = TYPES.map(function (t) {
      var b = make("button", "", t[1]); b.type = "button"; b.appendChild(make("small"));
      b.addEventListener("click", function () { type = t[0]; show(); });
      panel.querySelector(".chips").appendChild(b); return b;
    });
    input.addEventListener("input", function () { if (pages) show(); else load(); });
    panel.querySelector(".mono").addEventListener("click", shut);
    panel.addEventListener("cancel", function (e) { e.preventDefault(); shut(); });
    panel.addEventListener("keydown", keys);
    list.addEventListener("pointermove", function (e) { var a = e.target.closest("a"); if (a && e.pointerType === "mouse") choose([].indexOf.call(list.children, a), true); });
    panel.addEventListener("close", function () { clearTimeout(timer); clearTimeout(closing); closing = 0; panel.classList.remove("on"); live.textContent = ""; });
    if (window.visualViewport) visualViewport.addEventListener("resize", fit);
    document.body.appendChild(panel);
  }
  /* The part of the panel behind the keyboard of a phone. The results get that much space below them, so the last one can be scrolled into view */
  function fit() { if (panel.open) list.style.setProperty("--under", Math.max(0, Math.round(panel.offsetHeight - visualViewport.height * visualViewport.scale)) + "px"); }
  function open() {
    if (!panel) build();
    panel.classList.toggle("bar", innerWidth > document.documentElement.clientWidth);
    panel.showModal(); input.focus(); input.select(); if (window.visualViewport) fit();
    if (pages) show(); else load();
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (panel.open && !closing) panel.classList.add("on"); }); });
  }
  function shut() {
    if (closing) return;
    panel.classList.remove("on"); input.blur(); /* the keyboard leaves while the panel fades */
    closing = setTimeout(function () { panel.close(); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 180);
  }

  function load() {
    if (loading) return;
    loading = true; say("Loading the index");
    fetch(ROOT + "js/data/search.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (rows) {
      rows.forEach(function (p) {
        p.low = { title: plain(p.title), tags: plain(p.tags), text: plain(p.text), body: plain(p.body) };
        p.all = p.low.title + "\n" + p.low.tags + "\n" + p.low.text + "\n" + p.low.body;
        (p.all.match(/[\p{L}\p{N}]+/gu) || []).forEach(function (w) { words[w] = 1; });
      });
      pages = rows; loading = false; show();
    }).catch(function () { loading = false; say("The search index did not load. Check your connection, then type again."); });
  }

  function say(text) { count.textContent = text; clearTimeout(timer); timer = setTimeout(function () { live.textContent = text; }, 500); }
  function show() {
    var q = input.value.trim(), found = q ? find(q) : null, hits = found ? found.hits : [];
    var of = function (t) { return (found ? hits.map(function (h) { return h.page; }) : pages).filter(function (p) { return !t || p.type === t; }).length; };
    chips.forEach(function (b, i) { b.setAttribute("aria-pressed", String(TYPES[i][0] === type)); b.lastChild.textContent = String(of(TYPES[i][0])).padStart(2, "0"); });
    var kept = hits.filter(function (h) { return !type || h.page.type === type; });
    list.textContent = ""; list.scrollTop = 0; active = -1;
    kept.forEach(function (h, i) {
      var a = make("a", "row"); a.href = ROOT + h.page.url; a.id = "search-" + i; a.tabIndex = -1; a.setAttribute("role", "option"); a.setAttribute("aria-selected", "false");
      a.append(marked("search-title", h.page.title, found), make("span", "tag", h.page.type), marked("search-text", passage(h.page, found), found));
      list.appendChild(a);
    });
    input.setAttribute("aria-expanded", String(!!kept.length)); choose(kept.length ? 0 : -1);
    count.classList.toggle("none", !!found && !kept.length);
    var name = TYPES.filter(function (t) { return t[0] === type; })[0][1], n = hits.length;
    say(!found ? "Type to search titles, text and tags." : kept.length ? kept.length + (kept.length > 1 ? " results" : " result") :
      n ? "Nothing in " + name + " matches \u201c" + q + "\u201d. Choose All to see " + n + (n > 1 ? " results." : " result.") : "Nothing matches \u201c" + q + "\u201d. Check the spelling or try fewer words.");
  }
  function choose(i, still) {
    if (list.children[active]) list.children[active].setAttribute("aria-selected", "false");
    active = i; var a = list.children[i];
    if (!a) { input.removeAttribute("aria-activedescendant"); return; }
    a.setAttribute("aria-selected", "true"); input.setAttribute("aria-activedescendant", a.id);
    if (!still) a.scrollIntoView({ block: "nearest" });
  }

  /* ---------- keys ---------- */

  function keys(e) {
    if (e.isComposing) return;
    var n = list.children.length, step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && n) { e.preventDefault(); input.focus(); choose((active + step + n) % n); }
    if (e.key === "Enter" && e.target === input && list.children[active]) {
      e.preventDefault(); list.children[active].dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }));
    }
  }
  opener.addEventListener("click", open);
  document.addEventListener("keydown", function (e) {
    var k = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k";
    if (panel && panel.open) { if (k) { e.preventDefault(); shut(); } return; }
    var typing = e.target.closest && e.target.closest("textarea, select, [contenteditable], input:not([type=range]):not([type=checkbox])");
    if (!k && (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || typing)) return;
    if (document.querySelector("dialog[open]")) return; /* an image or the sky viewer is open */
    e.preventDefault(); open();
  });
})();
