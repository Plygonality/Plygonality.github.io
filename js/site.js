(function () {
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  /* Filter for the Work and Blog pages. The choice is kept in the address (blog.html#tools),
     so a filtered list can be linked to and survives going back. */
  var filter = document.querySelector(".filter");
  if (filter) {
    var list = document.querySelector("[data-filtered]");
    var cards = Array.prototype.slice.call(list.querySelectorAll("[data-tags]"));
    var tags = Array.prototype.map.call(filter.querySelectorAll("button"), function (b) { return b.getAttribute("data-tag"); });
    var apply = function (tag) {
      var shown = cards.filter(function (card) {
        var on = !tag || (" " + card.getAttribute("data-tags") + " ").indexOf(" " + tag + " ") > -1;
        card.hidden = !on;
        card.classList.remove("wide", "first", "big");
        return on;
      });
      if (shown.length) shown[0].classList.add("first");
      // five or two cards: the first two are the large ones on wide screens
      if (shown.length === 5 || shown.length === 2) shown.slice(0, 2).forEach(function (card) { card.classList.add("big"); });
      // an odd count gets one full-width card, so no slot stays empty
      if (shown.length % 2) shown[0].classList.add("wide");
      filter.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-tag") === tag));
      });
    };
    var fromAddress = function () {
      var tag = location.hash.slice(1);
      if (!tag || tags.indexOf(tag) > -1) apply(tag);
    };
    filter.addEventListener("click", function (event) {
      var b = event.target.closest("button");
      if (!b) return;
      var tag = b.getAttribute("data-tag");
      apply(tag);
      history.replaceState(null, "", tag ? "#" + tag : location.pathname + location.search);
    });
    window.addEventListener("hashchange", fromAddress);
    list.classList.add("filtered");
    filter.hidden = false;
    apply("");
    fromAddress();
  }

  /* Section headings gain weight as they scroll into view. One-line headings only,
     so nothing below them can move. */
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var start = function () {
      var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.remove("light");
          seen.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -18% 0px" });
      document.querySelectorAll("main section h2:not(.visually-hidden):not(.post-card h2)").forEach(function (h) {
        var one = h.offsetHeight < 1.6 * parseFloat(getComputedStyle(h).lineHeight);
        if (!one || h.getBoundingClientRect().top < innerHeight) return;
        h.classList.add("weigh", "light");
        seen.observe(h);
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  }

  var pieces = Array.prototype.slice.call(document.querySelectorAll(".piece"));
  var dialog = document.getElementById("lightbox") || document.getElementById("view");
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

  dialog.addEventListener("keydown", function (event) {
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
