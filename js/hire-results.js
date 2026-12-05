/* Results for a job title. Reads the feed URL only from LawStaffFeed.
   Read only. Does not write or delete anything.
   "No candidates" is used only after a real HTTP 200 whose result list is empty.
   A dropped connection or a 5xx is retried, then shown as busy. */
(function () {
  var feed = window.LawStaffFeed || {};
  var SHOW = 9;
  var MAX_SELECT = 5;
  var MAX_ATTEMPTS = 4; /* first try, then 3 retries */
  var BACKOFF_MS = [500, 1000, 2000];
  var WARM_WAIT_MS = 3000;
  var WARM_LIMIT_MS = 60000;
  var LOADING = "Loading candidates…";
  var NOT_LEGAL = /counselor|controller|bookkeep|accountant|accounting/i;
  /* Legal titles only. "legal" covers legal assistants, secretaries, administrators, billing and
     nurse consultants, positions the site places; before, a Legal Secretary search kept 10 of 100. */
  var LEGAL = /paralegal|\blegal\b|attorney|\blawyer\b|\bcounsel\b|law\s+clerk|docket|litigation\s+support/i;

  var titleInput = document.getElementById("htTitle");
  var filtersEl = document.getElementById("heroFilters");
  var countEl = document.getElementById("talentCount");
  var grid = document.getElementById("talentGrid");
  var emptyEl = document.getElementById("talentEmpty");
  var busyEl = document.getElementById("talentBusy");
  var bannerEl = document.getElementById("talentBanner");
  var limitEl = document.getElementById("talentLimit");
  var connectEl = document.getElementById("talentConnect");
  var logoSrc = document.body.getAttribute("data-logo") || "/img/lawstaff-logo.png";
  var contactBase = document.body.getAttribute("data-contact") || "/contact.html";

  var applied = { loc: [], skills: [], edu: [], years: [] };
  var facets = { loc: [], skills: [], edu: [], years: [] };
  var selected = [];
  var allRows = [];
  var runNo = 0;
  var openName = "";
  var loadedOk = false;

  function textOf(value) {
    if (typeof value === "number" && isFinite(value)) return String(value);
    if (typeof value !== "string") return "";
    return value.replace(/\s+/g, " ").trim();
  }
  function blank(value) {
    var text = textOf(value);
    return !text || /^(n\/?a|na|none|null|undefined|unknown|-|—)$/i.test(text);
  }
  function isLegal(title) {
    var t = textOf(title);
    return !!t && LEGAL.test(t) && !NOT_LEGAL.test(t);
  }
  function cardId(c) {
    var id = c && (c.ref != null ? c.ref : c.id);
    if (typeof id === "number" && isFinite(id)) id = String(Math.trunc(id));
    if (typeof id !== "string") return "";
    id = id.trim();
    return /^[A-Za-z0-9][A-Za-z0-9._:-]{0,80}$/.test(id) ? id : "";
  }
  function placeLine(c) {
    var raw = textOf(c && c.location);
    if (!raw) raw = [textOf(c && c.city), textOf(c && c.state)].filter(Boolean).join(", ");
    if (blank(raw)) return "";
    return raw;
  }
  function yearNumber(c) {
    var y = c && c.years;
    if (typeof y === "string") {
      if (blank(y)) return null;
      if (!/^\d+(\.\d+)?$/.test(y.trim())) return null;
      y = Number(y.trim());
    }
    if (typeof y !== "number" || !isFinite(y) || y < 0 || y > 80) return null;
    return y;
  }
  function yearKey(c) {
    var n = yearNumber(c);
    if (n == null) return "";
    if (n <= 2) return "0-2";
    if (n <= 5) return "3-5";
    if (n <= 10) return "6-10";
    if (n <= 15) return "11-15";
    return "16+";
  }
  var YEAR_LABEL = {
    "0-2": "Less than 3 years",
    "3-5": "3 to 5 years",
    "6-10": "6 to 10 years",
    "11-15": "11 to 15 years",
    "16+": "16 or more years"
  };
  function eduLevel(c) {
    var raw = c && (c.education_level || c.degree || c.education || c.edu || "");
    if (Array.isArray(raw)) raw = raw[0] || "";
    if (raw && typeof raw === "object") raw = raw.level || raw.degree || raw.name || "";
    var text = textOf(raw);
    if (!text || blank(text)) return "";
    var low = text.toLowerCase();
    var degreeWord = /juris|\bj\.?\s*d\b|doctor|ph\.?\s*d|master|mba|m\.s|m\.a|bachelor|b\.s|b\.a|bba|associate|certif|\bcpa\b/.test(low);
    if (/university|college|school|institute/i.test(text) && !degreeWord) return "";
    if (/juris|\bj\.?\s*d\b/.test(low)) return "Juris Doctor";
    if (/doctor|ph\.?\s*d/.test(low)) return "Doctorate";
    if (/master|mba|m\.s|m\.a/.test(low)) return "Masters";
    if (/bachelor|b\.s|b\.a|bba/.test(low)) return "Bachelors";
    if (/associate/.test(low)) return "Associates";
    if (/certif|\bcpa\b/.test(low)) return "Certification";
    if (text.length <= 24 && !/university|college|school|institute/i.test(text)) return text;
    return "";
  }
  function skillList(c) {
    var list = c && c.skills;
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (item) {
      var skill = textOf(typeof item === "string" ? item : (item && item.name));
      if (!skill || blank(skill) || skill.length > 48) return;
      if (/university|college|school|institute/i.test(skill)) return;
      skill = skill.charAt(0).toUpperCase() + skill.slice(1);
      if (out.indexOf(skill) < 0) out.push(skill);
    });
    return out;
  }
  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }
  function busyError() {
    var err = new Error("busy");
    err.busy = true;
    return err;
  }
  function aborted() {
    var err = new Error("aborted");
    err.aborted = true;
    return err;
  }
  function searchUrl(title, page) {
    var base = feed.searchUrl;
    if (!base) throw busyError();
    var url = new URL(base);
    var params = feed.params || {};
    Object.keys(params).forEach(function (key) {
      if (params[key] != null && String(params[key]) !== "") url.searchParams.set(key, String(params[key]));
    });
    url.searchParams.set("page", String(page || 1));
    if (title) url.searchParams.set("title", title);
    return url.toString();
  }
  /* A warming flag with an empty list is not a finished search. */
  function isWarming(data) {
    return !!(data && data.warming === true && Array.isArray(data.results) && data.results.length === 0);
  }
  /* HTTP 200 with an array is a real answer, even when that array is empty.
     A warming empty list is not that answer. Anything else is a failure
     and must not be reported as no candidates. */
  function readBody(response) {
    if (!response || response.status !== 200) return Promise.reject(busyError());
    return response.json().then(function (data) {
      if (data && !Array.isArray(data.results) && Array.isArray(data.candidates)) data.results = data.candidates;
      if (isWarming(data)) return data;
      if (!data || data.ok === false || !Array.isArray(data.results)) throw busyError();
      return data;
    }, function () { throw busyError(); });
  }
  function fetchPage(title, page, attempt, run, startedAt) {
    if (run !== runNo) return Promise.reject(aborted());
    var url;
    try { url = searchUrl(title, page); }
    catch (err) { return Promise.reject(busyError()); }
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (response) {
      if (run !== runNo) return Promise.reject(aborted());
      if (response.status >= 500) {
        if (attempt < MAX_ATTEMPTS) {
          return wait(BACKOFF_MS[attempt - 1] || 2000).then(function () {
            return fetchPage(title, page, attempt + 1, run, startedAt);
          });
        }
        return Promise.reject(busyError());
      }
      return readBody(response).then(function (data) {
        if (run !== runNo) return Promise.reject(aborted());
        if (!isWarming(data)) return data;
        if (Date.now() - startedAt >= WARM_LIMIT_MS) return Promise.reject(busyError());
        showLoading();
        return wait(WARM_WAIT_MS).then(function () {
          if (run !== runNo) return Promise.reject(aborted());
          if (Date.now() - startedAt >= WARM_LIMIT_MS) return Promise.reject(busyError());
          return fetchPage(title, page, 1, run, startedAt);
        });
      });
    }, function () {
      if (run !== runNo) return Promise.reject(aborted());
      if (attempt < MAX_ATTEMPTS) {
        return wait(BACKOFF_MS[attempt - 1] || 2000).then(function () {
          return fetchPage(title, page, attempt + 1, run, startedAt);
        });
      }
      return Promise.reject(busyError());
    });
  }
  function loadAll(title, run) {
    var rows = [];
    var startedAt = Date.now();
    function next(page) {
      return fetchPage(title, page, 1, run, startedAt).then(function (data) {
        if (run !== runNo) return Promise.reject(aborted());
        if (page === 1 && data.results.length === 0) return { rows: [], zero: true };
        rows = rows.concat(data.results);
        var pages = Math.min(data.pages || 1, feed.pageLimit || 8);
        if (page < pages && data.results.length) return next(page + 1);
        return { rows: rows, zero: false };
      }).catch(function (err) {
        if (err && err.aborted) throw err;
        if (rows.length) return { rows: rows, zero: false };
        throw err && err.busy ? err : busyError();
      });
    }
    return next(1);
  }
  function legalRows(list) {
    var seen = {};
    var out = [];
    (list || []).forEach(function (c) {
      if (!c || !isLegal(c.title)) return;
      var id = cardId(c) || (textOf(c.title) + "|" + placeLine(c) + "|" + textOf(c.years));
      if (seen[id]) return;
      seen[id] = 1;
      out.push(c);
    });
    return out;
  }
  function tally(rows, pick) {
    var map = {};
    rows.forEach(function (row) {
      var values = pick(row);
      if (!Array.isArray(values)) values = [values];
      var once = {};
      values.forEach(function (value) {
        value = textOf(value);
        if (!value || once[value]) return;
        once[value] = 1;
        if (!map[value]) map[value] = { value: value, label: value, count: 0 };
        map[value].count += 1;
      });
    });
    return Object.keys(map).map(function (key) { return map[key]; })
      .filter(function (item) { return item.count > 0; })
      .sort(function (a, b) { return b.count - a.count || a.label.localeCompare(b.label); });
  }
  function buildFacets(rows) {
    facets.loc = tally(rows, function (c) { return placeLine(c); });
    facets.skills = tally(rows, function (c) { return skillList(c); });
    facets.edu = tally(rows, function (c) {
      var level = eduLevel(c);
      return level;
    }).map(function (item) { return item; });
    var order = ["0-2", "3-5", "6-10", "11-15", "16+"];
    facets.years = tally(rows, function (c) { return yearKey(c); }).map(function (item) {
      item.label = YEAR_LABEL[item.value] || item.label;
      return item;
    }).sort(function (a, b) { return order.indexOf(a.value) - order.indexOf(b.value); });
  }
  function matchRow(c) {
    if (applied.loc.length && applied.loc.indexOf(placeLine(c)) < 0) return false;
    if (applied.skills.length) {
      var have = skillList(c);
      if (!applied.skills.some(function (skill) { return have.indexOf(skill) >= 0; })) return false;
    }
    if (applied.edu.length && applied.edu.indexOf(eduLevel(c)) < 0) return false;
    if (applied.years.length && applied.years.indexOf(yearKey(c)) < 0) return false;
    return true;
  }
  function realOn() {
    return applied.loc.length || applied.skills.length || applied.edu.length || applied.years.length;
  }
  function contactHref() {
    var params = new URLSearchParams();
    var title = titleInput.value.trim();
    if (title) params.set("title", title);
    if (selected.length === 1) params.set("candidate", selected[0]);
    else if (selected.length) params.set("refs", selected.join(","));
    var query = params.toString();
    return contactBase + (query ? "?" + query : "");
  }
  function askHref(c) {
    var params = new URLSearchParams();
    var title = textOf(c && c.title) || titleInput.value.trim();
    if (title) params.set("title", title);
    var id = cardId(c);
    if (id) params.set("candidate", id);
    return contactBase + "?" + params.toString();
  }
  function resumeHref(c) {
    var keys = ["resume_url", "preview_url", "digital_resume_url", "share_url"];
    for (var i = 0; i < keys.length; i++) {
      var href = c && c[keys[i]];
      if (typeof href !== "string") continue;
      href = href.trim();
      if (/^https:\/\/([a-z0-9-]+\.)?(100xrecruiting\.com|lawstaffgroup\.net)\//i.test(href)) return href;
      if (href.charAt(0) === "/" && href.charAt(1) !== "/") return href;
    }
    return "";
  }
  function hideBusy() { if (busyEl) busyEl.hidden = true; }
  function showLoading() {
    hideBusy();
    if (emptyEl) { emptyEl.hidden = true; emptyEl.textContent = ""; }
    if (countEl) countEl.textContent = LOADING;
    if (bannerEl) bannerEl.hidden = true;
    if (grid) grid.textContent = "";
    document.body.setAttribute("data-search-state", "loading");
  }
  function showBusy() {
    loadedOk = false;
    if (countEl) countEl.textContent = "";
    if (emptyEl) { emptyEl.hidden = true; emptyEl.textContent = ""; }
    if (grid) grid.textContent = "";
    if (bannerEl) bannerEl.hidden = true;
    if (limitEl) limitEl.hidden = true;
    if (busyEl) busyEl.hidden = false;
    document.body.setAttribute("data-search-state", "busy");
  }
  function showZero(filtering) {
    var msg = filtering
      ? "No candidates matched those filters."
      : "No candidates matched that title.";
    if (countEl) countEl.textContent = msg;
    if (emptyEl) { emptyEl.hidden = true; emptyEl.textContent = ""; }
    if (bannerEl) bannerEl.hidden = true;
    if (grid) grid.textContent = "";
    document.body.setAttribute("data-search-state", "empty");
    document.body.setAttribute("data-result-count", "0");
  }
  function renderCard(c) {
    var card = document.createElement("article");
    card.className = "talent-card";
    var id = cardId(c);
    var logo = document.createElement("img");
    logo.className = "talent-logo";
    logo.src = logoSrc;
    logo.alt = "LawStaff Group";
    card.appendChild(logo);
    var top = document.createElement("div");
    top.className = "talent-card-top";
    var h = document.createElement("h3");
    h.textContent = textOf(c.title) || "Legal professional";
    top.appendChild(h);
    if (id) {
      var box = document.createElement("input");
      box.type = "checkbox";
      box.className = "talent-check";
      box.checked = selected.indexOf(id) !== -1;
      box.setAttribute("aria-label", "Select this " + h.textContent);
      if (box.checked) card.classList.add("is-selected");
      box.addEventListener("change", function () {
        if (box.checked) {
          if (selected.length >= MAX_SELECT) {
            box.checked = false;
            if (limitEl) limitEl.hidden = false;
            return;
          }
          selected.push(id);
          if (limitEl) limitEl.hidden = true;
        } else {
          selected = selected.filter(function (item) { return item !== id; });
          if (limitEl) limitEl.hidden = true;
        }
        card.classList.toggle("is-selected", box.checked);
        if (connectEl) connectEl.href = contactHref();
      });
      top.appendChild(box);
    }
    card.appendChild(top);
    var whereText = placeLine(c);
    if (whereText) {
      var where = document.createElement("p");
      where.className = "talent-where";
      where.textContent = whereText;
      card.appendChild(where);
    }
    var years = yearNumber(c);
    if (years != null) {
      var yearsEl = document.createElement("p");
      yearsEl.className = "talent-line";
      var n = Math.round(years);
      yearsEl.textContent = n < 1 ? "Less than 1 year of experience" : (n === 1 ? "1 year of experience" : n + " years of experience");
      card.appendChild(yearsEl);
    }
    var level = eduLevel(c);
    if (level) {
      var edu = document.createElement("p");
      edu.className = "talent-line";
      edu.textContent = level;
      card.appendChild(edu);
    }
    var skills = skillList(c).slice(0, 3);
    if (skills.length) {
      var chips = document.createElement("div");
      chips.className = "talent-chips";
      skills.forEach(function (skill) {
        var chip = document.createElement("span");
        chip.className = "talent-chip";
        chip.textContent = skill;
        chips.appendChild(chip);
      });
      card.appendChild(chips);
    }
    var link = document.createElement("a");
    link.className = "talent-resume";
    var preview = resumeHref(c);
    if (preview) {
      link.href = preview;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View digital résumé";
    } else {
      link.href = askHref(c);
      link.textContent = "Ask about this candidate";
    }
    card.appendChild(link);
    return card;
  }
  function paint() {
    if (!loadedOk) return;
    hideBusy();
    var filtering = realOn();
    var rows = filtering ? allRows.filter(matchRow) : allRows.slice();
    var shown = rows.slice(0, SHOW);
    if (grid) grid.textContent = "";
    if (!shown.length) {
      showZero(filtering);
      if (connectEl) connectEl.href = contactHref();
      return;
    }
    if (emptyEl) { emptyEl.hidden = true; emptyEl.textContent = ""; }
    if (bannerEl) bannerEl.hidden = false;
    if (countEl) {
      countEl.textContent = "Top " + shown.length + " of " + rows.length + " candidates";
    }
    shown.forEach(function (c) { grid.appendChild(renderCard(c)); });
    if (connectEl) connectEl.href = contactHref();
    document.body.setAttribute("data-search-state", "ok");
    document.body.setAttribute("data-result-count", String(rows.length));
  }
  function fillGroup(name) {
    var wrap = filtersEl.querySelector('[data-facet="' + name + '"]');
    var list = wrap.querySelector(".talent-checks");
    var items = facets[name] || [];
    list.textContent = "";
    wrap.hidden = items.length === 0;
    items.forEach(function (item) {
      var label = document.createElement("label");
      var box = document.createElement("input");
      box.type = "checkbox";
      box.value = item.value;
      box.checked = applied[name].indexOf(item.value) >= 0;
      label.appendChild(box);
      label.appendChild(document.createTextNode(" " + item.label + " "));
      var count = document.createElement("span");
      count.className = "talent-count-n";
      count.textContent = "(" + item.count + ")";
      label.appendChild(count);
      list.appendChild(label);
    });
    var btn = wrap.querySelector(".talent-pill");
    if (btn) btn.classList.toggle("is-set", applied[name].length > 0);
  }
  function drawFilters() {
    ["loc", "skills", "edu", "years"].forEach(fillGroup);
    var any = ["loc", "skills", "edu", "years"].some(function (name) { return facets[name].length; });
    var clear = document.getElementById("clearFilters");
    if (clear) clear.hidden = !any;
  }
  function closePanels() {
    openName = "";
    filtersEl.querySelectorAll(".talent-panel").forEach(function (panel) { panel.hidden = true; });
    filtersEl.querySelectorAll("[data-panel-open]").forEach(function (btn) { btn.setAttribute("aria-expanded", "false"); });
  }
  function setBannerTitle(q) {
    var el = document.getElementById("rsTitle");
    if (!el) return;
    el.textContent = q ? ("Available " + q + " talent for hire") : "Find Your Next Hire";
    document.title = (q ? q + " talent for hire" : "Find Your Next Hire") + " | LawStaff Group";
  }
  function run(q) {
    q = textOf(q);
    var mine = ++runNo;
    loadedOk = false;
    allRows = [];
    selected = [];
    applied = { loc: [], skills: [], edu: [], years: [] };
    titleInput.value = q;
    setBannerTitle(q);
    hideBusy();
    if (emptyEl) { emptyEl.hidden = true; emptyEl.textContent = ""; }
    if (grid) grid.textContent = "";
    if (bannerEl) bannerEl.hidden = true;
    if (limitEl) limitEl.hidden = true;
    closePanels();
    if (!q) {
      if (countEl) countEl.textContent = "Type a job title to see who is ready to interview.";
      drawFilters();
      document.body.setAttribute("data-search-state", "idle");
      return;
    }
    if (countEl) countEl.textContent = LOADING;
    document.body.setAttribute("data-search-state", "loading");
    loadAll(q, mine).then(function (pack) {
      if (mine !== runNo) return;
      var legal = legalRows(pack.rows);
      if (pack.zero || !legal.length) {
        loadedOk = true;
        allRows = [];
        buildFacets([]);
        drawFilters();
        showZero(false);
        return;
      }
      allRows = legal;
      loadedOk = true;
      buildFacets(allRows);
      drawFilters();
      paint();
    }).catch(function (err) {
      if (mine !== runNo || (err && err.aborted)) return;
      buildFacets([]);
      drawFilters();
      showBusy();
    });
  }

  filtersEl.addEventListener("click", function (event) {
    var openBtn = event.target.closest("[data-panel-open]");
    if (openBtn) {
      var name = openBtn.getAttribute("data-panel-open");
      if (openName === name) { closePanels(); return; }
      closePanels();
      var panel = filtersEl.querySelector('[data-facet="' + name + '"] .talent-panel');
      if (panel) panel.hidden = false;
      openBtn.setAttribute("aria-expanded", "true");
      openName = name;
      return;
    }
    if (event.target.closest("[data-panel-close]")) { closePanels(); return; }
    var applyBtn = event.target.closest("[data-apply]");
    if (applyBtn && !applyBtn.disabled) {
      var which = applyBtn.getAttribute("data-apply");
      var picked = [];
      filtersEl.querySelector('[data-facet="' + which + '"]').querySelectorAll('input[type="checkbox"]:checked').forEach(function (box) {
        if (box.value) picked.push(box.value);
      });
      applied[which] = picked;
      closePanels();
      paint();
      drawFilters();
      return;
    }
    var clearOne = event.target.closest("[data-clear]");
    if (clearOne) {
      var target = clearOne.getAttribute("data-clear");
      applied[target] = [];
      closePanels();
      paint();
      drawFilters();
    }
  });
  filtersEl.addEventListener("change", function (event) {
    var panel = event.target.closest(".talent-panel");
    if (!panel) return;
    var btn = panel.querySelector(".talent-apply");
    if (!btn) return;
    btn.disabled = !panel.querySelector('input[type="checkbox"]:checked');
  });
  document.getElementById("clearFilters").addEventListener("click", function () {
    applied = { loc: [], skills: [], edu: [], years: [] };
    closePanels();
    paint();
    drawFilters();
  });
  document.getElementById("htSearch").addEventListener("submit", function (event) {
    event.preventDefault();
    var q = titleInput.value.trim();
    var next = new URLSearchParams(location.search);
    if (q) next.set("title", q);
    else next.delete("title");
    var query = next.toString();
    history.replaceState(null, "", location.pathname + (query ? "?" + query : ""));
    run(q);
  });
  document.getElementById("talentRetry").addEventListener("click", function () {
    run(titleInput.value.trim());
  });
  document.addEventListener("click", function (event) {
    if (openName && !event.target.closest(".talent-panel, [data-panel-open]")) closePanels();
  });

  var initial = new URLSearchParams(location.search).get("title") || "";
  titleInput.value = initial;
  run(initial);
})();
