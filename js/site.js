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

  var pieces = Array.prototype.slice.call(document.querySelectorAll(".piece"));
  var dialog = document.getElementById("lightbox") || document.getElementById("view");
  if (!pieces.length || !dialog) return;

  var image = dialog.querySelector("img");
  var caption = dialog.querySelector(".lightbox-caption");
  var closeBtn = dialog.querySelector("[data-close]");
  var prevBtn = dialog.querySelector("[data-prev]");
  var nextBtn = dialog.querySelector("[data-next]");
  var index = 0;

  function show(i) {
    index = (i + pieces.length) % pieces.length;
    var piece = pieces[index];
    var thumb = piece.querySelector("img");
    image.src = piece.getAttribute("data-full") || (thumb && thumb.getAttribute("src")) || "";
    image.alt = (thumb && thumb.alt) || "";
    if (caption) {
      caption.textContent = piece.getAttribute("data-caption") || image.alt;
    }
  }

  function openAt(i) {
    show(i);
    if (dialog.showModal) dialog.showModal();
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
  });
})();
