/* Sky viewer. Every [data-sky="key"] element opens it at that object.
   Aladin Lite is only loaded when someone opens the viewer. */
(function () {
  var openers = document.querySelectorAll("[data-sky]");
  if (!openers.length || !window.HTMLDialogElement) return;

  var LIB = "https://cdn.jsdelivr.net/npm/aladin-lite@3.9.5/dist/aladin.js";
  var CDS = "https://alasky.cds.unistra.fr/";
  var LEGACY = CDS + "DESI-legacy-surveys/DR10/CDS_P_DESI-Legacy-Surveys_DR10_color";
  var PLANE = CDS + "DECaPS/DR2/CDS_P_DECaPS_DR2_color";
  var ROMAN_FIELD = [
    ["Webb", CDS + "COSMOS-Web/CDS_P_COSMOS-Web_DR1_NIRCam_color"],
    ["Hubble", CDS + "COSMOS-Web/CDS_P_COSMOS-Web_DR1_HST_ACS_F814W"],
    ["Euclid", "https://esdchips.esac.esa.int/Euclid/DR1/VIS_DR1_DEEP_1/ESAC_P_EUC_VIS_DR1_DEEP"],
    ["Ground", LEGACY]
  ];
  var ROMAN_VIEWS = [["Whole sky", 180], ["COSMOS field", 1.5], ["Neighbourhood", 0.022], ["Close-up", 0.0035]];
  var STAR_VIEWS = [["Whole sky", 180], ["Constellation", 35], ["Neighbourhood", 0.0667], ["Close-up", 0.016]];
  function starLayers(best) { return [["Visible", best], ["Infrared", CDS + "2MASS/Color"]]; }

  var OBJECTS = {
    "at-2026anlz": { name: "AT 2026anlz", ra: 150.162042, dec: 2.117034, post: "at-2026anlz.html", layers: ROMAN_FIELD, views: ROMAN_VIEWS },
    "tic-259784884": { name: "TIC 259784884", ra: 323.619207, dec: -61.582832, post: "tic-259784884.html", layers: starLayers(LEGACY), views: STAR_VIEWS, tess: true },
    "tic-127799366": { name: "TIC 127799366", ra: 117.264893, dec: -24.809522, post: "gaia-tess-brown-dwarfs.html", layers: starLayers(PLANE), views: STAR_VIEWS, tess: true },
    "tic-227364383": { name: "TIC 227364383", ra: 248.120615, dec: -47.626386, post: "gaia-tess-brown-dwarfs.html", layers: starLayers(PLANE), views: STAR_VIEWS, tess: true },
    "tic-33593420": { name: "TIC 33593420", ra: 28.466333, dec: -28.883012, post: "gaia-tess-brown-dwarfs.html", layers: starLayers(LEGACY), views: STAR_VIEWS, tess: true }
  };
  var TESS_PIXEL = 21 / 3600;

  // The buttons in the viewer follow the objects offered on this page
  var keys = [];
  openers.forEach(function (o) {
    var k = o.getAttribute("data-sky");
    if (OBJECTS[k] && keys.indexOf(k) < 0) keys.push(k);
  });
  var inBlog = /\/blog\//.test(location.pathname);

  var dialog, stage, cross, label, pixel, status, objectRow, layerRow, viewRow, postLink;
  var sky, loading = false, current, fly = 0, loop = 0;

  function el(tag, cls, parent, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function group(name) {
    var r = el("div", "sky-row sky-row-" + name.toLowerCase().split(" ")[0], dialog);
    r.setAttribute("role", "group");
    r.setAttribute("aria-label", name);
    return r;
  }
  function fill(r, items, fn, pressed) {
    r.textContent = "";
    items.forEach(function (item) {
      var b = el("button", "", r, item[0]);
      b.type = "button";
      if (pressed !== undefined) b.setAttribute("aria-pressed", String(item[1] === pressed));
      b.addEventListener("click", function () { if (sky) fn(item[1], b); });
    });
  }
  function press(r, b) {
    r.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
  }

  function build() {
    dialog = el("dialog", "sky", document.body);
    dialog.setAttribute("aria-label", "Sky viewer");
    var box = el("div", "sky-stage", dialog);
    stage = el("div", "sky-view", box);
    stage.id = "sky-view";
    pixel = el("div", "sky-pixel", box);
    el("span", "", pixel, "TESS pixel, 21\u2033");
    pixel.hidden = true;
    cross = el("div", "sky-cross", box);
    label = el("span", "", cross);
    cross.hidden = true;
    status = el("p", "sky-status", box, "Loading");
    status.setAttribute("role", "status");
    objectRow = group("Object");
    layerRow = group("Image");
    viewRow = group("Zoom to");
    var bar = el("div", "sky-row", dialog);
    postLink = el("a", "", bar, "Read the post");
    var close = el("button", "sky-close", bar, "Close");
    close.type = "button";
    close.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("close", function () { cancelAnimationFrame(loop); cancelAnimationFrame(fly); });
  }

  function choose(key) {
    current = OBJECTS[key];
    label.textContent = current.name;
    objectRow.hidden = keys.length < 2;
    fill(objectRow, keys.map(function (k) { return [OBJECTS[k].name, k]; }), function (k) {
      if (OBJECTS[k] !== current) { choose(k); layer(current.layers[0][1]); }
      go(current.views[2][1]);
    }, key);
    fill(layerRow, current.layers, function (url, b) { layer(url); press(layerRow, b); }, current.layers[0][1]);
    fill(viewRow, current.views, function (fov) { go(fov); });
    postLink.hidden = inBlog;
    postLink.href = "blog/" + current.post;
  }

  function layer(url) { sky.setOverlayImageLayer(url, "overlay"); }

  function vec(ra, dec) {
    var a = ra * Math.PI / 180, d = dec * Math.PI / 180;
    return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  }
  function smooth(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }

  // Zoom to the current object. From far away: zoom out, cross the sky, zoom in.
  function go(fov) {
    cancelAnimationFrame(fly);
    var from = sky.getFov()[0], at = sky.getRaDec();
    var a = vec(at[0], at[1]), b = vec(current.ra, current.dec);
    var angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    var gap = angle * 180 / Math.PI, far = gap > from / 2;
    var l0 = Math.log(from), l1 = Math.log(fov), top = Math.log(Math.min(150, Math.max(from, fov, gap * 1.4)));
    var time = far ? 4200 : 700 + 650 * Math.abs(Math.log10(from / fov));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) time = 1;
    var t0 = performance.now();

    function aim(w) {
      if (w >= 1 || angle < 1e-9) return sky.gotoRaDec(current.ra, current.dec);
      var p = Math.sin((1 - w) * angle) / Math.sin(angle), q = Math.sin(w * angle) / Math.sin(angle);
      var v = [p * a[0] + q * b[0], p * a[1] + q * b[1], p * a[2] + q * b[2]];
      sky.gotoRaDec((Math.atan2(v[1], v[0]) * 180 / Math.PI + 360) % 360, Math.asin(Math.min(1, Math.max(-1, v[2]))) * 180 / Math.PI);
    }
    (function step(now) {
      var k = Math.min(1, Math.max(0, (now - t0) / time)), f;
      if (far) {
        f = Math.exp(k < 0.5 ? l0 + (top - l0) * smooth(k / 0.38) : top + (l1 - top) * smooth((k - 0.62) / 0.38));
        sky.setFoV(f);
        aim(smooth((k - 0.3) / 0.4));
      } else {
        f = from * Math.pow(fov / from, smooth(k));
        sky.setFoV(f);
        // glide to the target while zooming, so it never leaves the picture
        aim(k === 1 ? 1 : 1 - (1 - smooth(k)) * Math.min(1, f / from));
      }
      if (k < 1) fly = requestAnimationFrame(step);
    })(t0);
  }

  function follow() {
    var p = sky.world2pix(current.ra, current.dec);
    cross.hidden = !p || p[0] < 0 || p[1] < 0 || p[0] > stage.clientWidth || p[1] > stage.clientHeight;
    var size = current.tess ? TESS_PIXEL / sky.getFov()[0] * stage.clientWidth : 0;
    pixel.hidden = cross.hidden || size < 12;
    if (p) {
      cross.style.transform = "translate(" + p[0] + "px," + p[1] + "px)";
      pixel.style.transform = "translate(" + (p[0] - size / 2) + "px," + (p[1] - size / 2) + "px)";
      pixel.style.width = pixel.style.height = size + "px";
      pixel.classList.toggle("named", size > 40);
    }
    loop = requestAnimationFrame(follow);
  }

  function fail() {
    status.hidden = false;
    var gl = document.createElement("canvas").getContext("webgl2");
    status.textContent = !gl ? "The sky viewer needs WebGL2, which this browser doesn't have or has turned off." : "The sky viewer couldn't load. Close it and try again.";
  }

  function start(module) {
    var fromMap = !!document.querySelector(".sky-map");
    var A = module.default || window.A;
    return A.init.then(function () {
      sky = A.aladin("#sky-view", {
        survey: CDS + "DSS/DSSColor", target: current.ra + " " + current.dec, fov: fromMap ? 180 : current.views[2][1], cooFrame: "ICRS", projection: "SIN",
        showReticle: false, showLayersControl: false, showFullscreenControl: false, showFrame: false,
        showCooLocation: false, showProjectionControl: false, showSettingsControl: false,
        showZoomControl: true, showFov: true, showStatusBar: false, showContextMenu: false, log: false
      });
      layer(current.layers[0][1]);
      stage.addEventListener("pointerdown", function () { cancelAnimationFrame(fly); });
      stage.addEventListener("wheel", function () { cancelAnimationFrame(fly); }, { capture: true, passive: true });
      status.hidden = true;
      follow();
      // from the map: start with the whole sky, then fly in
      if (fromMap) setTimeout(function () { if (dialog.open) go(current.views[2][1]); }, 1200);
    });
  }

  function open(key) {
    if (!dialog) build();
    if (!sky) status.textContent = "Loading";
    var changed = current !== OBJECTS[key];
    if (changed) choose(key);
    dialog.showModal();
    var on = objectRow.querySelector('[aria-pressed="true"]');
    if (on) objectRow.scrollLeft = on.offsetLeft - (objectRow.clientWidth - on.offsetWidth) / 2;
    if (sky) {
      if (changed) { layer(current.layers[0][1]); go(current.views[2][1]); }
      return follow();
    }
    if (loading) return;
    loading = true;
    import(LIB).then(start).catch(function () { loading = false; fail(); });
  }

  openers.forEach(function (o) {
    o.disabled = false;
    o.addEventListener("click", function (event) {
      event.preventDefault();
      open(o.getAttribute("data-sky"));
    });
  });
})();
