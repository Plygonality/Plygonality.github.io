/* Working demonstrations for the tool pages. All data comes from js/data/tools.js,
   which is generated from the public repositories. */
(function () {
  var D = window.TOOLS, $ = function (q, r) { return r.querySelector(q); };
  function lab(name, fn) { var el = document.querySelector('[data-lab="' + name + '"]'); if (el) { fn(el); el.classList.add("on"); } }
  function el(tag, text, cls, parent) { var n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; }
  function put(r, k, v) { $('[data-o="' + k + '"]', r).textContent = v; }
  function press(list, b) { list.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }

  /* Plygon-mcp: follow one call */
  lab("mcp", function (r) {
    var app = D.mcp[0], tool = "get_viewport_screenshot", ro = $("[name=ro]", r), apps = $("[data-apps]", r), reads = $("[data-read]", r), writes = $("[data-write]", r);
    var ab = D.mcp.map(function (a) { var b = el("button", a.name, "", apps); b.type = "button"; b.addEventListener("click", function () { app = a; tool = a.read[a.read.length - 1]; draw(); }); return b; });
    function draw() {
      press(ab, ab[D.mcp.indexOf(app)]);
      [[reads, app.read, 0], [writes, app.write, 1]].forEach(function (g) { g[0].textContent = ""; g[1].forEach(function (t) { var b = el("button", t, g[2] && ro.checked ? "off" : "", g[0]); b.type = "button"; b.setAttribute("aria-pressed", String(t === tool)); b.addEventListener("click", function () { tool = t; draw(); }); }); });
      var w = app.write.indexOf(tool) > -1, stop = w && ro.checked, st = r.querySelectorAll(".pipe > div");
      put(r, "ask", "calls " + tool); put(r, "srv", stop ? "refuses: " + tool + " is a write tool and read-only mode is on" : "plygon-" + app.name.toLowerCase().replace(/ /g, "-").replace("unreal-engine", "unreal") + "-mcp accepts the call");
      put(r, "tcp", stop ? "nothing is sent" : "127.0.0.1:" + app.port + ", newline-delimited JSON"); put(r, "app", stop ? app.name + " never sees the call" : app.name + " runs it and replies");
      [0, 1, 2, 3].forEach(function (i) { st[i].className = ""; }); void st[0].offsetWidth; // restart the signal
      [0, 1, 2, 3].forEach(function (i) { st[i].className = stop ? (i === 0 ? "hot" : i === 1 ? "stop" : "") : "hot"; });
      put(r, "ver", app.version + (app.experimental ? ", experimental" : "")); put(r, "port", app.port); put(r, "n", app.read.length + " read, " + app.write.length + " write"); put(r, "undo", app.undo ? "undo_last" : app.name === "ZBrush" ? "single Ctrl+Z" : "none scripted"); put(r, "since", app.since);
    }
    ro.addEventListener("change", draw); draw();
  });

  /* NodeBridge: browse real translation reports */
  lab("nodebridge", function (r) {
    var ex = "scatter", tg = "houdini", cur = 0, C = ["EXACT", "EQUIVALENT", "APPROXIMATE", "UNSUPPORTED"], N = ["Exact", "Equivalent", "Approximate", "Unsupported"], M = ["m3", "m2", "m1", "m0"];
    var eb = Array.prototype.slice.call(r.querySelectorAll("[data-ex]")), tb = Array.prototype.slice.call(r.querySelectorAll("[data-tg]")), bar = $(".nb-bar", r), leg = $(".nb-leg", r), list = $(".nb-list", r), out = $(".nb-out", r);
    var EQ = "Runs with the same behaviour.";
    function detail() {
      var o = D.nodebridge[ex][tg].ops[cur]; out.textContent = ""; el("h4", o.name, "", out); el("p", o.kind + " becomes " + o.to, "", out);
      el("p", o.reason || (o.cls === "EXACT" ? EQ : ""), "soft", out); if (o.nodes) el("p", "Blender nodes: " + o.nodes, "small soft", out);
      if (o.limits && o.limits.length) { var u = el("ul", undefined, "small", out); o.limits.forEach(function (l) { el("li", l, "", u); }); }
      if (o.code) { var p = el("pre", undefined, "", out); p.tabIndex = 0; p.setAttribute("aria-label", "Generated code"); el("code", o.code, "", p); }
    }
    function draw() {
      press(eb, eb.filter(function (b) { return b.getAttribute("data-ex") === ex; })[0]); press(tb, tb.filter(function (b) { return b.getAttribute("data-tg") === tg; })[0]);
      var R = D.nodebridge[ex][tg]; bar.textContent = leg.textContent = list.textContent = "";
      put(r, "sum", R.nodes + " Blender nodes, " + R.ops.length + " operations");
      C.forEach(function (c, i) { var n = R.ops.filter(function (o) { return o.cls === c; }).length; if (n) { var s = el("i", undefined, "c" + i, bar); s.style.flex = n; } el("span", N[i] + " " + n, "mark " + M[i], leg); });
      var bs = R.ops.map(function (o, i) { var li = el("li", undefined, "", list), b = el("button", undefined, "", li), k = C.indexOf(o.cls); b.type = "button"; el("span", o.name, "", b); el("span", N[k], "mark " + M[k], b); el("small", o.to, "", b); b.addEventListener("click", function () { cur = i; press(bs, b); detail(); }); return b; });
      cur = Math.min(cur, bs.length - 1); press(bs, bs[cur]); detail();
    }
    eb.forEach(function (b) { b.addEventListener("click", function () { ex = b.getAttribute("data-ex"); cur = 0; draw(); }); }); tb.forEach(function (b) { b.addEventListener("click", function () { tg = b.getAttribute("data-tg"); draw(); }); }); cur = 2; draw();
  });

  /* WCSScene: the reference field's real TAN projection, evaluated in the browser */
  lab("wcs", function (r) {
    var RAD = Math.PI / 180, svg = $("svg", r), cur = $("[data-cur]", r), W = { x: 47.5, y: 39.5, ra: 150, dec: -20, s: 0.00013888888888889, a: -.90630778703665, b: .4226182617407, c: -.4226182617407, d: .90630778703665 };
    function sky(x, y) {
      var dx = (x - W.x) * W.s, dy = (y - W.y) * W.s, xi = (W.a * dx + W.b * dy) * RAD, et = (W.c * dx + W.d * dy) * RAD, d0 = W.dec * RAD, q = Math.cos(d0) - et * Math.sin(d0);
      return [W.ra + Math.atan2(xi, q) / RAD, Math.atan2(Math.sin(d0) + et * Math.cos(d0), Math.hypot(xi, q)) / RAD];
    }
    window.WCS_CHECK = D.wcs.map(function (s) { var p = sky(s[1], s[2]); return Math.max(Math.abs(p[0] - s[3]), Math.abs(p[1] - s[4])) * 3600; });
    var NS = "http://www.w3.org/2000/svg", pts = D.wcs.filter(function (s) { return s[1] < 96; });
    pts.forEach(function (s) { var c = document.createElementNS(NS, "circle"); c.setAttribute("cx", s[1] + .5); c.setAttribute("cy", 80 - s[2] - .5); c.setAttribute("r", 1.3); c.setAttribute("fill", "currentColor"); svg.insertBefore(c, cur); var t = document.createElementNS(NS, "text"); t.setAttribute("x", s[1] + 3); t.setAttribute("y", 80 - s[2] + 1); t.setAttribute("font-size", 3.4); t.setAttribute("class", "t"); t.textContent = s[0]; svg.insertBefore(t, cur); });
    function show(x, y) {
      var p = sky(x, y), near = pts.filter(function (s) { return Math.hypot(s[1] - x, s[2] - y) < 2.5; })[0]; if (near) { x = near[1]; y = near[2]; p = sky(x, y); }
      cur.setAttribute("transform", "translate(" + (x + .5) + " " + (79.5 - y) + ")");
      var h = p[0] / 15, m = (h % 1) * 60, d = Math.abs(p[1]), dm = (d % 1) * 60;
      put(r, "px", x.toFixed(1) + ", " + y.toFixed(1)); put(r, "ra", p[0].toFixed(6) + "\u00b0"); put(r, "dec", p[1].toFixed(6).replace("-", "\u2212") + "\u00b0");
      put(r, "hms", Math.floor(h) + "h " + Math.floor(m) + "m " + ((m % 1) * 60).toFixed(3) + "s, " + (p[1] < 0 ? "\u2212" : "+") + Math.floor(d) + "\u00b0 " + Math.floor(dm) + "\u2032 " + ((dm % 1) * 60).toFixed(2) + "\u2033");
      put(r, "cat", near ? near[0] + ": catalogue agrees to " + Math.max(1e-9, Math.max(Math.abs(p[0] - near[3]), Math.abs(p[1] - near[4])) * 3600).toExponential(0) + "\u2033" : "No source here");
    }
    var pos = [70, 18];
    svg.addEventListener("pointermove", function (e) { var b = svg.getBoundingClientRect(); pos = [Math.max(0, Math.min(95, (e.clientX - b.left) / b.width * 96 - .5)), Math.max(0, Math.min(79, 79.5 - (e.clientY - b.top) / b.height * 80))]; show(pos[0], pos[1]); });
    svg.addEventListener("keydown", function (e) { var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k) return; e.preventDefault(); pos = [Math.max(0, Math.min(95, pos[0] + k[0])), Math.max(0, Math.min(79, pos[1] + k[1]))]; show(pos[0], pos[1]); });
    show(70, 18);
  });

  /* RomanArtifactLens: decode a data-quality value */
  lab("dq", function (r) {
    var bits = $(".bits", r), input = $("input", r), flags = $(".flags", r), by = {}, val = 1031; D.dq.forEach(function (f) { by[f.bit] = f; });
    var bs = []; for (var i = 0; i < 32; i++) (function (i) { var b = el("button", i, "", bits); b.type = "button"; b.disabled = !by[i]; b.setAttribute("aria-label", "Bit " + i + (by[i] ? ", " + by[i].name : ", unassigned")); b.title = by[i] ? by[i].name : "Unassigned"; b.addEventListener("click", function () { val = has(i) ? val - Math.pow(2, i) : val + Math.pow(2, i); input.value = val; draw(); }); bs.push(b); })(i);
    function has(i) { return Math.floor(val / Math.pow(2, i)) % 2 === 1; }
    function draw() {
      flags.textContent = ""; bs.forEach(function (b, i) { b.setAttribute("aria-pressed", String(has(i))); if (!has(i)) return; var li = el("li", undefined, "", flags); if (!by[i]) { el("p", "Bit " + i + " is unassigned in this dictionary.", "", li); return; } el("code", by[i].name, "", li); el("p", by[i].text || "No description in the dictionary.", "soft", li); });
      if (!val) el("li", "No bits set. A pixel with no flag is not automatically clean.", "", flags);
    }
    input.addEventListener("input", function () { var v = Math.floor(+input.value); if (input.value !== "" && v >= 0 && v < 4294967296) { val = v; draw(); $("[data-err]", r).textContent = ""; } else $("[data-err]", r).textContent = "Enter a whole number from 0 to 4294967295."; });
    r.querySelectorAll("[data-v]").forEach(function (b) { b.addEventListener("click", function () { val = +b.getAttribute("data-v"); input.value = val; draw(); }); });
    input.value = val; draw();
  });

  /* RomanRecover: matching and completeness on the committed demo tables */
  lab("match", function (r) {
    var rad = $("[name=rad]", r), NS = "http://www.w3.org/2000/svg", g = $("[data-g]", r);
    function s(t, a) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); g.appendChild(n); return n; }
    function draw() {
      var R = +rad.value, pairs = [], ut = {}, ud = {}; g.textContent = "";
      D.truth.forEach(function (t) { D.detections.forEach(function (d) { var h = Math.hypot(t[1] - d[1], t[2] - d[2]); if (h <= R) pairs.push([h, t, d]); }); });
      pairs.sort(function (a, b) { return a[0] - b[0]; }); pairs = pairs.filter(function (p) { if (ut[p[1][0]] || ud[p[2][0]]) return false; ut[p[1][0]] = ud[p[2][0]] = 1; return true; });
      D.truth.forEach(function (t) { s("circle", { cx: t[1], cy: 56 - t[2], r: Math.max(.2, R), fill: ut[t[0]] ? "var(--fg)" : "none", "fill-opacity": .22, stroke: "var(--fg)", "stroke-width": .25, "stroke-dasharray": ut[t[0]] ? "none" : ".9 .7" }); });
      D.detections.forEach(function (d) { var x = d[1], y = 56 - d[2]; s("path", { d: "M" + (x - .7) + " " + (y - .7) + "l1.4 1.4m0-1.4l-1.4 1.4", stroke: ud[d[0]] ? "var(--fg)" : "var(--data2)", "stroke-width": .35, fill: "none" }); });
      var k = pairs.length, n = 8, z = 1.959964, p = k / n, c = (p + z * z / 2 / n) / (1 + z * z / n), h = z * Math.sqrt(p * (1 - p) / n + z * z / 4 / n / n) / (1 + z * z / n);
      put(r, "rad", R.toFixed(2) + " px"); put(r, "rec", k + " of " + n); put(r, "comp", p.toFixed(3)); put(r, "ci", Math.max(0, c - h).toFixed(3) + " to " + Math.min(1, c + h).toFixed(3)); put(r, "un", D.detections.length - k);
    }
    rad.addEventListener("input", draw); draw();
  });

  /* ACHIRD: completeness from the synthetic demo run */
  lab("complete", function (r) {
    var svg = $("svg", r), NS = "http://www.w3.org/2000/svg", C = D.completeness, x = function (f) { return 52 + (Math.log(f) - Math.log(80)) / (Math.log(2200) - Math.log(80)) * 410; }, y = function (v) { return 20 + (1 - v) * 180; }, f = $("[name=flux]", r), line = $("[data-l]", r);
    function s(t, a) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); svg.insertBefore(n, line); return n; }
    var bars = C.map(function (b) { var X = x(Math.sqrt(b.lo * b.hi)); s("line", { x1: X, x2: X, y1: y(b.w[0]), y2: y(b.w[1]), stroke: "var(--fg)", "stroke-width": 1.5 }); return s("circle", { cx: X, cy: y(b.k / b.n), r: 6, fill: "var(--fg)" }); });
    s("polyline", { points: C.map(function (b) { return x(Math.sqrt(b.lo * b.hi)) + "," + y(b.k / b.n); }).join(" "), fill: "none", stroke: "var(--fg)", "stroke-width": 1.5 });
    function draw() { var v = Math.min(2111, Math.exp(+f.value)), b = C.filter(function (q) { return v >= q.lo && v <= q.hi; })[0] || C[0], i = C.indexOf(b); line.setAttribute("x1", x(v)); line.setAttribute("x2", x(v)); bars.forEach(function (c, j) { c.setAttribute("r", j === i ? 10 : 6); }); put(r, "flux", Math.round(v) + " e\u207b"); put(r, "found", b.k + " of " + b.n); put(r, "ci", Math.round(100 * b.w[0]) + " to " + Math.round(100 * b.w[1]) + "%"); put(r, "snr", b.snr.toFixed(1)); }
    f.addEventListener("input", draw); draw();
  });

  /* Almagest: the imported Pleiades, turned from the view from the Sun to the side */
  lab("pleiades", function (r) {
    var turn = $("[name=turn]", r), svg = $("svg", r), g = $("[data-g]", r), ring = $("[data-ring]", r), sun = $("[data-sun]", r), NS = "http://www.w3.org/2000/svg", at = [], pick = 0;
    var dots = D.pleiades.map(function (s) { var c = document.createElementNS(NS, "circle"); c.setAttribute("r", Math.max(.09, .5 - .035 * s[1]).toFixed(3)); c.setAttribute("fill-opacity", Math.max(.45, 1.25 - .07 * s[1]).toFixed(2)); g.appendChild(c); return c; });
    function show() {
      var s = D.pleiades[pick]; ring.setAttribute("cx", at[pick][0]); ring.setAttribute("cy", at[pick][1]);
      put(r, "dist", s[5].toFixed(1) + " pc"); put(r, "err", "\u00b1 " + s[6].toFixed(1) + " pc"); put(r, "mag", s[1].toFixed(2)); put(r, "id", "Gaia DR4 " + s[0]);
    }
    function draw() {
      var a = turn.value * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
      at = D.pleiades.map(function (s) { return [s[4] * n - s[2] * c, -s[3]]; });
      at.forEach(function (p, i) { dots[i].setAttribute("cx", p[0].toFixed(2)); dots[i].setAttribute("cy", p[1].toFixed(2)); });
      sun.style.opacity = Math.max(0, n * 2 - 1); put(r, "turn", turn.value + "\u00b0" + (+turn.value === 0 ? ", from the Sun" : +turn.value === 90 ? ", from the side" : "")); show();
    }
    svg.addEventListener("pointermove", function (e) {
      var m = svg.getScreenCTM().inverse(), x = e.clientX * m.a + m.e, y = e.clientY * m.d + m.f, best = 1e9;
      at.forEach(function (p, i) { var h = Math.hypot(p[0] - x, p[1] - y); if (h < best) { best = h; pick = i; } }); show();
    });
    svg.addEventListener("keydown", function (e) { var k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!k) return; e.preventDefault(); pick = (pick + k + at.length) % at.length; show(); });
    turn.addEventListener("input", draw); draw();
  });
})();
