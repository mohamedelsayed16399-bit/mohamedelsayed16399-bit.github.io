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
      s.innerHTML = CATEGORIES[key].icon + " <b>" + catCount(key) + "</b>";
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
      b.innerHTML = CATEGORIES[key].icon + " " + CATEGORIES[key].label +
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
    var c = CATEGORIES[p.cat];
    return (
      '<article class="card">' +
        '<div class="card-shot">' +
          '<img loading="lazy" src="' + shotSrc(p) + '" alt="' + p.name + '">' +
          '<span class="card-cat">' + c.icon + " " + c.label + "</span>" +
        "</div>" +
        '<div class="card-body">' +
          '<h3 class="card-name">' + p.name + "</h3>" +
          '<p class="card-desc">' + p.desc + "</p>" +
          '<a class="card-open" href="' + p.url + '" target="_blank" rel="noopener">افتح دلوقتي ▶</a>' +
        "</div>" +
      "</article>"
    );
  }

  function featuredHTML(p) {
    return (
      '<section class="featured">' +
        '<div class="f-shot"><img src="' + shotSrc(p) + '" alt="' + p.name + '"></div>' +
        '<div class="f-body">' +
          '<span class="f-badge">⭐ المشروع المميز</span>' +
          "<h2>" + p.name + "</h2>" +
          "<p>" + p.desc + "</p>" +
          '<a class="card-open" href="' + p.url + '" target="_blank" rel="noopener">افتح دلوقتي ▶</a>' +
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
