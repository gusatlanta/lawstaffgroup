/* LawStaff video résumés: reel row, candidate card, shortlist, invite.
   Static site only. Shortlist stays in this browser. Invite and shortlist
   open a prefilled email or 100X. Nothing is sent from this site.
   Contact details never appear on a card. */
(function () {
  var KEY = "lawstaff-reel-shortlist";
  var MAIL = ""; /* no public inbox on the site; the employer fills To */
  var HX = "https://100xrecruiting.com/";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function samples() {
    return (window.LAWSTAFF_SAMPLE_REELS || []).filter(function (r) { return r && r.sample && r.video; });
  }

  function byId(id) {
    var list = samples();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function youtubeId(url) {
    var text = String(url || "").trim();
    var m = text.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : "";
  }

  function readShort() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }

  function writeShort(ids) {
    localStorage.setItem(KEY, JSON.stringify(ids));
  }

  function isShort(id) {
    return readShort().indexOf(id) !== -1;
  }

  function toggleShort(id) {
    var ids = readShort();
    var i = ids.indexOf(id);
    if (i === -1) ids.push(id);
    else ids.splice(i, 1);
    writeShort(ids);
    return ids.indexOf(id) !== -1;
  }

  function profileUrl(id) {
    var path = location.pathname.replace(/[^/]+$/, "");
    return location.origin + path + "watch.html?id=" + encodeURIComponent(id);
  }

  function factLines(r) {
    var lines = [
      "Practice area: " + (r.practice || ""),
      "Target role: " + (r.role || ""),
      "Years: " + (r.years || ""),
      "Location: " + (r.location || "")
    ];
    if (r.bar) lines.push("Bar admission: " + r.bar);
    if (r.sample) lines.push("This is a sample profile. The person is made up.");
    lines.push("Video page: " + profileUrl(r.id));
    lines.push("LawStaff keeps candidate contact info private.");
    return lines.join("\n");
  }

  function mailto(subject, body) {
    return "mailto:" + MAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  function inviteMailto(r) {
    return mailto(
      "Invite to apply: " + (r.role || "legal role"),
      "Please invite this person to apply.\n\n" + factLines(r) + "\n\nFirm or company:\nRole to fill:\n"
    );
  }

  function shortlistMailto() {
    var ids = readShort();
    var rows = ids.map(byId).filter(Boolean);
    var body = rows.length
      ? rows.map(function (r, i) { return (i + 1) + ". " + r.role + "\n" + factLines(r); }).join("\n\n")
      : "My shortlist is empty.";
    return mailto("LawStaff shortlist", "Here is my shortlist.\n\n" + body);
  }

  function cardHtml(r) {
    var bits = [];
    bits.push('<div class="candidate-card">');
    if (r.sample) bits.push('<span class="reel-sample-tag">SAMPLE</span>');
    bits.push("<b>" + esc(r.label || r.role) + "</b>");
    bits.push("<small>Practice area: " + esc(r.practice) + "</small>");
    bits.push("<small>Target role: " + esc(r.role) + "</small>");
    bits.push("<small>Years: " + esc(r.years) + "</small>");
    bits.push("<small>Location: " + esc(r.location) + "</small>");
    if (r.bar) bits.push("<small>Bar admission: " + esc(r.bar) + "</small>");
    bits.push("</div>");
    return bits.join("");
  }

  function actionsHtml(r) {
    var saved = isShort(r.id);
    return (
      '<div class="reel-actions">' +
        '<button type="button" class="btn-short" data-short="' + esc(r.id) + '" aria-pressed="' + (saved ? "true" : "false") + '">' +
          (saved ? "Saved" : "Shortlist") +
        "</button>" +
        '<a class="btn-go" href="invite.html?id=' + encodeURIComponent(r.id) + '">Invite to apply</a>' +
      "</div>"
    );
  }

  function tileHtml(r) {
    return (
      '<a class="reel-tile" href="watch.html?id=' + encodeURIComponent(r.id) + '">' +
        '<video muted playsinline preload="metadata" poster="' + esc(r.poster) + '" src="' + esc(r.video) + '"></video>' +
        '<div class="reel-tile-body">' +
          (r.sample ? '<span class="reel-sample-tag">SAMPLE</span>' : "") +
          "<strong>" + esc(r.role) + "</strong>" +
          "<span>" + esc(r.practice) + " · " + esc(r.location) + "</span>" +
        "</div>" +
      "</a>"
    );
  }

  function mountRow(el) {
    if (!el) return;
    el.innerHTML = samples().map(tileHtml).join("");
  }

  function mountWatch() {
    var root = document.getElementById("watchRoot");
    if (!root) return;
    var id = new URLSearchParams(location.search).get("id") || "";
    var r = byId(id);
    if (!r) {
      root.innerHTML = '<p class="watch-plain">This video is not here. <a href="reels.html">See sample reels</a>.</p>';
      return;
    }
    document.title = (r.role || "Video résumé") + " | LawStaff Group";
    root.innerHTML =
      '<a class="watch-back" href="reels.html">Back to reels</a>' +
      '<div class="watch-stage">' +
        '<video id="watchVideo" playsinline autoplay muted loop poster="' + esc(r.poster) + '" src="' + esc(r.video) + '"></video>' +
        '<button type="button" class="watch-sound" id="watchSound">Tap for sound</button>' +
      "</div>" +
      cardHtml(r) +
      actionsHtml(r) +
      '<p class="watch-plain">Sample only. This person is made up. Real videos show only when a candidate opts in and sends a YouTube link. Contact info stays private.</p>';
    var video = document.getElementById("watchVideo");
    var sound = document.getElementById("watchSound");
    if (video) {
      var play = video.play();
      if (play && play.catch) play.catch(function () {});
    }
    if (sound && video) {
      sound.addEventListener("click", function () {
        video.muted = false;
        video.play();
        sound.hidden = true;
      });
    }
    bindActions(root);
  }

  function mountInvite() {
    var root = document.getElementById("inviteRoot");
    if (!root) return;
    var r = byId(new URLSearchParams(location.search).get("id") || "");
    if (!r) {
      root.innerHTML = '<p>Pick a person from the <a href="reels.html">reel row</a> first.</p>';
      return;
    }
    root.innerHTML =
      "<h1>Invite to apply</h1>" +
      "<p>This opens your email with the note filled in. You send it. LawStaff does not send it for you. Or open 100X to invite from there.</p>" +
      cardHtml(r) +
      '<div class="reel-actions"><a class="btn-go" id="inviteMail" href="' + inviteMailto(r) + '">Invite to apply</a></div>' +
      '<a class="quiet-link" href="' + HX + '" target="_blank" rel="noopener">Open 100X to invite</a>' +
      '<p class="watch-plain">Sample only. No phone or email for this person is shown.</p>';
  }

  function mountShortlist() {
    var root = document.getElementById("shortRoot");
    if (!root) return;
    var rows = readShort().map(byId).filter(Boolean);
    var html = "<h1>My shortlist</h1><p>People you saved on this phone or computer.</p>";
    if (!rows.length) {
      html += '<div class="short-empty">No one on your shortlist yet. <a href="reels.html">Watch reels</a>.</div>';
    } else {
      rows.forEach(function (r) {
        html += '<div class="short-item">' + cardHtml(r) +
          '<div class="reel-actions">' +
            '<a class="btn-go" href="invite.html?id=' + encodeURIComponent(r.id) + '">Invite to apply</a>' +
          "</div></div>";
      });
      html += '<div class="reel-actions"><a class="btn-go" href="' + shortlistMailto() + '">Email this shortlist</a></div>';
      html += '<a class="quiet-link" href="' + HX + '" target="_blank" rel="noopener">Open 100X</a>';
    }
    root.innerHTML = html;
  }

  function mountAdd() {
    var form = document.getElementById("addForm");
    if (!form) return;
    var urlInput = document.getElementById("ytUrl");
    var opt = document.getElementById("ytOpt");
    var err = document.getElementById("ytErr");
    var preview = document.getElementById("ytPreview");
    function showPreview() {
      var id = youtubeId(urlInput.value);
      preview.innerHTML = id
        ? '<iframe title="Your video" src="https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1&rel=0" allow="encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>'
        : "";
    }
    urlInput.addEventListener("input", showPreview);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      err.textContent = "";
      var id = youtubeId(urlInput.value);
      if (!id) { err.textContent = "Paste a YouTube link."; return; }
      if (!opt.checked) { err.textContent = "Check the box to opt in."; return; }
      var role = (document.getElementById("ytRole").value || "").trim();
      var practice = (document.getElementById("ytPractice").value || "").trim();
      var years = (document.getElementById("ytYears").value || "").trim();
      var loc = (document.getElementById("ytLoc").value || "").trim();
      var bar = (document.getElementById("ytBar").value || "").trim();
      var body = [
        "I opt in to share my video résumé with LawStaff employers.",
        "YouTube link: https://www.youtube.com/watch?v=" + id,
        "Target role: " + role,
        "Practice area: " + practice,
        "Years: " + years,
        "Location: " + loc,
        bar ? "Bar admission: " + bar : "",
        "Please keep my contact info private."
      ].filter(Boolean).join("\n");
      location.href = mailto("I opt in: my LawStaff video résumé", body);
    });
  }

  function bindActions(scope) {
    (scope || document).querySelectorAll("[data-short]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var on = toggleShort(btn.getAttribute("data-short"));
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.textContent = on ? "Saved" : "Shortlist";
      });
    });
  }

  window.LawStaffReels = {
    samples: samples,
    byId: byId,
    youtubeId: youtubeId,
    mountRow: mountRow,
    mountWatch: mountWatch,
    mountInvite: mountInvite,
    mountShortlist: mountShortlist,
    mountAdd: mountAdd,
    cardHtml: cardHtml
  };

  document.addEventListener("DOMContentLoaded", function () {
    mountRow(document.getElementById("reelRow"));
    mountRow(document.getElementById("reelRowHome"));
    var featured = document.getElementById("reelFeatured");
    if (featured && samples()[0]) {
      featured.innerHTML = cardHtml(samples()[0]) + actionsHtml(samples()[0]);
    }
    mountWatch();
    mountInvite();
    mountShortlist();
    mountAdd();
    if (!document.getElementById("watchRoot")) bindActions(document);
  });
})();
