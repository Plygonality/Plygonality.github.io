/* About page: the links between disciplines */
(function () {
  /* Connections */
  var web = document.querySelector(".web"); if (!web) return;
  var svg = web.querySelector("svg"), say = document.querySelector(".web-say"), bs = Array.prototype.slice.call(web.querySelectorAll("button")), first = say.innerHTML;
  var by = {}; bs.forEach(function (b) { by[b.getAttribute("data-n")] = b; });
  var E = JSON.parse(web.getAttribute("data-edges")), NS = "http://www.w3.org/2000/svg", paths = [];
  E.forEach(function (e) { var p = document.createElementNS(NS, "path"); p.setAttribute("pathLength", "1"); svg.appendChild(p); paths.push(p); });
  function lay() {
    var w = web.getBoundingClientRect(); svg.setAttribute("viewBox", "0 0 " + w.width + " " + w.height);
    E.forEach(function (e, i) {
      var a = by[e[0]].getBoundingClientRect(), b = by[e[1]].getBoundingClientRect(); if (a.left > b.left) { var t = a; a = b; b = t; }
      var x1 = a.right - w.left, y1 = a.top + a.height / 2 - w.top, x2 = b.left - w.left, y2 = b.top + b.height / 2 - w.top, m = (x1 + x2) / 2;
      paths[i].setAttribute("d", "M" + x1 + " " + y1 + "C" + m + " " + y1 + " " + m + " " + y2 + " " + x2 + " " + y2);
    });
  }
  function select(n) {
    var near = {}; web.classList.toggle("sel", !!n);
    E.forEach(function (e, i) { var on = n && (e[0] === n || e[1] === n); paths[i].classList.toggle("on", !!on); if (on) { near[e[0]] = near[e[1]] = 1; svg.appendChild(paths[i]); } });
    bs.forEach(function (b) { var k = b.getAttribute("data-n"); b.classList.toggle("near", !!near[k] && k !== n); b.setAttribute("aria-pressed", String(k === n)); });
    if (!n) { say.innerHTML = first; return; }
    say.innerHTML = ""; var h = document.createElement("h3"), a = document.createElement("a"); a.href = by[n].getAttribute("data-href"); a.textContent = by[n].textContent; h.appendChild(a); say.appendChild(h);
    E.forEach(function (e) { if (e[0] === n || e[1] === n) { var p = document.createElement("p"), s = document.createElement("strong"); p.className = "measure"; s.textContent = by[e[0] === n ? e[1] : e[0]].textContent + ": "; p.appendChild(s); p.appendChild(document.createTextNode(e[2])); say.appendChild(p); } });
  }
  bs.forEach(function (b) { b.addEventListener("click", function () { select(b.getAttribute("aria-pressed") === "true" ? null : b.getAttribute("data-n")); }); });
  new ResizeObserver(lay).observe(web); if (document.fonts) document.fonts.ready.then(lay);
})();
