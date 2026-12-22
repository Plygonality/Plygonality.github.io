/* Stored version of the sky viewer: the part of Aladin Lite that sky.js uses, drawn from images that ship with the site.
   All images were rendered by the CDS hips2fits service. North is up and the object is in the centre of each one. */
(function () {
  var RAD = Math.PI / 180, BASE = "";
  function vec(ra, dec) { var a = ra * RAD, d = dec * RAD, c = Math.cos(d); return [c * Math.cos(a), c * Math.sin(a), Math.sin(d)]; }
  function smooth(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
  // [width in degrees, file]
  var DSS = [[24, "24"], [4, "4"], [.3, "d-0_3"]], STAR = { Visible: [[.66, "0_66"], [.11, "0_11"]], Infrared: [[4, "m-4"], [.3, "m-0_3"]] };
  var FILES = { "at-2026anlz": ["at", { Webb: [[.11, "0_11"], [.02, "0_02"], [.004, "0_004"]], Hubble: [[.11, "h-0_11"], [.02, "h-0_02"], [.004, "hst"]], Euclid: [[.11, "e-0_11"], [.02, "e-0_02"], [.004, "e-0_004"]], Ground: [[.66, "0_66"], [.11, "l-0_11"], [.02, "l-0_02"]] }], "tic-259784884": ["tic", STAR], "tic-127799366": ["t1", STAR], "tic-227364383": ["t2", STAR], "tic-33593420": ["t3", STAR] };

  /* Survey images with soft edges, so that one step blends into the next */
  var pictures = {};
  function picture(file, redraw) {
    var p = pictures[file]; if (p) { if (!p.c && redraw) p.wait.push(redraw); return p.c; }
    p = pictures[file] = { c: null, wait: [redraw] }; var i = new Image();
    i.onload = function () {
      var c = document.createElement("canvas"), w = c.width = i.naturalWidth, h = c.height = i.naturalHeight, x = c.getContext("2d"), e = w * .1; x.drawImage(i, 0, 0); x.globalCompositeOperation = "destination-out";
      [[0, 0, e, 0, 0, 0, e, h], [w, 0, w - e, 0, w - e, 0, e, h], [0, 0, 0, e, 0, 0, w, e], [0, h, 0, h - e, 0, h - e, w, e]].forEach(function (g) { var q = x.createLinearGradient(g[0], g[1], g[2], g[3]); q.addColorStop(0, "#000"); q.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = q; x.fillRect(g[4], g[5], g[6], g[7]); });
      p.c = c; p.wait.forEach(function (f) { f(); });
    };
    i.src = BASE + "../art/sky/zoom/" + file + ".webp"; return null;
  }

  /* Globe: every screen pixel is projected back to the sphere and looks up its colour in the all-sky map */
  function Globe(canvas) {
    var gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
    var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision > 0 ? "highp" : "mediump";
    var fs = "precision " + hp + " float;uniform vec2 c;uniform float H,R;uniform vec3 f,r,u;uniform sampler2D t;void main(){vec2 q=vec2(gl_FragCoord.x-c.x,(H-gl_FragCoord.y)-c.y)/R;float s=dot(q,q);if(s>1.){gl_FragColor=vec4(0.);return;}vec3 v=normalize(f*sqrt(1.-s)+r*q.x-u*q.y);float ra=atan(v.y,v.x),de=asin(clamp(v.z,-1.,1.));vec3 k=texture2D(t,vec2(fract(.5-ra/6.2831853),.5-de/3.14159265)).rgb;gl_FragColor=vec4(k,1.);}";
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}")); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(p, "p"), 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["c", "H", "R", "f", "r", "u"].forEach(function (n) { U[n] = gl.getUniformLocation(p, n); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); var ready = false;
    return {
      set: function (img) { var m = gl.getParameter(gl.MAX_TEXTURE_SIZE), s = img; if (img.width > m) { s = document.createElement("canvas"); s.width = m; s.height = m / 2; s.getContext("2d").drawImage(img, 0, 0, m, m / 2); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); ready = true; },
      draw: function (B, dpr) { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!ready) return; gl.uniform2f(U.c, B.x * dpr, B.y * dpr); gl.uniform1f(U.H, canvas.height); gl.uniform1f(U.R, B.k * dpr); gl.uniform3fv(U.f, B.f); gl.uniform3fv(U.r, B.r); gl.uniform3fv(U.u, B.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    };
  }

  window.LocalSky = function (stage, opt) {
    BASE = opt.base;
    var back = document.createElement("canvas"), canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), globe = Globe(back), W = 0, H = 0, dpr = 1, B, raf = 0, coast = 0, name = "";
    back.className = canvas.className = "sky-canvas"; stage.appendChild(back); stage.appendChild(canvas);
    var zooms = document.createElement("div"), note = document.createElement("p"); zooms.className = "zooms"; note.className = "sky-fov"; stage.appendChild(zooms); stage.appendChild(note);
    var view = { ra: opt.ra, dec: opt.dec, fov: opt.fov };
    var list = Object.keys(opt.objects).map(function (k) { var o = opt.objects[k]; return { v: vec(o.ra, o.dec), key: FILES[k][0], layers: FILES[k][1], names: o.layers }; });
    [["+", "Zoom in", .5], ["\u2212", "Zoom out", 2]].forEach(function (z) { var b = document.createElement("button"); b.type = "button"; b.textContent = z[0]; b.setAttribute("aria-label", z[1]); b.addEventListener("click", function () { var n = 16, f = Math.pow(z[2], 1 / n); cancelAnimationFrame(coast); (function step() { zoom(f); if (--n) coast = requestAnimationFrame(step); })(); }); zooms.appendChild(b); });
    var s = document.createElement("script"); s.src = BASE + "data/sky-dss.js"; s.onload = function () { var i = new Image(); i.onload = function () { if (globe) globe.set(i); draw(); }; i.src = window.PANO.dss; }; document.head.appendChild(s);

    // orthographic, like Aladin's SIN projection; the field of view is the width of the picture
    function basis() { var a = view.ra * RAD, d = view.dec * RAD; B = { f: vec(view.ra, view.dec), r: [Math.sin(a), -Math.cos(a), 0], u: [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)], x: W / 2, y: H / 2, k: W / 2 / Math.sin(Math.min(view.fov, 180) * RAD / 2) * Math.min(1, 180 / view.fov) }; }
    function proj(v) { var z = v[0] * B.f[0] + v[1] * B.f[1] + v[2] * B.f[2]; return z < 0 ? null : [B.x + B.k * (v[0] * B.r[0] + v[1] * B.r[1]), B.y - B.k * (v[0] * B.u[0] + v[1] * B.u[1] + v[2] * B.u[2])]; }
    function draw() { if (!raf) raf = requestAnimationFrame(paint); }
    function size() { W = stage.clientWidth; H = stage.clientHeight; if (!W) return; dpr = Math.min(2, devicePixelRatio || 1); [back, canvas].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }); basis(); draw(); }
    function paint() {
      raf = 0; if (!W) return; basis(); if (globe) globe.draw(B, dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      list.forEach(function (o) {
        var p = proj(o.v), layer = o.layers[name] || o.layers[o.names[0][0]]; if (!p) return;
        DSS.concat(layer).forEach(function (l) {
          var w = B.k * l[0] * RAD, h = w * .75, a = smooth((w / W - .12) / .25); if (w > 60 * W || p[0] + w / 2 < 0 || p[0] - w / 2 > W || p[1] + h / 2 < 0 || p[1] - h / 2 > H || w / W < .02) return;
          var c = picture(o.key + "-" + l[1], draw); if (!c || !a) return; ctx.globalAlpha = a; ctx.drawImage(c, p[0] - w / 2, p[1] - h / 2, w, h);
        });
      });
      ctx.globalAlpha = 1; var f = view.fov; note.textContent = "FoV: " + (f >= 1 ? f.toFixed(1) + "\u00b0" : f * 60 >= 1 ? (f * 60).toFixed(1) + "\u2032" : (f * 3600).toFixed(1) + "\u2033");
    }
    function turn(dx, dy) { var s = 1 / (B.k * RAD); view.dec = Math.max(-89.9, Math.min(89.9, view.dec + dy * s)); view.ra = (view.ra + dx * s / Math.max(.15, Math.cos(view.dec * RAD)) + 360) % 360; basis(); draw(); }
    function zoom(f, x, y) { if (!W) return; basis(); var k = B.k; view.fov = Math.max(.0008, Math.min(300, view.fov * f)); basis(); if (x !== undefined && view.fov < 120) { var q = 1 - B.k / k; turn((x - B.x) * q, (y - B.y) * q); } draw(); }
    var P = {}, vel = [0, 0, 0], pinch = null;
    function at(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function two() { var k = Object.keys(P); return k.length > 1 ? { d: Math.hypot(P[k[0]][0] - P[k[1]][0], P[k[0]][1] - P[k[1]][1]) || 1, x: (P[k[0]][0] + P[k[1]][0]) / 2, y: (P[k[0]][1] + P[k[1]][1]) / 2 } : null; }
    canvas.addEventListener("pointerdown", function (e) { cancelAnimationFrame(coast); P[e.pointerId] = at(e); vel = [0, 0, 0]; pinch = two(); try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener("pointermove", function (e) {
      var o = P[e.pointerId], q = at(e), now = performance.now(); if (!o) return; P[e.pointerId] = q;
      if (pinch) { var g = two(); zoom(pinch.d / g.d, g.x, g.y); turn(g.x - pinch.x, g.y - pinch.y); pinch = g; return; }
      var dt = Math.max(8, now - (vel[2] || now - 16)); vel = [vel[0] * .4 + (q[0] - o[0]) / dt * .6, vel[1] * .4 + (q[1] - o[1]) / dt * .6, now]; turn(q[0] - o[0], q[1] - o[1]);
    });
    function up(e) { if (!P[e.pointerId]) return; delete P[e.pointerId]; if (pinch) { pinch = two(); vel = [0, 0, 0]; return; } if (performance.now() - vel[2] > 60 || matchMedia("(prefers-reduced-motion: reduce)").matches) return; var x = vel[0], y = vel[1], t1; (function step(t) { var d = t && t1 ? Math.min(40, t - t1) : 0; t1 = t; turn(x * d, y * d); var f = Math.exp(-d / 260); x *= f; y *= f; if (Math.hypot(x, y) > .015) coast = requestAnimationFrame(step); })(); }
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", function (e) { e.preventDefault(); cancelAnimationFrame(coast); var q = at(e); zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .01 : .0022)), q[0], q[1]); }, { passive: false });
    new ResizeObserver(size).observe(stage); size();
    return {
      getFov: function () { return [view.fov]; }, setFoV: function (f) { view.fov = f; draw(); },
      getRaDec: function () { return [view.ra, view.dec]; }, gotoRaDec: function (a, d) { view.ra = a; view.dec = d; draw(); },
      world2pix: function (a, d) { if (!W) return null; basis(); return proj(vec(a, d)); },
      setOverlayImageLayer: function (url) { list.forEach(function (o) { o.names.forEach(function (l) { if (l[1] === url) name = l[0]; }); }); draw(); }
    };
  };
})();
