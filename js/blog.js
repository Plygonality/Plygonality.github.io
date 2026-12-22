/* Interactive figures in the astronomy posts */
(function () {
  /* TIC 259784884: orbit and eclipses */
  var fig = document.querySelector("[data-orbit]");
  if (fig) orbit(fig);

  function orbit(fig) {
    var GAIA = 0.442, PERIOD = 28.63463, NU = 32.5 * Math.PI / 180, TAU = 2 * Math.PI;
    var A = 150, FX = 190, FY = 250;
    var HALF = 0.0055, D1 = 0.024, D2 = 0.003;
    var get = function (n) { return fig.querySelector("[data-" + n + "]"); };
    var path = get("path"), dots = get("dots"), star = get("star"), hit = get("hit"), p1 = get("p1"), p2 = get("p2");
    var p2text = get("p2text"), curve = get("curve"), mark = get("mark"), cur = get("cur");
    var time = get("time"), ecc = get("ecc"), eccOut = get("eccout"), play = get("play"), state = get("state");
    var e = GAIA, phase = 0.12, timer = 0, second;

    function toM(f) {
      var E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(f / 2), Math.sqrt(1 + e) * Math.cos(f / 2));
      return E - e * Math.sin(E);
    }
    function toF(M) {
      var E = M + e * Math.sin(M);
      for (var i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
    }
    function r(f) { return (1 - e * e) / (1 + e * Math.cos(f)); }
    function pos(f) { return [FX + A * r(f) * Math.sin(f - NU), FY + A * r(f) * Math.cos(f - NU)]; }
    function phaseOf(f) { return wrap((toM(f) - toM(NU)) / TAU); }
    function fOf(p) { return toF(toM(NU) + TAU * p); }
    function wrap(p) { p = (p + 0.1) % 1; return (p < 0 ? p + 1 : p) - 0.1; }

    // eclipse half-width in phase, scaled from the measured primary eclipse
    var K = (function () { return HALF * Math.sqrt(1 - e * e) / r(NU); })();
    function half(f) { return K * r(f) / Math.sqrt(1 - e * e); }
    function dip(p, c, hw, depth) {
      var d = Math.abs(p - c) / hw;
      return d >= 1 ? 0 : depth * Math.min(1, (1 - d) / 0.2);
    }
    function flux(p) { return 1 - dip(p, 0, half(NU), D1) - dip(p, second, half(NU + Math.PI), D2); }
    function cx(p) { return 56 + (p + 0.1) * 410; }
    function cy(v) { return 18 + (1 - v) / 0.025 * 84; }

    function shape() {
      var d = "", i, q;
      for (i = 0; i <= 180; i++) { q = pos(i / 180 * TAU); d += (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1); }
      path.setAttribute("d", d + "Z");
      dots.textContent = "";
      for (i = 1; i < PERIOD; i++) {
        q = pos(fOf(i / PERIOD));
        var c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c.setAttribute("cx", q[0].toFixed(1)); c.setAttribute("cy", q[1].toFixed(1)); c.setAttribute("r", 2.2);
        dots.appendChild(c);
      }
      second = phaseOf(NU + Math.PI);
      q = pos(NU); place(p1, q); get("p1text").setAttribute("y", q[1] + 24);
      q = pos(NU + Math.PI); place(p2, q);
      p2text.setAttribute("y", q[1] - 14);
      d = "";
      for (i = 0; i <= 2000; i++) { var p = -0.1 + i / 2000; d += (i ? "L" : "M") + cx(p).toFixed(2) + " " + cy(flux(p)).toFixed(2); }
      curve.setAttribute("d", d);
      eccOut.textContent = e.toFixed(2) + (Math.abs(e - GAIA) < 0.004 ? " (Gaia)" : e < 0.004 ? " (circle)" : "");
      draw();
    }
    function place(el, q) { el.setAttribute("cx", q[0]); el.setAttribute("cy", q[1]); }
    function draw() {
      var f = fOf(phase), v = flux(phase), q = pos(f);
      place(star, q); place(hit, q);
      mark.setAttribute("x1", cx(phase)); mark.setAttribute("x2", cx(phase));
      place(cur, [cx(phase), cy(v)]);
      time.value = phase;
      get("day").textContent = (phase * PERIOD).toFixed(1);
      get("light").textContent = (v * 100).toFixed(1) + "%";
      get("dist").textContent = r(f).toFixed(2) + "\u00d7";
      get("speed").textContent = Math.sqrt(2 / r(f) - 1).toFixed(2) + "\u00d7";
      get("second").textContent = second.toFixed(3);
      var s = v > 0.9999 ? "No eclipse" : phase < 0.2 && phase > -0.05 ? "Primary eclipse" : "Secondary eclipse";
      if (state.textContent !== s) state.textContent = s;
      time.setAttribute("aria-valuetext", "Day " + (phase * PERIOD).toFixed(1) + ", " + s);
    }
    function stop() { cancelAnimationFrame(timer); timer = 0; play.textContent = "Play"; }
    play.addEventListener("click", function () {
      if (timer) return stop();
      play.textContent = "Pause";
      var was;
      (function step(now) {
        timer = requestAnimationFrame(step);
        if (was && now) {
          // slow down inside an eclipse, they last only hours
          phase = wrap(phase + Math.min(50, now - was) / 14000 * (flux(phase) < 0.9999 ? 0.15 : 1));
          draw();
        }
        was = now;
      })();
    });
    time.addEventListener("input", function () { stop(); phase = +time.value; draw(); });
    ecc.addEventListener("input", function () { e = +ecc.value; if (Math.abs(e - GAIA) < 0.012) e = GAIA; shape(); });
    fig.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        var g = b.getAttribute("data-go");
        if (g === "reset") { e = GAIA; ecc.value = e; shape(); return; }
        stop(); phase = g === "1" ? 0 : second; draw();
      });
    });

    var svg = star.ownerSVGElement, drag = false;
    hit.addEventListener("pointerdown", function (ev) { drag = true; stop(); hit.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    hit.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      var b = svg.getBoundingClientRect(), z = 480 / b.width;
      phase = phaseOf(Math.atan2((ev.clientX - b.left) * z - FX, (ev.clientY - b.top) * z - FY) + NU);
      draw();
    });
    ["pointerup", "pointercancel"].forEach(function (n) { hit.addEventListener(n, function () { drag = false; }); });

    fig.classList.add("on");
    shape();
  }

  /* AT 2026anlz: three visits */
  var fade = document.querySelector("[data-fade]");
  if (fade) {
    var range = fade.querySelector("input"), line = fade.querySelector("[data-line]"), days = fade.querySelectorAll("[data-visit]");
    var rows = [
      ["24 October", 23.23, 23.36, 76.4], ["12 November", 24.46, 23.83, 233.3], ["8 December", 25.05, 24.54, 453.4]
    ];
    var set = function (i) {
      range.value = i;
      range.setAttribute("aria-valuetext", rows[i][0]);
      fade.querySelectorAll(".cutout").forEach(function (c) {
        c.querySelectorAll("img").forEach(function (m, n) { m.classList.toggle("on", n === i); });
      });
      days.forEach(function (b, n) { b.setAttribute("aria-pressed", String(n === i)); });
      [1, 2].forEach(function (f) {
        var left = Math.round(100 * Math.pow(10, -0.4 * (rows[i][f] - rows[0][f])));
        fade.querySelector("[data-mag='" + f + "']").textContent = rows[i][f].toFixed(2) + " mag, " + (i ? left + "% of the first visit" : "first visit");
      });
      line.setAttribute("x1", rows[i][3]); line.setAttribute("x2", rows[i][3]);
    };
    range.addEventListener("input", function () { set(+range.value); });
    days.forEach(function (b, n) { b.addEventListener("click", function () { set(n); }); });
    fade.classList.add("on");
    set(0);
  }
})();
