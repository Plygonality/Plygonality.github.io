/* Turns part of an image into ASCII under the mouse or finger. No dependencies. Used on the home banner and the 404 page.
   The image is covered by small canvas tiles. Each frame writes only the cells that change, so the browser updates a small area around
   the pointer and never a full-width canvas. With the pointer at rest, nothing runs. The places it runs are listed at the end. */
(function () {
  var RADIUS = 150, RADIUS_TOUCH = 105;  /* patch size, px */
  var LINGER = 0.9;                      /* seconds the trail takes to turn back into the image */
  var RAMP = " .:;-~=+*!iltfjrxnuvczXYUJCLQOZ0mwqpdkhao#MW&8%B@", EXTRA = ".+*@-|"; /* EXTRA: dots and stars in the sky */
  var FONT = 'px "JetBrains Mono Live", ui-monospace, Menlo, monospace';

  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var OFF = 255, ramp;

  /* The ASCII / off/on choice counts for the whole site and is remembered on this device */
  var use = true, watch = []; try { use = localStorage.getItem("ascii") !== "off"; } catch (e) {}

  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true }); }
  function smooth(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* 64 steps from empty to full, ordered by how much ink each character really has in this font */
  function measured() {
    var n = 40, x = canvas(n, n); x.font = "30" + FONT; x.textAlign = "center"; x.textBaseline = "middle";
    var list = RAMP.split("").map(function (k) {
      x.clearRect(0, 0, n, n); x.fillText(k, n / 2, n / 2);
      var d = x.getImageData(0, 0, n, n).data, s = 0; for (var i = 3; i < d.length; i += 4) s += d[i];
      return { k: k, s: s };
    }).sort(function (a, b) { return a.s - b.s; });
    var top = list[list.length - 1].s, out = "";
    for (var t = 0, j = 0; t < 64; t++) {
      while (j < list.length - 1 && Math.abs(list[j + 1].s / top - t / 63) <= Math.abs(list[j].s / top - t / 63)) j++;
      out += list[j].k;
    }
    return out;
  }

  /* hero: the element the effect covers, with the image as its CSS background. o_.y: the vertical position of that background.
     o_.sky: stars are only looked for above this part of the image. o_.fade: fade out at the bottom.
     o_.all: everything is ASCII, and the pointer brings the image back */
  function ascii(hero, o_) {
  var box = document.createElement("div"); box.className = "ascii"; box.setAttribute("aria-hidden", "true");
  hero.insertBefore(box, hero.firstChild);

  var img = new Image(), src = "", ready = false;
  var S, cw, ch, cols, rows, heat, limit, state, tint, light, strip, wide, fade, tiles, tc, tr, across, area;

  /* Work out a character and colour for every cell, and hand them to the graphics card. Runs on load and on resize */
  function build() {
    var w = hero.clientWidth, h = hero.clientHeight; if (!img.naturalWidth || !w || !h) return;
    S = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(4e6 / (w * h)));
    var W = Math.round(w * S), H = Math.round(h * S);
    var size = w < 700 ? 5.6 : 8, i, x, y, k;
    cw = Math.max(3, Math.round(size * 0.62 * S)); ch = Math.max(5, Math.round(size * 1.04 * S));
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    ramp = ramp || measured();
    var N = cols * rows, chars = ramp + EXTRA, T = chars.length;
    heat = new Float32Array(N); limit = new Float32Array(N); state = new Uint8Array(N).fill(OFF); area = null; wide = T * cw;

    /* One strip with every character in it */
    var a = canvas(T * cw, ch), ink = new Float32Array(T);
    a.font = "500 " + size * S + FONT; a.textAlign = "center"; a.textBaseline = "middle"; a.fillStyle = "#fff";
    for (i = 0; i < T; i++) { a.save(); a.beginPath(); a.rect(i * cw, 0, cw, ch); a.clip(); a.fillText(chars[i], (i + 0.5) * cw, ch * 0.55); a.restore(); }
    var ad = a.getImageData(0, 0, T * cw, ch).data; strip = new Uint8Array(T * cw * ch);
    for (i = 0; i < strip.length; i++) { strip[i] = ad[i * 4 + 3]; ink[((i % (T * cw)) / cw) | 0] += strip[i] / 255 / (cw * ch); }

    /* Same crop as the image on the page. Three samples per cell each way, enough to keep the stars */
    var q = 3, sw = cols * q, sh = rows * q, sx = canvas(sw, sh);
    var f = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * f, ih = img.naturalHeight * f;
    var px = sw / (cols * cw / S), py = sh / (rows * ch / S), oy = (h - ih) * (o_.y || 0);
    sx.imageSmoothingQuality = "high";
    sx.drawImage(img, (w - iw) / 2 * px, oy * py, iw * px, ih * py);
    var d = sx.getImageData(0, 0, sw, sh).data;
    var R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N), L = new Float32Array(N), P = new Float32Array(N);
    for (y = 0; y < sh; y++) for (x = 0; x < sw; x++) {
      k = (y * sw + x) * 4; i = ((y / q) | 0) * cols + ((x / q) | 0);
      var l = 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
      R[i] += d[k]; G[i] += d[k + 1]; B[i] += d[k + 2]; L[i] += l; if (l > P[i]) P[i] = l;
    }
    for (i = 0; i < N; i++) { R[i] /= q * q; G[i] /= q * q; B[i] /= q * q; L[i] /= q * q * 255; P[i] /= 255; limit[i] = 0.06 + 0.86 * Math.random(); }

    var out = tint = new Uint8Array(N * 4);
    var put = function (x, y, g, r, gr, b, al) { if (x < 0 || y < 0 || x >= cols || y >= rows) return; var o = (y * cols + x) * 4; out[o] = 6 + (r - 6) * al; out[o + 1] = 6 + (gr - 6) * al; out[o + 2] = 6 + (b - 6) * al; out[o + 3] = g; };
    var stars = [], horizon = (oy + ih * o_.sky) * S / ch;
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
      i = y * cols + x;
      if (y < horizon && L[i] < 0.1 && P[i] - L[i] > 0.045) {
        var best = true;
        for (var b = -1; b < 2 && best; b++) for (var c = -1; c < 2; c++) { var j = (y + b) * cols + x + c; if ((c || b) && x + c >= 0 && x + c < cols && y + b >= 0 && j < N && (P[j] > P[i] || L[j] > 0.13)) { best = false; break; } }
        if (best) { stars.push([x, y, P[i] - L[i]]); continue; }
      }
      /* Lift the shadows, but keep steps in the highlights so Jupiter's bands stay visible */
      var t = Math.round(63 * Math.min(1, 0.6 * Math.pow(smooth(0.012, 0.8, L[i]), 0.44) + 0.4 * Math.pow(L[i] / 0.84, 3)));
      if (ramp[t] === " ") { if ((x + y * 2) % 4 === 0) put(x, y, 64, 109, 106, 104, 0.55); continue; }
      /* Colour of the image, lifted in the shadows: the character carries part of the brightness */
      var m = Math.max(R[i], G[i], B[i], 1), up = (70 + 185 * Math.pow(m / 255, 0.55)) / m, mean = (R[i] + G[i] + B[i]) / 3, v = function (n) { return Math.max(0, Math.min(255, (mean + (n - mean) * 1.35) * up)); };
      put(x, y, t, v(R[i]), v(G[i]), v(B[i]), 1);
    }
    stars.sort(function (a, b) { return b[2] - a[2]; });
    stars.forEach(function (s, n) {
      var a = s[0], b = s[1], rank = n / stars.length;
      if (rank < 0.07) { put(a, b, 67, 255, 255, 255, 1); put(a - 1, b, 68, 207, 216, 234, 0.8); put(a + 1, b, 68, 207, 216, 234, 0.8); put(a, b - 1, 69, 207, 216, 234, 0.6); put(a, b + 1, 69, 207, 216, 234, 0.6); }
      else put(a, b, rank < 0.3 ? 66 : rank < 0.6 ? 65 : 64, 223, 228, 238, rank < 0.6 ? 0.9 : 0.8);
    });

    /* Soft glow: the average light of small groups of cells, stretched smoothly over the banner */
    var gw = Math.ceil(cols * cw / (ch * 1.2)), gh = Math.ceil(rows / 1.2), sum = new Float32Array(gw * gh * 4), soften = new Uint8Array(gw * gh * 3);
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
      k = (y * cols + x) * 4; j = (Math.min(gh - 1, ((y + 0.5) / rows * gh) | 0) * gw + Math.min(gw - 1, ((x + 0.5) / cols * gw) | 0)) * 4;
      var e = ink[out[k + 3]]; for (i = 0; i < 3; i++) sum[j + i] += 6 + (out[k + i] - 6) * (out[k + 3] ? e : 0); sum[j + 3]++;
    }
    for (i = 0; i < gw * gh; i++) for (k = 0; k < 3; k++) soften[i * 3 + k] = 0.42 * sum[i * 4 + k] / (sum[i * 4 + 3] || 1);
    light = new Uint8Array(N * 3);
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
      var u = Math.max(0, Math.min(gw - 1.001, (x + 0.5) / cols * gw - 0.5)), n = Math.max(0, Math.min(gh - 1.001, (y + 0.5) / rows * gh - 0.5)), ux = u | 0, ny = n | 0, fu = u - ux, fn = n - ny, o = (ny * gw + ux) * 3;
      for (k = 0; k < 3; k++) light[(y * cols + x) * 3 + k] = (soften[o + k] * (1 - fu) + soften[o + 3 + k] * fu) * (1 - fn) + (soften[o + gw * 3 + k] * (1 - fu) + soften[o + gw * 3 + 3 + k] * fu) * fn;
    }
    /* Fade into the plus grid on the home page: how solid each line of pixels is */
    fade = new Uint8Array(rows * ch); for (y = 0; y < rows * ch; y++) fade[y] = o_.fade ? 255 * smooth(0.2, 5, (H - y) / S / 16) : 255;

    /* Tiles of about 128 x 96 pixels, made when the pointer first reaches them. Small on purpose: a changed tile is sent to the screen
       as a whole, and on some computers that costs about 6 ms per megabyte */
    tc = Math.ceil(128 / cw); tr = Math.ceil(96 / ch); across = Math.ceil(cols / tc); tiles = []; live = 0; touched.length = 0; box.textContent = "";
    ready = true; fill(); if (on) wake();
  }

  function tile(n) {
    var c = document.createElement("canvas"), w = c.width = tc * cw, h = c.height = tr * ch, x = n % across, y = (n / across) | 0;
    c.style.cssText = "position:absolute;display:none;left:" + x * w / S + "px;top:" + y * h / S + "px;width:" + w / S + "px;height:" + h / S + "px";
    box.appendChild(c); var g = c.getContext("2d", { willReadFrequently: true });
    return tiles[n] = { c: c, g: g, d: g.createImageData(w, h), n: 0, shown: false, x0: w, y0: h, x1: 0, y1: 0 };
  }
  var touched = [], live = 0;
  /* Write one cell: a character, or nothing (OFF) */
  function cell(x, y, i, ch_) {
    var n = ((y / tr) | 0) * across + ((x / tc) | 0), t = tiles[n] || tile(n), w = tc * cw, px = (x % tc) * cw, py = (y % tr) * ch, d = t.d.data, a, b, o, k, m;
    if (state[i] === OFF) t.n++; if (ch_ === OFF) t.n--;
    state[i] = ch_;
    if (t.x1 === 0) touched.push(t);
    if (px < t.x0) t.x0 = px; if (py < t.y0) t.y0 = py; if (px + cw > t.x1) t.x1 = px + cw; if (py + ch > t.y1) t.y1 = py + ch;
    var R = tint[i * 4] - 6, G = tint[i * 4 + 1] - 6, B = tint[i * 4 + 2] - 6, lr = 6 + light[i * 3], lg = 6 + light[i * 3 + 1], lb = 6 + light[i * 3 + 2];
    for (b = 0; b < ch; b++) {
      o = ((py + b) * w + px) * 4; k = ch_ === OFF ? 0 : b * wide + ch_ * cw; m = ch_ === OFF ? 0 : fade[y * ch + b];
      for (a = 0; a < cw; a++, o += 4) {
        if (m) { var s = strip[k + a] / 255; d[o] = lr + R * s; d[o + 1] = lg + G * s; d[o + 2] = lb + B * s; }
        d[o + 3] = m;
      }
    }
  }
  function flush() {
    touched.forEach(function (t) {
      t.g.putImageData(t.d, 0, 0, t.x0, t.y0, t.x1 - t.x0, t.y1 - t.y0);
      if (t.shown !== t.n > 0) { t.shown = t.n > 0; t.c.style.display = t.shown ? "block" : "none"; live += t.shown ? 1 : -1; }
      t.x0 = tc * cw; t.y0 = tr * ch; t.x1 = t.y1 = 0;
    }); touched.length = 0;
  }

  /* o.all: the resting state is ASCII everywhere */
  function fill() {
    if (!o_.all || !ready) return;
    for (var y = 0, i = 0; y < rows; y++) for (var x = 0; x < cols; x++, i++) { heat[i] = 0; var to = use ? tint[i * 4 + 3] : OFF; if (to !== state[i]) cell(x, y, i, to); }
    area = null; flush();
  }

  /* Pointer state, in viewport coordinates so the patch stays put while the page scrolls */
  var on = false, touch = false, cx = 0, cy = 0, last = null, moved = 0, raf = 0, before = 0, turn = 0, gap = 12, sent = 0;
  function rest_(i) { return o_.all ? tint[i * 4 + 3] : OFF; }
  function wake() { if (!raf && ready && !document.hidden) { before = 0; raf = requestAnimationFrame(frame); } }
  function move(x, y, t) { if (!use) return; cx = x; cy = y; moved = performance.now(); touch = t; if (!on) last = null; on = true; wake(); }
  function leave() { on = false; last = null; wake(); }

  function frame(now) {
    raf = 0; if (!ready) return;
    /* 60 updates a second is enough, also on a 144 or 240 Hz screen */
    if (before && now - before < gap) { raf = requestAnimationFrame(frame); return; }
    var dt = before ? Math.min(0.05, (now - before) / 1000) : 0.016; before = now;
    var i, x, y, x0, x1, y0, y1, cool = calm ? 1 : dt / LINGER;
    /* area: the cells that may be warm. Everything outside it is skipped */
    if (area) for (y = area[1]; y < area[3]; y++) for (i = y * cols + area[0], x = y * cols + area[2]; i < x; i++) if (heat[i] > 0) heat[i] = Math.max(0, heat[i] - cool);
    if (on) {
      var hb = hero.getBoundingClientRect(), r = (touch ? RADIUS_TOUCH : RADIUS) * S, mx = (cx - hb.left) * S, my = (cy - hb.top) * S;
      var p = last && !calm ? last : [mx, my], dx = mx - p[0], dy = my - p[1], len = dx * dx + dy * dy || 1;
      x0 = Math.max(0, ((Math.min(mx, p[0]) - r) / cw) | 0); x1 = Math.min(cols, Math.ceil((Math.max(mx, p[0]) + r) / cw));
      y0 = Math.max(0, ((Math.min(my, p[1]) - r) / ch) | 0); y1 = Math.min(rows, Math.ceil((Math.max(my, p[1]) + r) / ch));
      for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) {
        /* Distance to the line since the last frame, so fast moves leave no gaps */
        var ax = (x + 0.5) * cw, ay = (y + 0.5) * ch, u = Math.max(0, Math.min(1, ((ax - p[0]) * dx + (ay - p[1]) * dy) / len));
        var ex = ax - p[0] - u * dx, ey = ay - p[1] - u * dy, hv = 1 - smooth(0.5, 1, Math.sqrt(ex * ex + ey * ey) / r);
        i = y * cols + x; if (hv > heat[i]) heat[i] = hv;
      }
      last = [mx, my];
      area = area ? [Math.min(area[0], x0), Math.min(area[1], y0), Math.max(area[2], x1), Math.max(area[3], y1)] : [x0, y0, x1, y1];
    }
    var a = cols, b = -1, c = rows, d = 0, rest = calm || (on && now - moved > 400), tick = (now / 160) | 0, near = false, late = false;
    /* Everything updates every frame while the trail is short. After a big sweep, tiles that only hold a fading trail
       update every second frame (30 a second), which keeps it under about 2.2 MB per frame */
    turn++; var turns = (o_.all ? sent : live) * tc * cw * tr * ch * 4 > 2.2e6 ? 2 : 1;
    if (area) for (y = area[1]; y < area[3]; y++) for (x = area[0]; x < area[2]; x++) {
      i = y * cols + x;
      if (x === area[0] || x % tc === 0) near = on && x0 !== undefined && ((x / tc) | 0) >= ((x0 / tc) | 0) && x < x1 && ((y / tr) | 0) >= ((y0 / tr) | 0) && y < y1 || (((x / tc) | 0) + ((y / tr) | 0) + turn) % turns === 0;
      var ht = heat[i]; if (ht <= 0 && state[i] === rest_(i)) continue;
      var over = ht - limit[i], own = tint[i * 4 + 3], to = o_.all ? (over > 0 ? OFF : own) : over <= 0 ? OFF : own;
      /* Cells that are about to flip show a random character of about the same weight */
      if (!rest && to < 64 && ht < 0.95 && (o_.all ? ht > 0 && over > -0.07 : over < 0.07)) to = Math.min(63, to + 2 + (i * 7919 + tick * 104729) % 14);
      if (to !== state[i]) { if (near) cell(x, y, i, to); else late = true; }
      if (ht > 0 || state[i] !== rest_(i)) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; d = y; }
    }
    var any = b >= 0; area = any ? [a, c, b + 1, d + 1] : null;
    sent = touched.length * turns; flush();
    /* Keep going while the trail fades or the pointer has just moved */
    if (on ? now - moved < 400 + LINGER * 1000 || late : any) raf = requestAnimationFrame(frame);
  }

  /* ASCII / off/on */
  var sw = document.createElement("button"); sw.type = "button"; sw.className = "ascii-switch"; sw.setAttribute("aria-label", "ASCII effect");
  sw.innerHTML = '<span>ASCII</span> <i>/</i> <span><b>off</b><i>/</i><b>on</b></span>';
  function show() { sw.setAttribute("aria-pressed", String(use)); }
  sw.addEventListener("click", function (e) {
    use = !use; watch.forEach(function (f) { f(); }); try { localStorage.setItem("ascii", use ? "on" : "off"); } catch (x) {}
    if (use && !o_.all && e.detail && matchMedia("(hover: hover)").matches) move(e.clientX, e.clientY, false);
  });
  show(); hero.appendChild(sw);
  watch.push(function () { show(); hero.classList.toggle("ascii-on", use); if (!use) { on = false; last = null; } if (o_.all) fill(); else wake(); });
  hero.classList.toggle("ascii-on", use);

  /* Mouse and pen */
  hero.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") move(e.clientX, e.clientY, false); }, { passive: true });
  hero.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") leave(); });
  addEventListener("scroll", function () { if (on && !touch) { moved = performance.now(); wake(); } }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
  /* Touch events rather than pointer events: they keep coming while the finger scrolls the page. Passive, so scrolling is untouched */
  ["touchstart", "touchmove"].forEach(function (n) { hero.addEventListener(n, function (e) { var t = e.targetTouches[0]; if (t) move(t.clientX, t.clientY, true); }, { passive: true }); });
  ["touchend", "touchcancel"].forEach(function (n) { hero.addEventListener(n, leave, { passive: true }); });

  function load() {
    var m = /url\((["']?)(.*?)\1\)/.exec(getComputedStyle(hero).backgroundImage); if (!m) return;
    if (m[2] !== src) { src = m[2]; ready = false; img = new Image(); img.onload = build; img.src = src; } else build();
  }
  var wait; new ResizeObserver(function () { clearTimeout(wait); wait = setTimeout(load, 150); }).observe(hero);
  if (document.fonts) document.fonts.load('500 10px "JetBrains Mono Live"').then(function () { ramp = null; load(); }, load);
  }

  /* At the top of the page there is only black behind the header, so its blur does nothing but slow every frame down */
  var head = document.querySelector(".top"), flat = null;
  function header() { var f = scrollY < 1; if (head && f !== flat) { flat = f; head.classList.toggle("flat", f); } }
  addEventListener("scroll", header, { passive: true }); header();

  /* Where it runs */
  var hero = document.querySelector(".hero"), lost = document.querySelector(".lost");
  if (hero) ascii(hero, { y: 0.6, sky: 0.56, fade: true }); /* y must match "center 60%" in .hero's background */
  if (lost) ascii(lost, { y: 1, sky: 0.56, all: true });     /* 404, y as in .lost's background */
})();
