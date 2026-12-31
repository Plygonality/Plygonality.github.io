/* Physics behind the renders. Every number on screen is calculated here from the constants below. */
(function () {
  var $ = function (q, r) { return r.querySelector(q); }, PI = Math.PI;
  function lab(name, fn) { var el = document.querySelector('[data-lab="' + name + '"]'); if (el) fn(el); }
  function put(el, k, v) {
    // "10^53" is set with a real superscript
    var n = $('[data-o="' + k + '"]', el), m = String(v).split(/\^(-?\d+)/); n.textContent = m[0];
    if (m.length > 1) { var s = document.createElement("sup"); s.textContent = m[1].replace("-", "\u2212"); n.appendChild(s); n.appendChild(document.createTextNode(m[2])); }
  }
  function sci(x, u) { var e = Math.floor(Math.log10(x)); return (x / Math.pow(10, e)).toFixed(1) + " \u00d7 10^" + e + (u ? " " + u : ""); }
  function big(x) { return x >= 1e15 ? sci(x) : x >= 1e12 ? (x / 1e12).toPrecision(3) + " trillion" : x >= 1e9 ? (x / 1e9).toPrecision(3) + " billion" : x >= 1e6 ? (x / 1e6).toPrecision(3) + " million" : Math.round(x >= 1e3 ? +x.toPrecision(3) : x).toLocaleString("en-GB"); }
  function on(el, fn) { el.querySelectorAll("input,select").forEach(function (i) { i.addEventListener("input", fn); }); el.classList.add("on"); fn(); }

  /* Kerr black hole, geometric units (G = c = M = 1) */
  lab("kerr", function (el) {
    var hor = $("[data-hor]", el), erg = $("[data-erg]", el), R = 78;
    on(el, function () {
      var a = +$("[name=spin]", el).value, m = +$("[name=mass]", el).value, rp = 1 + Math.sqrt(1 - a * a), f = 1 - Math.sqrt((1 + Math.sqrt(1 - a * a)) / 2), d = "", i;
      hor.setAttribute("r", rp * R);
      for (i = 0; i <= 120; i++) { var t = i / 120 * 2 * PI, r = 1 + Math.sqrt(Math.max(0, 1 - a * a * Math.cos(t) * Math.cos(t))); d += (i ? "L" : "M") + (240 + r * R * Math.sin(t)).toFixed(1) + " " + (180 - r * R * Math.cos(t)).toFixed(1); }
      erg.setAttribute("d", d + "Z");
      var J = f * m * 1.98841e30 * 299792458 * 299792458, km = rp * 1.476625 * m;
      put(el, "spin", a.toFixed(3)); put(el, "rp", km < 1e4 ? Math.round(km).toLocaleString("en-GB") + " km" : km < 1e6 ? Math.round(km / 1000).toLocaleString("en-GB") + ",000 km" : (km / 1e6).toFixed(1) + " million km");
      put(el, "frac", (100 * f).toFixed(1) + "%"); put(el, "joule", a ? sci(J, "J") : "0 J"); put(el, "sun", a ? big(J / 3.828e26 / 31557600) + " years" : "none");
    });
  });

  /* Kepler-62: how many collectors to catch a share of the star's light */
  lab("swarm", function (el) {
    var ring = $("[data-ring]", el), L = .21 * 3.828e26, AU = 1.495979e11;
    on(el, function () {
      var d = +$("[name=dist]", el).value, f = Math.pow(10, +$("[name=share]", el).value), A = +$("[name=size]", el).value, area = f * 4 * PI * d * d * AU * AU, S = L / (4 * PI * d * d * AU * AU);
      ring.setAttribute("r", d * 230); ring.setAttribute("stroke-width", 2 + 10 * f);
      put(el, "dist", d.toFixed(2) + " AU"); put(el, "share", (f >= .0995 ? Math.round(100 * f) : (100 * f).toPrecision(2)) + "%");
      put(el, "count", big(area / A)); put(el, "area", big(area / 5.1007e14) + " Earths"); put(el, "power", sci(f * L, "W")); put(el, "flux", (S / 1361).toFixed(2) + "\u00d7 Earth"); put(el, "temp", Math.round(Math.pow(S / (2 * 5.670374e-8), .25)) + " K");
    });
  });

  /* How large Jupiter looks from Europa */
  lab("jup", function (el) {
    var j = $("[data-j]", el), io = $("[data-io]", el), sun = $("[data-sun]", el), moon = $("[data-moon]", el), W = 480;
    function px(deg, fov) { return W * Math.tan(deg * PI / 360) / Math.tan(fov * PI / 360); }
    on(el, function () {
      var f = Math.exp(+$("[name=fov]", el).value); j.setAttribute("r", px(12.24, f) / 2); io.setAttribute("r", Math.max(.6, px(.4, f) / 2)); sun.setAttribute("r", Math.max(.6, px(.1025, f) / 2)); moon.setAttribute("r", Math.max(.6, px(.52, f) / 2));
      var r = px(12.24, f) / 2; io.setAttribute("cx", 240 + r * .78 + 8 + px(.4, f)); io.setAttribute("cy", 120 + r * .68);
      put(el, "fov", f.toFixed(0) + "\u00b0"); put(el, "mm", Math.round(18 / Math.tan(f * PI / 360)) + " mm"); put(el, "fill", Math.round(100 * 2 * r / W) + "%");
    });
  });

  /* Ideal hover power (actuator disc) on three worlds */
  lab("hover", function (el) {
    var P = { earth: [9.81, 1.225], mars: [3.71, .02], titan: [1.352, 5.4] };
    on(el, function () {
      var m = +$("[name=m]", el).value, A = +$("[name=a]", el).value, v = {}, k; for (k in P) v[k] = Math.sqrt(Math.pow(m * P[k][0], 3) / (2 * P[k][1] * A));
      put(el, "m", m + " kg"); put(el, "a", A.toFixed(1) + " m\u00b2");
      for (k in P) { put(el, k, v[k] >= 1000 ? (v[k] / 1000).toFixed(1) + " kW" : Math.round(v[k]) + " W"); $('[data-bar="' + k + '"]', el).style.width = Math.max(.6, 100 * v[k] / v.mars) + "%"; }
      put(el, "ratio", (v.earth / v.titan).toFixed(0) + " times less than on Earth");
    });
  });

  /* A ring around Earth */
  lab("ring", function (el) {
    var c = $("[data-r]", el), RE = 6371, MU = 398600.4418;
    on(el, function () {
      var h = Math.exp(+$("[name=h]", el).value), r = RE + h, T = 2 * PI * Math.sqrt(r * r * r / MU), s = 224 / Math.max(r, 12000); c.setAttribute("r", r * s); $("[data-e]", el).setAttribute("r", RE * s);
      put(el, "h", Math.round(h).toLocaleString("en-GB") + " km"); put(el, "len", Math.round(2 * PI * r / 100) * 100 >= 1e3 ? (Math.round(2 * PI * r / 100) * 100).toLocaleString("en-GB") + " km" : ""); put(el, "v", Math.sqrt(MU / r).toFixed(2) + " km/s");
      put(el, "T", T < 7200 ? Math.round(T / 60) + " min" : (T / 3600).toFixed(1) + " h"); put(el, "see", Math.round(100 * h / (2 * r)) + "%"); put(el, "g", (100 * RE * RE / r / r).toFixed(0) + "%");
    });
  });

  /* Gravity in a spinning drum */
  lab("drum", function (el) {
    var dot = $("[data-dot]", el), arrow = $("[data-arrow]", el), G = 9.80665;
    on(el, function () {
      var R = +$("[name=r]", el).value, g = +$("[name=g]", el).value, up = +$("[name=h]", el).value / 100, w = Math.sqrt(g * G / (R * 1000)), here = g * (1 - up), y = 440 - 200 * up, T = 2 * PI / w;
      dot.setAttribute("cy", y); arrow.setAttribute("y1", y); arrow.setAttribute("y2", y + 90 * (1 - up)); arrow.style.display = up < 1 ? "" : "none";
      put(el, "g", g.toFixed(2) + " g"); put(el, "h", (R * up).toFixed(1) + " km"); put(el, "turn", T >= 60 ? (T / 60).toFixed(1) + " minutes" : Math.round(T) + " s");
      put(el, "speed", Math.round(w * R * 1000) + " m/s"); put(el, "there", here.toFixed(2) + " g"); put(el, "feels", (70 * here).toFixed(0) + " kg on Earth");
    });
  });
})();
