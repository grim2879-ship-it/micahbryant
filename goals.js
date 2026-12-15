// Goal acceleration: chooser + calculator. Pure arithmetic on numbers the visitor enters. No returns, no borrowing, no guarantees.
// Saves ONLY when the visitor presses Save, into the existing shared store (MB "goals" list). Example numbers are never saved.
(function () {
  var CATS = [["home", "Buy a home"], ["business", "Start a business"], ["debt", "Be debt-free"], ["travel", "Travel"], ["time", "Time freedom"], ["edu", "Education"], ["family", "Family"], ["retire", "Retirement"], ["custom", "Something else"]];
  var ADD = [["income", "Raise, new work or side income"], ["spend", "Spending I can cut"], ["bills", "Bills I can lower or negotiate"], ["benefits", "Benefits or credits I'm eligible for"], ["employer", "Employer benefits I'm not using yet"], ["other", "Something else"]];
  var num = function (v) { var x = parseFloat(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return isFinite(x) ? x : null; };
  var usd = function (v) { return (v < 0 ? "-$" : "$") + Math.abs(Math.round(v)).toLocaleString("en-US"); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var mo = function (rem, rate) { return rate > 0 ? Math.ceil(rem / rate - 1e-9) : null; };
  function calc(o) {
    var T = num(o.target), S = num(o.saved), B = num(o.base), add = (o.adds || []).map(num).filter(function (x) { return x !== null; }).reduce(function (a, b) { return a + b; }, 0);
    if (!(T > 0)) return { s: "need-target" };
    var rem = Math.max(0, T - (S || 0)); if (!rem) return { s: "funded", rem: 0 };
    if (B === null) return { s: "need-base", rem: rem };
    var r1 = B + add; return { s: "ok", rem: rem, base: B, add: add, r1: r1, m0: mo(rem, B), m1: mo(rem, r1), annual: add * 12, assumedSaved: S === null };
  }
  var span = function (m) { if (m === null) return "never at this pace"; if (m > 1200) return "over 100 years"; var y = m >= 24 ? " (about " + (Math.round(m / 12 * 10) / 10) + " years)" : ""; return m + " month" + (m === 1 ? "" : "s") + y; };
  var when = function (m) { if (m === null || m > 1200) return ""; var d = new Date(); d.setMonth(d.getMonth() + m); return " around " + d.toLocaleDateString("en-US", { month: "long", year: "numeric" }); };
  function say(c) {
    if (c.s === "need-target") return "Enter a goal amount to see your timeline.";
    if (c.s === "funded") return "You've already saved this much. Set a bigger goal, or move on to how you'll use it.";
    if (c.s === "need-base") return "Enter what's left each month after bills ($0 is fine) to see your timeline.";
    var h = c.m0 === null ? "At " + usd(c.base) + " a month you wouldn't reach this goal yet. Any margin you free up starts the clock." : "At your current " + usd(c.base) + " a month: <b>" + span(c.m0) + "</b>" + when(c.m0) + ".";
    if (c.add === 0) h += " Add what you could free up below to see how much sooner.";
    else if (c.r1 <= 0) h += " Even with these changes there's no monthly margin left, so the timeline can't start.";
    else h += "<br>With " + usd(c.add) + " more each month (" + usd(c.r1) + " total): <b>" + span(c.m1) + "</b>" + when(c.m1) + (c.m0 !== null ? ", which is <b>" + (c.m0 - c.m1) + " month" + (c.m0 - c.m1 === 1 ? "" : "s") + " sooner</b>" : "") + ". That's " + usd(c.annual) + " a year of added capacity.";
    return h + "<br><small>" + (c.assumedSaved ? "Saved so far is blank, so it's counted as $0. " : "") + "This is arithmetic on the numbers you entered. No investment return or borrowing is assumed, and nothing is guaranteed.</small>";
  }
  function goals() { var v = window.MB && MB.get("goals"); if (v && typeof v === "object") return v; try { return JSON.parse(v) || []; } catch (e) { return []; } }
  function mount(el, o) {
    o = o || {}; var P = o.p || "gc", st = { type: "", ex: false, saved: false }, MB = window.MB;
    var hasMine = MB && num(MB.get("takeHome")) !== null && num(MB.get("monthlySpend")) !== null;
    el.className = (el.className + " gc").trim();
    el.innerHTML = "<h2>" + (o.title || "How much sooner could you get there?") + "</h2><p class='gc-note'>Pick a goal, then enter your own numbers. Nothing is saved unless you press Save.</p>" +
      "<div class='gc-types' role='group' aria-label='Goal type'>" + CATS.map(function (c) { return "<button type='button' aria-pressed='false' data-t='" + c[0] + "'>" + c[1] + "</button>"; }).join("") + "</div>" +
      "<label id='" + P + "-cw' hidden>What's the goal?<input id='" + P + "-cn' maxlength='60' autocomplete='off'></label>" +
      "<div class='gc-grid'><label>Goal amount ($)<input id='" + P + "-T' inputmode='decimal' autocomplete='off'></label><label>Saved toward it ($)<input id='" + P + "-S' inputmode='decimal' autocomplete='off'></label><label>Left each month after bills ($)<input id='" + P + "-B' inputmode='decimal' autocomplete='off'></label></div>" +
      "<div class='gc-note'>Could you free up more? Enter only what you've confirmed or can reasonably expect, per month.</div><div class='gc-grid'>" + ADD.map(function (a) { return "<label>" + a[1] + "<input data-a='" + a[0] + "' inputmode='decimal' autocomplete='off'></label>"; }).join("") + "</div>" +
      "<div id='" + P + "-ex' class='gc-ex' hidden><b>Example numbers, not yours.</b> Change any number to make it yours. Saving is off until you do.</div>" +
      "<div class='gc-out' id='" + P + "-o' aria-live='polite'></div>" +
      "<div class='gc-act'><button type='button' class='gc-btn ghost' id='" + P + "-eg'>See an example</button>" + (hasMine ? "<button type='button' class='gc-btn ghost' id='" + P + "-mine'>Use my monthly margin from My Plan</button>" : "") + (MB ? "<button type='button' class='gc-btn' id='" + P + "-sv'>Save to My Plan</button>" : "") + "</div><p id='" + P + "-m' aria-live='polite' class='gc-note'></p>";
    var $ = function (s) { return el.querySelector(s); }, I = function (k) { return $("#" + P + "-" + k); };
    function vals() { var adds = []; el.querySelectorAll("[data-a]").forEach(function (a) { adds.push(a.value); }); return { target: I("T").value, saved: I("S").value, base: I("B").value, adds: adds }; }
    function draw() { var c = calc(vals()); I("o").innerHTML = say(c); I("ex").hidden = !st.ex; var sv = I("sv"); if (sv) sv.disabled = st.ex || c.s === "need-target" || !st.type || (st.type === "custom" && !I("cn").value.trim()); return c; }
    el.addEventListener("input", function () { st.ex = false; st.saved = false; I("m").textContent = ""; draw(); });
    el.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { st.type = b.dataset.t; el.querySelectorAll("[data-t]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); I("cw").hidden = st.type !== "custom"; draw(); }; });
    I("eg").onclick = function () { I("T").value = 10000; I("S").value = 0; I("B").value = 250; el.querySelectorAll("[data-a]").forEach(function (a) { a.value = a.dataset.a === "income" ? 250 : ""; }); st.ex = true; draw(); };
    if (I("mine")) I("mine").onclick = function () { I("B").value = Math.round(num(MB.get("takeHome")) - num(MB.get("monthlySpend"))); st.ex = false; draw(); };
    if (I("sv")) I("sv").onclick = function () {
      var v = vals(), c = calc(v); if (st.ex || c.s === "need-target") return;
      var lab = st.type === "custom" ? I("cn").value.trim() : CATS.filter(function (x) { return x[0] === st.type; })[0][1], gl = goals();
      gl.push({ id: Date.now(), n: lab, amt: num(v.target), saved: num(v.saved) || 0, by: "", type: st.type, base: num(v.base), adds: ADD.map(function (a, i) { return { c: a[0], m: num(v.adds[i]), actual: null }; }).filter(function (a) { return a.m }), at: new Date().toISOString(), src: "goal-calc" });
      MB.set("goals", JSON.stringify(gl)); st.saved = true; I("sv").disabled = true;
      I("m").innerHTML = "Saved to your plan on this device. <a href='my-plan.html#goal-hub'>See it in My Plan</a> · <a href='opportunities.html'>Find ways to free up margin</a> · <a href='money-plan.html'>Money planner</a> · <a href='negotiate.html'>Negotiate pay</a> · <a href='debt-freedom.html'>Debt costs</a>";
      if (o.onSave) o.onSave();
    };
    draw();
  }
  window.MBG = { CATS: CATS, ADD: ADD, calc: calc, say: say, span: span, when: when, mount: mount, num: num, usd: usd, esc: esc, goals: goals };
})();
