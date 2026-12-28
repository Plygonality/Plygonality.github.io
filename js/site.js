/* Shared behaviour: menu, filters, article tools, image viewer. No dependencies. */
(function () {
  var $ = function (q, r) { return (r || document).querySelector(q); };
  var $$ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };

  /* Menu on small screens */
  var burger = $(".burger"), nav = $(".nav");
  if (burger) {
    var set = function (on) { nav.classList.toggle("open", on); burger.setAttribute("aria-expanded", String(on)); burger.textContent = on ? "Close" : "Menu"; };
    burger.addEventListener("click", function () { set(!nav.classList.contains("open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { set(false); burger.focus(); } });
  }

  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* One marker that glides to the chosen option (aria-pressed, aria-current), or follows the pointer over a list */
  function glide(box, chosen, items) {
    var g = document.createElement(/^[UO]L$/.test(box.tagName) ? "li" : "span"), hot = null; g.className = "glide"; g.setAttribute("aria-hidden", "true");
    function put() {
      if (g.parentNode !== box) box.appendChild(g);
      var t = hot || (chosen && $(chosen, box)); if (!t || !t.offsetWidth) { g.classList.remove("on"); return; }
      var fresh = !g.classList.contains("on"); if (fresh) g.style.transition = "none";
      g.style.transform = "translate(" + t.offsetLeft + "px," + t.offsetTop + "px)"; g.style.width = t.offsetWidth + "px"; g.style.height = t.offsetHeight + "px";
      if (fresh) { void g.offsetWidth; g.style.transition = ""; } g.classList.add("on");
    }
    if (chosen) new MutationObserver(put).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-current"] });
    if (items && matchMedia("(hover: hover)").matches) {
      box.addEventListener("pointerover", function (e) { var t = e.target.closest(items); if (t && t !== g && box.contains(t) && t !== hot) { hot = t; put(); } });
      box.addEventListener("pointerleave", function () { hot = null; put(); });
    }
    new ResizeObserver(put).observe(box); if (document.fonts) document.fonts.ready.then(put); put();
  }
  $$('.chips[role="group"]').forEach(function (b) { glide(b, 'button[aria-pressed="true"]'); });
  $$(".nb-list").forEach(function (b) { glide(b, 'button[aria-pressed="true"]'); });
  $$(".toc ol").forEach(function (b) { glide(b, "a[aria-current]"); });
  if (nav) glide(nav, "a[aria-current]");
  $$(".rows, .big-links").forEach(function (b) { if ($("li > a", b)) glide(b, null, "li"); });

  /* Lists rearrange visibly, so you can see which entries stay. Skipped for reduced motion */
  function rearrange(items, change) {
    if (calm || !document.startViewTransition) return change();
    items.forEach(function (it, i) { it.style.viewTransitionName = "item-" + i; });
    document.startViewTransition(change).finished.finally(function () { items.forEach(function (it) { it.style.viewTransitionName = ""; }); });
  }

  /* Figures draw themselves once, when they come into view */
  var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); } }); }, { threshold: .35 });
  $$(".find").forEach(function (f) { seen.observe(f); });

  /* Sliders: the filled part of the track follows the value, also when a script sets it */
  var native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  $$('input[type="range"]').forEach(function (i) {
    var fill = function () { i.style.setProperty("--v", (100 * (native.get.call(i) - i.min) / (i.max - i.min)).toFixed(2) + "%"); };
    Object.defineProperty(i, "value", { configurable: true, get: function () { return native.get.call(i); }, set: function (v) { native.set.call(i, v); fill(); } });
    i.addEventListener("input", fill); fill();
  });

  /* The render you choose becomes the cover of the next page */
  $$(".work").forEach(function (w) { w.addEventListener("click", function () { $$(".work .pic").forEach(function (p) { p.style.viewTransitionName = ""; }); $(".pic", w).style.viewTransitionName = "cover"; }); });
  addEventListener("pageshow", function (e) { if (e.persisted) $$(".work .pic").forEach(function (p) { p.style.viewTransitionName = ""; }); });

  /* Filter plus search. The chosen tag lives in the address (blog.html#tools), so a filtered list can be linked to.
     Every word you type has to start a word in the entry: "ion" finds ions, not stations. ToomreTails also counts as Toomre Tails. */
  var plainText = function (s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019]/g, "'"); };
  var wordStart = function (text, w) {
    for (var i = text.indexOf(w); i > -1; i = text.indexOf(w, i + 1)) if (!i || !/[\p{L}\p{N}]/u.test(w.charAt(0)) || !/[\p{L}\p{N}]/u.test(text.charAt(i - 1))) return true;
    return false;
  };
  $$("[data-filter]").forEach(function (box) {
    var items = $$("[data-tags]", $("#" + box.getAttribute("data-filter"))), buttons = $$("button[data-tag]", box), input = $("input", box), count = $("[data-count]", box);
    var tag = "", noun = box.getAttribute("data-noun");
    var entries = items.map(function (it) {
      var tags = it.getAttribute("data-tags").split(/\s+/), text = plainText([it.textContent.replace(/\d+ min read\./, ""), it.getAttribute("data-text") || "", tags.join(" ")].join(" "));
      return { tags: tags, text: (text + " " + text.replace(/(\p{Ll})(?=\p{Lu})/gu, "$1 ")).toLowerCase() };
    });
    function apply() {
      var q = input ? plainText(input.value).toLowerCase().split(/\s+/).filter(Boolean) : [], n = 0;
      var found = entries.map(function (e) { return q.every(function (w) { return wordStart(e.text, w); }); });
      var has = function (i, t) { return !t || entries[i].tags.indexOf(t) > -1; };
      items.forEach(function (it, i) { var ok = found[i] && has(i, tag); it.hidden = !ok; n += ok; });
      buttons.forEach(function (b) {
        var t = b.getAttribute("data-tag"), small = $("small", b);
        b.setAttribute("aria-pressed", String(t === tag));
        /* the number on a button is what it would show now, with the search included */
        if (small) small.textContent = ("0" + found.filter(function (f, i) { return f && has(i, t); }).length).slice(-2);
      });
      if (count) count.textContent = n ? n + " of " + items.length + " " + noun : "Nothing matches. Clear the search or choose All.";
    }
    function fromHash() { var h = location.hash.slice(1); if (buttons.some(function (b) { return b.getAttribute("data-tag") === h; })) { tag = h; apply(); } }
    buttons.forEach(function (b) { b.addEventListener("click", function () { tag = b.getAttribute("data-tag"); rearrange(items, apply); try { history.replaceState(null, "", tag ? "#" + tag : location.pathname + location.search); } catch (e) {} }); });
    if (input) { input.addEventListener("input", apply); addEventListener("pageshow", apply); } /* a browser can put your search back after this script ran */
    addEventListener("hashchange", fromHash); box.hidden = false; apply(); fromHash();
  });

  /* Sortable tables */
  $$("table[data-sort]").forEach(function (t) {
    $$("thead th", t).forEach(function (th, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = th.textContent; th.textContent = ""; th.appendChild(b);
      b.addEventListener("click", function () {
        var up = th.getAttribute("aria-sort") !== "ascending", body = t.tBodies[0];
        $$("thead th", t).forEach(function (x) { x.removeAttribute("aria-sort"); }); th.setAttribute("aria-sort", up ? "ascending" : "descending");
        var val = function (r) { var c = r.cells[i], v = c.getAttribute("data-v"); return v === null ? c.textContent : v === "" ? null : +v; };
        var rows = Array.prototype.slice.call(body.rows); rearrange(rows, function () { rows.sort(function (a, b) { var x = val(a), y = val(b); if (x === null || y === null) return (x === null) - (y === null); return (x > y ? 1 : x < y ? -1 : 0) * (up ? 1 : -1); }).forEach(function (r) { body.appendChild(r); }); });
      });
    });
  });

  /* Articles: reading progress and current section */
  var post = $(".post"), bar = $(".progress");
  if (!post && bar) {
    var due = false, far = function () { due = false; bar.style.setProperty("--p", Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4)); };
    addEventListener("scroll", function () { if (!due) { due = true; requestAnimationFrame(far); } }, { passive: true }); far();
  }

  /* The statement on Home lights up word by word while it is read */
  var say = $(".say");
  if (say && !calm) {
    say.innerHTML = say.textContent.split(" ").map(function (w) { return "<span>" + w + "</span>"; }).join(" ");
    var words = $$("span", say), wait = false, light = function () { wait = false; var r = say.getBoundingClientRect(), k = (innerHeight * .92 - r.top) / (innerHeight * .42 + r.height * .5) * (words.length + 4); words.forEach(function (w, i) { w.style.opacity = Math.max(.24, Math.min(1, (k - i) / 4)).toFixed(2); }); };
    addEventListener("scroll", function () { if (!wait) { wait = true; requestAnimationFrame(light); } }, { passive: true }); light();
  }
  if (post && bar) {
    var links = $$(".toc a[href^='#']"), heads = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }), busy = false;
    var read = function () {
      busy = false; var r = post.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight * .8)));
      bar.style.setProperty("--p", p.toFixed(4));
      var cur = -1; heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < innerHeight * .35) cur = i; });
      links.forEach(function (a, i) { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    addEventListener("scroll", function () { if (!busy) { busy = true; requestAnimationFrame(read); } }, { passive: true }); read();
  }

  /* Numbered spots on a screenshot */
  $$("[data-spots]").forEach(function (box) {
    var say = $("[data-say]", box), bs = $$(".spots button", box);
    bs.forEach(function (b) { b.addEventListener("click", function () { bs.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); $("h3", say).textContent = b.getAttribute("data-title"); $("p", say).textContent = b.getAttribute("data-text"); }); });
  });

  /* Measured figure with a phase readout */
  $$("[data-plot]").forEach(function (p) {
    var P = JSON.parse(p.getAttribute("data-plot")), line = $("i", p), out = p.parentNode.querySelector("[data-phase]"), idle = out.textContent;
    p.addEventListener("pointermove", function (e) {
      var b = p.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      var a = P.filter(function (q) { return x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1; })[0];
      p.classList.toggle("on", !!a); if (!a) { out.textContent = idle; return; }
      line.style.left = x * 100 + "%"; line.style.top = a.y0 * 100 + "%"; line.style.height = (a.y1 - a.y0) * 100 + "%";
      var ph = a.p0 + (x - a.x0) / (a.x1 - a.x0) * (a.p1 - a.p0);
      out.textContent = "Phase " + ph.toFixed(a.d) + ", day " + ((((ph % 1) + 1) % 1) * 28.63463).toFixed(2) + " of 28.63";
    });
    p.addEventListener("pointerleave", function () { p.classList.remove("on"); out.textContent = idle; });
  });

  /* Image viewer with deep zoom */
  var pieces = Array.prototype.slice.call(document.querySelectorAll(".piece"));
  var dialog = document.getElementById("lightbox");
  if (!pieces.length || !dialog) return;

  var image = dialog.querySelector("img");
  var caption = dialog.querySelector(".lightbox-caption");
  var closeBtn = dialog.querySelector("[data-close]");
  var prevBtn = dialog.querySelector("[data-prev]");
  var nextBtn = dialog.querySelector("[data-next]");
  var index = 0;

  var zoom = dialog.querySelector(".lightbox-bar") ? makeZoom() : null;

  function show(i) {
    index = (i + pieces.length) % pieces.length;
    var piece = pieces[index];
    var thumb = piece.querySelector("img");
    image.src = piece.getAttribute("data-full") || (thumb && thumb.getAttribute("src")) || "";
    image.alt = (thumb && thumb.alt) || "";
    if (caption) {
      caption.textContent = piece.getAttribute("data-caption") || image.alt;
    }
    if (zoom) zoom.load(piece, thumb);
  }

  function openAt(i) {
    if (dialog.showModal) dialog.showModal();
    show(i);
  }

  pieces.forEach(function (piece, i) {
    piece.addEventListener("click", function () {
      openAt(i);
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });
  if (prevBtn) prevBtn.addEventListener("click", function () { show(index - 1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { show(index + 1); });

  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dialog.close();
  });

  document.addEventListener("keydown", function (event) {
    if (!dialog.open) return;
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
    if (zoom && (event.key === "+" || event.key === "=")) zoom.by(1.6);
    if (zoom && event.key === "-") zoom.by(1 / 1.6);
    if (zoom && event.key === "0") zoom.reset();
  });

  /* Zoom and pan in the lightbox. A piece can carry sharper close-ups of parts of
     the same render (data-detail), which are laid over it once you zoom in. */
  function makeZoom() {
    var view = document.createElement("div");
    var stage = document.createElement("div");
    var spots = document.createElement("div");
    view.className = "zoom-view";
    stage.className = "zoom-stage";
    spots.className = "zoom-spots";
    image.parentNode.insertBefore(view, image);
    stage.appendChild(image);
    view.appendChild(stage);
    view.parentNode.insertBefore(spots, view.nextSibling);
    dialog.classList.add("has-zoom");
    image.draggable = false;

    var bar = dialog.querySelector(".lightbox-bar");
    var out = button("\u2212", "Zoom out", function () { by(1 / 1.6); });
    var plus = button("+", "Zoom in", function () { by(1.6); });
    var group = document.createElement("div");
    group.className = "zoom-buttons";
    group.appendChild(out);
    group.appendChild(plus);
    bar.insertBefore(group, bar.firstChild);

    var ratio = 2, native = 1600, details = [], s = 1, x = 0, y = 0, w = 0, h = 0, W = 0, H = 0, max = 4;
    var pointers = {}, moved = false, last = null, lastTap = 0;

    function button(text, label, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.setAttribute("aria-label", label);
      b.addEventListener("click", fn);
      return b;
    }

    function load(piece, thumb) {
      ratio = thumb ? thumb.getAttribute("width") / thumb.getAttribute("height") : 2;
      native = 2400;
      stage.querySelectorAll(".zoom-detail").forEach(function (d) { d.remove(); });
      spots.textContent = "";
      details = JSON.parse(piece.getAttribute("data-detail") || "[]");
      details.forEach(function (d) {
        d.el = document.createElement("img");
        d.el.className = "zoom-detail";
        d.el.alt = "";
        d.el.draggable = false;
        d.el.style.cssText = "left:" + d.x * 100 + "%;top:" + d.y * 100 + "%;width:" + d.w * 100 + "%";
        d.el.addEventListener("load", function () { d.el.classList.add("ready"); });
        stage.appendChild(d.el);
        spots.appendChild(button(d.label, "Zoom to: " + d.label, function () { goTo(d); }));
        native = Math.max(native, 2796 / d.w);
      });
      layout();
    }

    function layout() {
      W = view.clientWidth;
      H = view.clientHeight;
      w = Math.min(W, H * ratio);
      h = w / ratio;
      stage.style.width = w + "px";
      stage.style.height = h + "px";
      max = Math.max(3, native / w);
      set(1, (W - w) / 2, (H - h) / 2);
    }

    function set(ns, nx, ny, smooth) {
      s = Math.min(max, Math.max(1, ns));
      var sw = w * s, sh = h * s;
      x = sw <= W ? (W - sw) / 2 : Math.min(0, Math.max(W - sw, nx));
      y = sh <= H ? (H - sh) / 2 : Math.min(0, Math.max(H - sh, ny));
      stage.classList.toggle("smooth", !!smooth);
      stage.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")";
      view.classList.toggle("zoomed", s > 1.01);
      out.disabled = s <= 1.001;
      plus.disabled = s >= max - 0.001;
      if (s > 1.2) details.forEach(function (d) { if (!d.el.src) d.el.src = d.src; });
    }

    function at(px, py, f, smooth) {
      var ns = Math.min(max, Math.max(1, s * f));
      set(ns, px - (px - x) * ns / s, py - (py - y) * ns / s, smooth);
    }
    function by(f) { at(W / 2, H / 2, f, true); }
    function goTo(d) {
      var ns = Math.min(max, 0.96 * Math.min(W / (d.w * w), H / (d.w * w / 2.1674)));
      set(ns, W / 2 - (d.x + d.w / 2) * w * ns, H / 2 - (d.y * h + d.w * w / 2.1674 / 2) * ns, true);
    }

    function local(event) {
      var r = view.getBoundingClientRect();
      return { x: event.clientX - r.left, y: event.clientY - r.top };
    }
    function gesture() {
      var p = Object.keys(pointers).map(function (k) { return pointers[k]; });
      if (p.length > 1) {
        return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, n: 2 };
      }
      return p.length ? { x: p[0].x, y: p[0].y, d: 1, n: 1 } : null;
    }

    view.addEventListener("wheel", function (event) {
      event.preventDefault();
      var p = local(event);
      at(p.x, p.y, Math.exp(-event.deltaY * (event.deltaMode ? 0.05 : 0.002)));
    }, { passive: false });

    view.addEventListener("pointerdown", function (event) {
      if (event.button) return;
      if (!last) moved = false;
      pointers[event.pointerId] = local(event);
      try { view.setPointerCapture(event.pointerId); } catch (e) { /* pointer already gone */ }
      last = gesture();
    });
    view.addEventListener("pointermove", function (event) {
      if (!pointers[event.pointerId]) return;
      pointers[event.pointerId] = local(event);
      var g = gesture();
      if (!last || last.n !== g.n) { last = g; return; }
      if (!moved && g.n === 1 && Math.hypot(g.x - last.x, g.y - last.y) < 5) return;
      moved = true;
      var ns = Math.min(max, Math.max(1, s * g.d / last.d));
      set(ns, g.x - (last.x - x) * ns / s, g.y - (last.y - y) * ns / s);
      last = g;
    });
    function end(event) {
      if (!pointers[event.pointerId]) return;
      var p = pointers[event.pointerId];
      delete pointers[event.pointerId];
      last = gesture();
      if (last || moved || event.type !== "pointerup") return;
      var now = Date.now();
      if (now - lastTap < 320) {
        lastTap = 0;
        if (s > 1.01) set(1, 0, 0, true); else at(p.x, p.y, 3, true);
        return;
      }
      lastTap = now;
      // a tap beside the picture closes the lightbox, as before
      if (s <= 1.01 && (p.x < x || p.y < y || p.x > x + w || p.y > y + h)) dialog.close();
    }
    view.addEventListener("pointerup", end);
    view.addEventListener("pointercancel", end);
    window.addEventListener("resize", function () { if (dialog.open) layout(); });

    return { load: load, by: by, reset: function () { set(1, 0, 0, true); } };
  }
})();
