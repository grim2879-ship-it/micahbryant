// "Where are you now?" — the six stops as a ladder, from point A to point B.
// Needs tools.js (the STOPS) and shared.js (MB, to remember the stop and see which tools are done).
// Use: <div id="ladder" data-mode="full|compact"></div> then MBL.render(document.getElementById("ladder")).
(function () {
  function stops() { return (window.MBT && window.MBT.STOPS) || null; }
  function current() { return window.MBT ? window.MBT.stop() : 0; }
  function setStop(s) { if (window.MB) MB.set("stop", String(s)); }

  // A move counts as done once its tool has a saved result (or, for "your plan", a check-in)
  function done(link) {
    if (!window.MB) return false;
    if (/^my-plan\.html/.test(link)) return MB.checkins().length > 0;
    return !!MB.stepResult(link);
  }
  function bookUrl(s, from) { return "book.html?utm_source=WEBSITE-" + (from || "LADDER") + "&stop=" + s; }

  function panel(s, from) {
    var S = stops(), A = S[s], B = S[s + 1], T = window.MBT.TOOLS, best = window.MBT.BEST[s];
    var moves = A.moves.map(function (m) { var ok = done(m[1]); return "<li class='" + (ok ? "ok" : "") + "'><a href='" + m[1] + "'>" + m[0] + "</a>" + (ok ? "<small>Done</small>" : "") + "</li>"; });
    var nDone = A.moves.filter(function (m) { return done(m[1]); }).length;
    return "<div class='ld-ab'>" +
        "<div class='ld-a'><small>Point A &middot; where you are</small><b>" + A.n + "</b><span>&ldquo;" + A.f + "&rdquo;</span></div>" +
        "<div class='ld-arrow' aria-hidden='true'>&rarr;</div>" +
        "<div class='ld-b'><small>Point B &middot; " + (B ? "what gets you to " + B.n : "keeping it there") + "</small><b>" + A.to + "</b></div>" +
      "</div>" +
      "<div class='ld-body'>" +
        "<div><div class='ld-h'>Three moves to get there <span>" + nDone + " of 3 done</span></div><ol class='ld-moves'>" + moves.join("") + "</ol></div>" +
        "<div class='ld-side'>" +
          "<div class='ld-h'>Do one thing today</div>" +
          "<a class='ld-today' href='calculators.html?utm_source=WEBSITE-LADDER#" + best + "'><b>" + T[best].t + "</b><span>About a minute. No account, no email.</span></a>" +
          "<a class='ld-q' href='journal.html'>Or answer today's question for your stop &rarr;</a>" +
          "<div class='ld-h' style='margin-top:18px'>Rather map it together?</div>" +
          "<p class='ld-hook'>" + A.hook + "</p>" +
          "<a class='btn' href='" + bookUrl(s, from) + "'>Book a free review</a>" +
          (function () { var v = window.MBV && MBV.forStop(s); return v ? "<a class='ld-watch' href='https://www.youtube.com/watch?v=" + v.id + "' target='_blank' rel='noopener'><img loading='lazy' alt='' src='https://i.ytimg.com/vi/" + v.id + "/mqdefault.jpg'><span><b>Watch first</b>" + v.title.replace(/[<>&"]/g, "") + "</span></a>" : ""; })() +
        "</div>" +
      "</div>";
  }

  function render(el, opts) {
    var S = stops(); if (!el || !S) return;
    opts = opts || {};
    var s = current(), compact = opts.compact || el.getAttribute("data-mode") === "compact";
    var rungs = S.slice(1).map(function (x, k) {
      var n = k + 1, cls = n === s ? "on" : n < s ? "past" : "";
      return "<button type='button' class='ld-rung " + cls + "' data-s='" + n + "' aria-pressed='" + (n === s) + "'><i>" + n + "</i><b>" + x.n + "</b><span>&ldquo;" + x.f + "&rdquo;</span></button>";
    }).join("");
    el.classList.add("ladder");
    el.innerHTML = (compact && s ? "" : "<div class='ld-rungs' role='group' aria-label='Pick the stop that sounds most like you'>" + rungs + "</div>") +
      "<div class='ld-panel' aria-live='polite'>" + (s ? panel(s, opts.from) + (compact ? "<button type='button' class='ld-change'>Not you anymore? Change your stop</button>" : "") : "<p class='ld-empty'>Tap the one that sounds most like you right now. You'll see your next stop and the three moves that get you there.</p>") + "</div>";
    el.querySelectorAll(".ld-rung").forEach(function (b) {
      b.onclick = function () {
        setStop(b.getAttribute("data-s"));
        render(el, Object.assign({}, opts, { compact: false }));
        var p = el.querySelector(".ld-panel"); if (p && p.getBoundingClientRect().top > innerHeight * 0.7) p.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
    var ch = el.querySelector(".ld-change"); if (ch) ch.onclick = function () { render(el, Object.assign({}, opts, { compact: false })); };
  }

  // One line for result pages: where you are and where you're headed
  function line(from) {
    var S = stops(), s = current(); if (!S || !s || document.getElementById("ladder")) return "";
    var B = S[s + 1];
    return "<div class='ld-line'><span>Your stop: <b>" + S[s].n + "</b>" + (B ? " &rarr; next: <b>" + B.n + "</b>" : "") + "</span>" +
      "<a href='index.html#start'>See your three moves</a> &middot; <a href='" + bookUrl(s, from) + "'>Book a review</a></div>";
  }

  window.MBL = { render: render, line: line };
  document.querySelectorAll("[data-ladder]").forEach(function (el) { render(el, { from: el.getAttribute("data-ladder") || "LADDER" }); });
})();
