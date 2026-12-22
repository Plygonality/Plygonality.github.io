/* Sky viewer for the AT 2026anlz post. Aladin Lite is only loaded when someone opens it. */
(function () {
  var opener = document.querySelector("[data-sky]");
  if (!opener || !window.HTMLDialogElement) return;

  var LIB = "https://cdn.jsdelivr.net/npm/aladin-lite@3.9.5/dist/aladin.js";
  var RA = 150.162042, DEC = 2.117034;
  var LAYERS = [
    ["Webb", "https://alasky.cds.unistra.fr/COSMOS-Web/CDS_P_COSMOS-Web_DR1_NIRCam_color"],
    ["Hubble", "https://alasky.cds.unistra.fr/COSMOS-Web/CDS_P_COSMOS-Web_DR1_HST_ACS_F814W"],
    ["Euclid", "https://esdchips.esac.esa.int/Euclid/DR1/VIS_DR1_DEEP_1/ESAC_P_EUC_VIS_DR1_DEEP"],
    ["Ground", "https://alasky.cds.unistra.fr/DESI-legacy-surveys/DR10/CDS_P_DESI-Legacy-Surveys_DR10_color"]
  ];
  var VIEWS = [["Whole sky", 180], ["COSMOS field", 1.5], ["Neighbourhood", 0.022], ["Close-up", 0.0035]];

  var dialog, stage, cross, status, sky, loading = false, fly = 0, loop = 0;

  function el(tag, cls, parent, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function row(label, items, fn) {
    var r = el("div", "sky-row", dialog);
    r.setAttribute("role", "group");
    r.setAttribute("aria-label", label);
    items.forEach(function (item) {
      var b = el("button", "", r, item[0]);
      b.type = "button";
      b.addEventListener("click", function () { fn(item[1], b, r); });
    });
    return r;
  }
  function press(r, b) {
    r.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
  }

  function build() {
    dialog = el("dialog", "sky", document.body);
    dialog.setAttribute("aria-label", "Sky viewer for AT 2026anlz");
    var box = el("div", "sky-stage", dialog);
    stage = el("div", "sky-view", box);
    stage.id = "sky-view";
    cross = el("div", "sky-cross", box);
    el("span", "", cross, "AT 2026anlz");
    cross.hidden = true;
    status = el("p", "sky-status", box, "Loading");
    status.setAttribute("role", "status");
    var pick = row("Telescope", LAYERS, function (id, b, r) { if (sky) { layer(id); press(r, b); } });
    press(pick, pick.firstChild);
    row("Zoom to", VIEWS, function (fov) { if (sky) go(fov); });
    var bar = el("div", "sky-row", dialog);
    var close = el("button", "sky-close", bar, "Close");
    close.type = "button";
    close.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("close", function () { cancelAnimationFrame(loop); cancelAnimationFrame(fly); });
  }

  function layer(id) { sky.setOverlayImageLayer(id, "overlay"); }

  function go(fov) {
    cancelAnimationFrame(fly);
    var from = sky.getFov()[0], at = sky.getRaDec(), t0 = performance.now();
    var time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 700 + 500 * Math.abs(Math.log10(from / fov));
    var near = Math.hypot(at[0] - RA, at[1] - DEC) < from;
    if (!near) sky.gotoRaDec(RA, DEC);
    (function step(now) {
      var k = Math.min(1, Math.max(0, (now - t0) / time)), s = k * k * (3 - 2 * k);
      var f = from * Math.pow(fov / from, s);
      sky.setFoV(f);
      if (near) {
        // glide to the target while zooming, so it never leaves the picture
        var w = k === 1 ? 0 : (1 - s) * Math.min(1, f / from);
        sky.gotoRaDec(RA + (at[0] - RA) * w, DEC + (at[1] - DEC) * w);
      }
      if (k < 1) fly = requestAnimationFrame(step);
    })(t0);
  }

  function follow() {
    var p = sky.world2pix(RA, DEC);
    cross.hidden = !p || p[0] < 0 || p[1] < 0 || p[0] > stage.clientWidth || p[1] > stage.clientHeight;
    if (p) cross.style.transform = "translate(" + p[0] + "px," + p[1] + "px)";
    loop = requestAnimationFrame(follow);
  }

  function fail() {
    status.hidden = false;
    var gl = document.createElement("canvas").getContext("webgl2");
    status.textContent = !gl ? "The sky viewer needs WebGL2, which this browser doesn't have or has turned off." : "The sky viewer couldn't load. Close it and try again, or use the TNS link at the end of the post.";
  }

  function start(module) {
    var A = module.default || window.A;
    return A.init.then(function () {
      sky = A.aladin("#sky-view", {
        survey: "https://alasky.cds.unistra.fr/DSS/DSSColor", target: RA + " " + DEC, fov: 0.022, cooFrame: "ICRS", projection: "SIN",
        showReticle: false, showLayersControl: false, showFullscreenControl: false, showFrame: false,
        showCooLocation: false, showProjectionControl: false, showSettingsControl: false,
        showZoomControl: true, showFov: true, showStatusBar: false, showContextMenu: false, log: false
      });
      layer(LAYERS[0][1]);
      stage.addEventListener("pointerdown", function () { cancelAnimationFrame(fly); });
      stage.addEventListener("wheel", function () { cancelAnimationFrame(fly); }, { capture: true, passive: true });
      status.hidden = true;
      follow();
    });
  }

  opener.disabled = false;
  opener.addEventListener("click", function () {
    if (!dialog) build();
    if (!sky) status.textContent = "Loading";
    dialog.showModal();
    if (sky) return follow();
    if (loading) return;
    loading = true;
    import(LIB).then(start).catch(function () { loading = false; fail(); });
  });
})();
