(function () {
  var state = { region: "", type: "", budget: "", residency: "", special: "" };
  var list = document.getElementById("h-list");
  if (!list) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll(".h-card"));
  var countEl = document.getElementById("h-count");
  var emptyEl = document.getElementById("h-empty");
  var sortEl = document.getElementById("h-sort");
  var resetEl = document.getElementById("h-reset");

  function todayKst() {
    var now = new Date();
    var kst = new Date(now.getTime() + (9 * 60 - (-now.getTimezoneOffset())) * 60000);
    return kst;
  }
  function parseDate(s) { return new Date(s + "T23:59:59+09:00"); }

  function updateDday() {
    var now = new Date();
    document.querySelectorAll("[data-dday]").forEach(function (el) {
      var d = parseDate(el.getAttribute("data-dday"));
      var diff = Math.ceil((d - now) / 86400000);
      el.classList.remove("is-open", "is-soon", "is-closed");
      if (diff < 0) { el.textContent = "접수 마감"; el.classList.add("is-closed"); }
      else if (diff === 0) { el.textContent = "오늘 마감"; el.classList.add("is-soon"); }
      else if (diff <= 3) { el.textContent = "D-" + diff + " 임박"; el.classList.add("is-soon"); }
      else { el.textContent = "D-" + diff; el.classList.add("is-open"); }
    });
  }

  function apply() {
    var shown = 0;
    cards.forEach(function (card) {
      var ok = true;
      if (state.region && card.getAttribute("data-region") !== state.region) ok = false;
      if (state.type && card.getAttribute("data-type") !== state.type) ok = false;
      if (state.budget && card.getAttribute("data-budget") !== state.budget) ok = false;
      if (state.residency && card.getAttribute("data-residency") !== state.residency) ok = false;
      if (state.special) {
        var sp = (card.getAttribute("data-special") || "").split(",");
        if (sp.indexOf(state.special) === -1) ok = false;
      }
      card.hidden = !ok;
      if (ok) shown++;
    });
    if (countEl) countEl.textContent = "공고 " + shown + "건";
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }

  document.querySelectorAll(".h-chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var group = btn.getAttribute("data-group");
      state[group] = btn.getAttribute("data-value");
      document.querySelectorAll('.h-chip[data-group="' + group + '"]').forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      apply();
    });
  });

  if (resetEl) resetEl.addEventListener("click", function () {
    state = { region: "", type: "", budget: "", residency: "", special: "" };
    document.querySelectorAll(".h-chip").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-value") === "" ? "true" : "false");
    });
    apply();
  });

  if (sortEl) sortEl.addEventListener("change", function () {
    var mode = sortEl.value;
    var sorted = cards.slice().sort(function (a, b) {
      if (mode === "price") return parseFloat(a.getAttribute("data-price")) - parseFloat(b.getAttribute("data-price"));
      return a.getAttribute("data-deadline").localeCompare(b.getAttribute("data-deadline"));
    });
    sorted.forEach(function (c) { list.appendChild(c); });
  });

  updateDday();
  apply();
})();
