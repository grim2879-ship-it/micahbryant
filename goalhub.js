// My Plan goal hub: baseline vs planned vs verified monthly margin, per goal. Reads/writes the shared "goals" list only.
(function () {
  var el = document.getElementById("goal-hub"), MB = window.MB, G = window.MBG; if (!el || !MB || !G) return;
  var esc = G.esc, usd = G.usd, num = G.num, foc = null;
  var save = function (g) { MB.set("goals", JSON.stringify(g)); };
  function row(lbl, rate, rem) { var m = rate > 0 ? Math.ceil(rem / rate - 1e-9) : null; return "<tr><th scope='row'>" + lbl + "</th><td>" + usd(rate) + "</td><td>" + G.span(m) + "</td><td>" + G.when(m).replace(" around ", "") + "</td></tr>"; }
  function card(g, i) {
    var rem = Math.max(0, (g.amt || 0) - (g.saved || 0)), base = num(g.base), adds = g.adds || [], pl = 0, ver = 0, anyV = false;
    adds.forEach(function (a) { pl += num(a.m) || 0; if (num(a.actual) !== null) { ver += num(a.actual); anyV = true; } });
    var h = "<section class='gc gh-card' aria-labelledby='gh-" + i + "'><h3 id='gh-" + i + "'>" + esc(g.n) + "</h3><div class='gc-grid'><label>Goal amount ($)<input data-f='amt' data-i='" + i + "' inputmode='decimal' value='" + (g.amt || "") + "'></label><label>Saved so far ($)<input data-f='saved' data-i='" + i + "' inputmode='decimal' value='" + (g.saved || 0) + "'></label><label>Left each month after bills ($)<input data-f='base' data-i='" + i + "' inputmode='decimal' value='" + (base === null ? "" : base) + "'></label></div>";
    h += "<h4>Opportunity checklist</h4><p class='gc-note'>Planned is what you expect. Verified is money you can see in a paycheck, statement or bill. Only verified money counts as a real gain.</p><div class='gh-w'><table class='gh-tbl'><thead><tr><th>Opportunity</th><th>Planned $/mo</th><th>Verified $/mo</th><th><span class='sr' style='position:absolute;left:-9999px'>Remove</span></th></tr></thead><tbody>" +
      adds.map(function (a, j) { var L = G.ADD.filter(function (x) { return x[0] === a.c; })[0]; return "<tr><td>" + esc(L ? L[1] : a.c) + "</td><td><input data-f='am' data-i='" + i + "' data-j='" + j + "' inputmode='decimal' value='" + (a.m == null ? "" : a.m) + "' aria-label='Planned per month: " + esc(L ? L[1] : a.c) + "'></td><td><input data-f='aa' data-i='" + i + "' data-j='" + j + "' inputmode='decimal' value='" + (a.actual == null ? "" : a.actual) + "' aria-label='Verified per month: " + esc(L ? L[1] : a.c) + "' placeholder='not yet'></td><td><button type='button' class='gc-btn ghost' data-rm='" + i + "|" + j + "' aria-label='Remove " + esc(L ? L[1] : a.c) + "'>×</button></td></tr>"; }).join("") + "</tbody></table></div>" +
      "<div class='gc-act'><select data-add='" + i + "' aria-label='Add an opportunity'><option value=''>Add an opportunity…</option>" + G.ADD.filter(function (x) { return !adds.some(function (a) { return a.c === x[0]; }); }).map(function (x) { return "<option value='" + x[0] + "'>" + x[1] + "</option>"; }).join("") + "</select><a href='opportunities.html'>Where to look</a></div>";
    if (!rem) h += "<p class='gc-out'>This goal is fully funded.</p>";
    else if (base === null) h += "<p class='gc-out'>Enter your monthly margin to see the timeline.</p>";
    else h += "<div class='gh-w'><table class='gh-tbl'><caption class='gc-note'>Timeline comparison, " + usd(rem) + " to go</caption><thead><tr><th>Scenario</th><th>Monthly margin</th><th>Time to goal</th><th>Estimated</th></tr></thead><tbody>" + row("Baseline", base, rem) + (pl ? row("Planned", base + pl, rem) : "") + (anyV ? row("Verified so far", base + ver, rem) : "") + "</tbody></table></div><p class='gc-note'>" + (anyV ? "Verified gains: " + usd(ver) + " a month." : "No verified gains yet.") + " Arithmetic on your numbers only; no returns or borrowing assumed.</p>";
    var H = g.hist || []; h += "<div class='gc-act'><button type='button' class='gc-btn ghost' data-snap='" + i + "'>Record this month</button><button type='button' class='gc-btn ghost' data-del='" + i + "'>Remove goal</button></div>";
    if (H.length) h += "<div class='gh-w'><table class='gh-tbl'><thead><tr><th>Date</th><th>Baseline margin</th><th>Verified gains</th></tr></thead><tbody>" + H.slice(-6).reverse().map(function (x) { return "<tr><td>" + esc(x.at.slice(0, 10)) + "</td><td>" + (x.b == null ? "unknown" : usd(x.b)) + "</td><td>" + usd(x.v) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return h + "</section>";
  }
  function draw() {
    var g = G.goals(), open = el.querySelector("details") && el.querySelector("details").open;
    el.innerHTML = "<h2 id='goal-hub-h'>Your goals, closer</h2><p class='po-note'>Start with the goal, then see what could move it sooner. Opportunities come from public support, community and employer sources before anything that involves risk or borrowing.</p>" +
      (g.length ? g.map(card).join("") : "<p class='po-note'>No goals yet. Add one below. Examples are never saved for you.</p>") +
      "<details" + (open || !g.length ? " open" : "") + "><summary>Add a goal</summary><div id='gh-new' style='margin-top:10px'></div></details><p class='po-note'><a href='roadmap.html'>See the 17-chapter roadmap</a></p>";
    G.mount(el.querySelector("#gh-new"), { p: "gh", title: "Add a goal", onSave: function () { setTimeout(draw, 50); } });
    if (foc) { var t = el.querySelector(foc); if (t) t.focus(); foc = null; }
  }
  el.addEventListener("change", function (e) {
    var t = e.target, d = t.dataset, g = G.goals(); if (d.i === undefined && d.add === undefined) return;
    if (d.add !== undefined) { if (!t.value) return; (g[+d.add].adds = g[+d.add].adds || []).push({ c: t.value, m: null, actual: null }); foc = "[data-add='" + d.add + "']"; }
    else { var x = g[+d.i], v = num(t.value); if (d.f === "amt") x.amt = v || 0; if (d.f === "saved") x.saved = v || 0; if (d.f === "base") x.base = v; if (d.f === "am") x.adds[+d.j].m = v; if (d.f === "aa") x.adds[+d.j].actual = v; foc = "[data-f='" + d.f + "'][data-i='" + d.i + "']" + (d.j !== undefined ? "[data-j='" + d.j + "']" : ""); }
    save(g); draw();
  });
  el.addEventListener("click", function (e) {
    var d = e.target.dataset, g = G.goals();
    if (d.rm) { var p = d.rm.split("|"); g[+p[0]].adds.splice(+p[1], 1); save(g); draw(); }
    if (d.del !== undefined && confirm !== undefined) { g.splice(+d.del, 1); save(g); draw(); }
    if (d.snap !== undefined) { var x = g[+d.snap], v = 0; (x.adds || []).forEach(function (a) { v += num(a.actual) || 0; }); (x.hist = x.hist || []).push({ at: new Date().toISOString(), b: num(x.base), v: v }); x.hist = x.hist.slice(-24); save(g); draw(); }
  });
  draw();
})();
