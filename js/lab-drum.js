/* Physics behind Hektor Twin Worlds. Every number on screen is calculated here from the constants below. */
(function () {
  var $ = function (q, r) { return r.querySelector(q); }, PI = Math.PI;
  function lab(name, fn) { var el = document.querySelector('[data-lab="' + name + '"]'); if (el) fn(el); }
  function put(el, k, v) {
    // "10^53" is set with a real superscript
    var n = $('[data-o="' + k + '"]', el), m = String(v).split(/\^(-?\d+)/); n.textContent = m[0];
    if (m.length > 1) { var s = document.createElement("sup"); s.textContent = m[1].replace("-", "\u2212"); n.appendChild(s); n.appendChild(document.createTextNode(m[2])); }
  }
  function on(el, fn) { el.querySelectorAll("input,select").forEach(function (i) { i.addEventListener("input", fn); }); el.classList.add("on"); fn(); }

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
