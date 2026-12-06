(function () {
  "use strict";

  var grid = document.getElementById("grid");
  var featuredSlot = document.getElementById("featuredSlot");
  var chipsBox = document.getElementById("chips");
  var searchInput = document.getElementById("search");
  var emptyBox = document.getElementById("empty");

  document.getElementById("brandName").textContent = SITE.brand;
  document.getElementById("heroSub").textContent = SITE.tagline;
  document.getElementById("footerLine").textContent = "صُنعت بحب بواسطة " + SITE.owner + " 🚀";

  var state = { cat: "all", q: "" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function safeUrl(u) {
    var s = String(u == null ? "" : u).trim();
    if (/^https?:\/\//i.test(s) || s.charAt(0) === "/" || s.charAt(0) === "." || s.indexOf(":") === -1) return esc(s);
    return "#";
  }

  /* صور المشاريع متخزّنة كـ data URI (base64). نسمح بصور raster فقط، وأي مخطط تاني يرجع لـ safeUrl. */
  function safeImg(u) {
    var s = String(u == null ? "" : u).trim();
    if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+\/=]+$/i.test(s)) return esc(s);
    return safeUrl(s);
  }

  function catCount(key) {
    return PROJECTS.filter(function (p) { return p.cat === key; }).length;
  }

  function renderStats() {
    var box = document.getElementById("topStats");
    box.innerHTML = "";
    var total = document.createElement("span");
    total.className = "stat-pill";
    total.innerHTML = "<b>" + PROJECTS.length + "</b> مشروع";
    box.appendChild(total);
    Object.keys(CATEGORIES).forEach(function (key) {
      var s = document.createElement("span");
      s.className = "stat-pill";
      s.innerHTML = esc(CATEGORIES[key].icon) + " <b>" + catCount(key) + "</b>";
      box.appendChild(s);
    });
  }

  function renderChips() {
    chipsBox.innerHTML = "";
    var all = document.createElement("button");
    all.className = "chip" + (state.cat === "all" ? " active" : "");
    all.innerHTML = "✨ الكل <span class='count'>" + PROJECTS.length + "</span>";
    all.onclick = function () { setCat("all"); };
    chipsBox.appendChild(all);
    Object.keys(CATEGORIES).forEach(function (key) {
      var b = document.createElement("button");
      b.className = "chip" + (state.cat === key ? " active" : "");
      b.innerHTML = esc(CATEGORIES[key].icon) + " " + esc(CATEGORIES[key].label) +
        " <span class='count'>" + catCount(key) + "</span>";
      b.onclick = function () { setCat(key); };
      chipsBox.appendChild(b);
    });
  }

  function setCat(key) {
    state.cat = key;
    renderChips();
    render();
  }

  function matches(p) {
    if (state.cat !== "all" && p.cat !== state.cat) return false;
    if (!state.q) return true;
    var hay = (p.name + " " + p.desc + " " + (p.tags || "")).toLowerCase();
    return hay.indexOf(state.q) !== -1;
  }

  function shotSrc(p) { return (typeof SHOTS !== "undefined" && SHOTS[p.shot]) ? SHOTS[p.shot] : p.shot; }

  function cardHTML(p) {
    var c = CATEGORIES[p.cat] || { icon: "", label: "" };
    return (
      '<article class="card">' +
        '<div class="card-shot">' +
          '<img loading="lazy" src="' + safeImg(shotSrc(p)) + '" alt="' + esc(p.name) + '">' +
          '<span class="card-cat">' + esc(c.icon) + " " + esc(c.label) + "</span>" +
          (p.isNew ? '<span class="card-new">🆕 جديد</span>' : "") +
        "</div>" +
        '<div class="card-body">' +
          '<h3 class="card-name">' + esc(p.name) + "</h3>" +
          '<p class="card-desc">' + esc(p.desc) + "</p>" +
          '<a class="card-open" href="' + safeUrl(p.url) + '" target="_blank" rel="noopener">افتح دلوقتي ▶</a>' +
        "</div>" +
      "</article>"
    );
  }

  function featuredHTML(p) {
    return (
      '<section class="featured">' +
        '<div class="f-shot"><img loading="lazy" src="' + safeImg(shotSrc(p)) + '" alt="' + esc(p.name) + '"></div>' +
        '<div class="f-body">' +
          '<span class="f-badge">⭐ المشروع المميز</span>' +
          (p.isNew ? '<span class="f-badge f-badge-new">🆕 جديد</span>' : "") +
          "<h2>" + esc(p.name) + "</h2>" +
          "<p>" + esc(p.desc) + "</p>" +
          '<a class="card-open" href="' + safeUrl(p.url) + '" target="_blank" rel="noopener">افتح دلوقتي ▶</a>' +
        "</div>" +
      "</section>"
    );
  }

  function render() {
    var list = PROJECTS.filter(matches);
    var featured = null;
    if (state.cat === "all" && !state.q) {
      featured = list.filter(function (p) { return p.featured; })[0] || null;
      if (featured) list = list.filter(function (p) { return p !== featured; });
    }
    featuredSlot.innerHTML = featured ? featuredHTML(featured) : "";
    grid.innerHTML = list.map(cardHTML).join("");
    emptyBox.hidden = list.length > 0 || featured;
  }

  searchInput.addEventListener("input", function () {
    state.q = searchInput.value.trim().toLowerCase();
    render();
  });

  renderStats();
  renderChips();
  render();
})();
