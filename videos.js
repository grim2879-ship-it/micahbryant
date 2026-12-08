// Videos: the newest long video and a row of Shorts, from config.js.
// Plays in place (thumbnail first, so pages stay fast). Hidden until videos or a channel ID are set.
// Use: <section data-videos="HOME" hidden>...<div class="vd"></div></section>
(function () {
  var c = window.SITE_CONFIG || {}, list = (c.videos || []).filter(function (v) { return v && /^[\w-]{11}$/.test(v.id); });
  var chan = /^UC[\w-]{22}$/.test(c.youtubeChannelId || "") ? c.youtubeChannelId : "";
  var esc = function (t) { return String(t || "").replace(/[&<>"]/g, function (x) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[x]; }); };
  var S = window.MBT && window.MBT.STOPS;

  function lite(v, cls) {
    return "<button type='button' class='vd-lite " + (cls || "") + "' data-id='" + v.id + "' aria-label='Play: " + esc(v.title || "video") + "'>" +
      "<img loading='lazy' alt='' src='https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg'><i aria-hidden='true'></i></button>";
  }
  function play(btn) {
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + btn.getAttribute("data-id") + "?autoplay=1&rel=0&modestbranding=1";
    f.title = btn.getAttribute("aria-label").replace("Play: ", "");
    f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"; f.allowFullscreen = true;
    f.className = btn.className.replace("vd-lite", "vd-frame"); btn.replaceWith(f);
  }

  document.querySelectorAll("[data-videos]").forEach(function (sec) {
    var box = sec.querySelector(".vd"); if (!box) return;
    var longs = list.filter(function (v) { return !v.short; }), shorts = list.filter(function (v) { return v.short; });
    var h = "";
    if (longs.length) {
      var v = longs[0];
      h += "<div class='vd-main'>" + lite(v) + "<div class='vd-cap'><small>Newest video" + (v.stop && S ? " &middot; " + S[v.stop].n : "") + "</small><b>" + esc(v.title) + "</b>" +
        (v.stop ? "<a href='index.html#start'>Where are you now? See your next stop &rarr;</a>" : "") + "</div></div>";
      if (longs.length > 1) h += "<div class='vd-more'>" + longs.slice(1, 4).map(function (x) { return "<div>" + lite(x) + "<b>" + esc(x.title) + "</b></div>"; }).join("") + "</div>";
    } else if (!shorts.length && chan) {
      h += "<div class='vd-main'><iframe class='vd-frame' loading='lazy' title='Latest videos' src='https://www.youtube-nocookie.com/embed/videoseries?list=UU" + chan.slice(2) + "&rel=0' allow='encrypted-media; picture-in-picture; fullscreen' allowfullscreen></iframe></div>";
    }
    if (shorts.length) h += "<div class='vd-h'>Shorts</div><div class='vd-shorts'>" + shorts.slice(0, 6).map(function (x) { return "<div>" + lite(x, "tall") + "<b>" + esc(x.title) + "</b></div>"; }).join("") + "</div>";
    if (!h) return;
    h += "<p class='vd-foot'><a data-link='youtubeUrl' href='" + esc(c.youtubeUrl || "#") + "' target='_blank' rel='noopener'>More on YouTube &rarr;</a></p>";
    box.innerHTML = h; sec.hidden = false;
    box.querySelectorAll(".vd-lite").forEach(function (b) { b.onclick = function () { play(b); }; });
  });

  // For the ladder: the newest approved video for a stop
  window.MBV = { forStop: function (s) { return list.filter(function (v) { return v.stop === s; })[0] || null; } };
})();
