// My Plan hub. Six capacities as milestone status (met / not yet / unknown / n/a), inventory, goals,
// scenarios, snapshots, profile-relevant news and official resources. Reads and writes ONLY through shared.js (MB).
// Adds profile keys: inv_*, ms, goals, scn, snaps. Nothing is ever sent from here.
(function () {
  var MB = window.MB, root = document.getElementById("plan-os"); if (!MB || !root) return;
  var DAY = 864e5, NOW = Date.now(), R = MB.results();
  try { var raw = localStorage.getItem("mb_plan_v1"), d0 = raw ? JSON.parse(raw) : null, has = d0 && (Object.keys(d0.profile || {}).length || Object.keys(d0.results || {}).length); if (has && !MB.get("_v")) { if (!localStorage.getItem("mb_plan_v1_bak")) localStorage.setItem("mb_plan_v1_bak", raw); MB.set("_v", "2"); } } catch (e) {}
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var n = function (k) { var v = parseFloat(MB.get(k)); return isNaN(v) ? null : v; };
  var J = function (k, d) { var v = MB.get(k); if (v && typeof v === "object") return v; try { return JSON.parse(v) || d; } catch (e) { return d; } };
  var put = function (k, o) { MB.set(k, JSON.stringify(o)); };
  var usd = function (v) { return (v < 0 ? "-$" : "$") + Math.abs(Math.round(v)).toLocaleString("en-US"); };
  var ageD = function (t) { var d = Date.parse(t); return isNaN(d) ? null : (NOW - d) / DAY; };
  var yn = function (k) { var v = MB.get(k); return v === "yes" ? ["met", "You said yes"] : v === "no" ? ["unmet", "You said no"] : v === "na" ? ["na", "Doesn't apply to you"] : ["unknown", "Not answered"]; };
  var man = function (id) { return function () { var v = J("ms", {})[id]; return v === "met" || v === "unmet" || v === "na" ? [v, "Marked by you"] : ["unknown", "Not marked yet"]; }; };
  var runway = function () { var c = n("cashSaved"), s = n("monthlySpend"); return c !== null && s ? c / s : null; };
  var CAPS = { Resources: "What comes in, what goes out, what you owe.", Protection: "What keeps one bad week from becoming a bad year.", Development: "Your ability to earn more, or earn differently.", Access: "The accounts, benefits and people you can reach.", Progression: "Whether things are moving, and whether you check.", Independence: "How much of life no longer hangs on one paycheck." };
  // [capacity, id, milestone, status fn -> [status, why], fix link, fix text, source (result id or "inv"), manual?]
  var M = [
    ["Resources", "spend", "You know what you spend each month", function () { return n("monthlySpend") ? ["met", usd(n("monthlySpend")) + " a month"] : ["unknown", "Not entered yet"]; }, "money-plan.html", "Money planner"],
    ["Resources", "gap", "Your income covers your goals", function () { var r = R.moneyplan; return r && r.m ? (r.m.v <= 0 ? ["met", "On track with room to spare"] : ["unmet", "About " + usd(r.m.v) + " a month short"]) : ["unknown", "Money planner not done"]; }, "money-plan.html", "Money planner", "moneyplan"],
    ["Resources", "debt", "Your debt has a payoff date", function () { var r = R.debt; if (MB.get("inv_nodebt") === "1") return ["na", "You said you have no debt"]; return r && r.m ? (r.m.v === 0 ? ["met", "Debt-free"] : r.months ? ["met", "About " + Math.round(r.months) + " months at this pace"] : ["unmet", "Payments don't keep up with interest"]) : ["unknown", "Debt planner not done"]; }, "debt-freedom.html", "Debt planner", "debt"],
    ["Protection", "cushion", "Cash covers 3 months of spending", function () { var r = runway(); return r === null ? ["unknown", "Needs cash saved and monthly spending"] : [r >= 3 ? "met" : "unmet", r.toFixed(1) + " months"]; }, "stress-test.html", "Stress test", "inv"],
    ["Protection", "life", "Life coverage meets your estimate", function () { var r = R.dime; return r ? [r.pct >= 100 ? "met" : "unmet", r.pct >= 100 ? "Covered" : r.pct + "% covered"] : ["unknown", "Life coverage calculator not done"]; }, "dime-calculator.html", "Life coverage calculator", "dime"],
    ["Protection", "dis", "Your income is protected if you can't work", function () { return yn("inv_dis"); }, "#po-inv", "Add in inventory", "inv"],
    ["Protection", "health", "You have health coverage", function () { return yn("inv_health"); }, "#po-inv", "Add in inventory", "inv"],
    ["Protection", "bene", "Beneficiaries are current on every account and policy", function () { return yn("inv_bene"); }, "life-events.html", "Life event planner", "inv"],
    ["Protection", "will", "You have a will or equivalent", function () { return yn("inv_will"); }, "life-events.html", "Life event planner", "inv"],
    ["Development", "inc", "You are on the way to your income goal", function () { var r = R.transition; return r ? [r.pct >= 100 ? "met" : "unmet", r.pct + "% of the way"] : ["unknown", "Income planner not done"]; }, "income-transition.html", "Income planner", "transition"],
    ["Development", "pay", "You know your market pay range", function () { return R.negotiate ? ["met", "Negotiation planner done"] : ["unknown", "Not checked yet"]; }, "negotiate.html", "Negotiation planner", "negotiate"],
    ["Development", "skill", "You have a plan to build a skill or credential", man("skill"), "#po-caps", "Mark it below", null, 1],
    ["Access", "match", "You capture your full employer match", function () { var r = R.retire; if (!r || !r.calc) return ["unknown", "Retirement checkup not done"]; return r.calc.hasPlan ? [r.m.v >= 100 ? "met" : "unmet", r.m.v + "% of the match"] : ["na", "No plan at work"]; }, "retirement-accounts.html", "Retirement checkup", "retire"],
    ["Access", "old", "No old workplace accounts are left unreviewed", function () { var v = n("rOldN"); return v === null ? ["unknown", "Not entered yet"] : [v === 0 ? "met" : "unmet", v + " old account" + (v === 1 ? "" : "s")]; }, "retirement-accounts.html", "Retirement checkup", "retire"],
    ["Access", "ben", "You've checked benefits you may qualify for", man("ben"), "#po-res", "See official sources", null, 1],
    ["Access", "pro", "You know who to call: CPA, attorney or adviser", function () { var any = ["cpa", "atty", "adv"].some(function (k) { return MB.get("inv_" + k) === "1"; }); return any ? ["met", "At least one named"] : MB.get("inv_at") ? ["unmet", "None named"] : ["unknown", "Not answered"]; }, "#po-inv", "Add in inventory", "inv"],
    ["Progression", "chk", "You've checked in at least twice", function () { var c = MB.checkins().length; return c >= 2 ? ["met", c + " check-ins"] : c === 1 ? ["unmet", "1 check-in"] : ["unknown", "No check-ins yet"]; }, "#progress", "Update your numbers"],
    ["Progression", "rec", "Your last check-in was within 45 days", function () { var c = MB.checkins(), a = c.length ? ageD(c[c.length - 1].at) : null; return a === null ? ["unknown", "No check-ins yet"] : [a <= 45 ? "met" : "unmet", Math.round(a) + " days ago"]; }, "#progress", "Update your numbers"],
    ["Progression", "act", "Your review action items are done", function () { var s = MB.apStatus(); return !s ? ["unknown", "No action plan yet"] : !s.total ? ["na", "None assigned to you"] : [s.done === s.total && !s.late.length ? "met" : "unmet", s.done + " of " + s.total + " done" + (s.late.length ? ", " + s.late.length + " overdue" : "")]; }, "#po-moves", "See your action items"],
    ["Progression", "goal", "You have a written goal with a date", function () { var g = J("goals", []); return g.length ? ["met", g.length + " goal" + (g.length === 1 ? "" : "s")] : ["unknown", "None written yet"]; }, "#po-goals", "Add a goal"],
    ["Independence", "num", "You know your independence number", function () { return n("indepNumber") ? ["met", usd(n("indepNumber"))] : ["unknown", "Calculator not done"]; }, "independence-number.html", "Independence calculator", "independence"],
    ["Independence", "fund", "You've reached your independence number", function () { var r = R.independence; return r ? [r.pct >= 100 ? "met" : "unmet", r.pct + "% of the way"] : ["unknown", "Calculator not done"]; }, "independence-number.html", "Independence calculator", "independence"],
    ["Independence", "wage", "Some income doesn't depend on your hours", man("wage"), "#po-caps", "Mark it below", null, 1]
  ];
  var LBL = { met: "Met", unmet: "Not yet", unknown: "Unknown", na: "N/A" }, SYM = { met: "✓ ", unmet: "✗ ", unknown: "? ", na: "– " };
  function status(m) {
    var r = m[3](), st = { s: r[0], w: r[1], stale: false };
    if (m[6] === "inv") { var a = MB.get("inv_at") ? ageD(MB.get("inv_at")) : null; st.stale = a !== null && a > 90; }
    else if (m[6] && R[m[6]]) { var b = ageD(R[m[6]].at); st.stale = b !== null && b > 180; }
    return st;
  }
  function all() { return M.map(function (m) { var s = status(m); return { m: m, s: s.s, w: s.w, stale: s.stale }; }); }
  function net() {
    var a = ["cashSaved", "inv_invest", "inv_retire", "inv_equity", "inv_other"].map(n), known = a.filter(function (x) { return x !== null; });
    var d = n("inv_debt"); if (d === null) d = MB.get("inv_nodebt") === "1" ? 0 : (R.debt && R.debt.m ? R.debt.m.v : null);
    return { assets: known.reduce(function (x, y) { return x + y; }, 0), count: known.length, debt: d, nw: known.length && d !== null ? known.reduce(function (x, y) { return x + y; }, 0) - d : null };
  }
  var tally = function (list) { var t = { met: 0, unmet: 0, unknown: 0, na: 0 }; list.forEach(function (x) { t[x.s]++; }); return t; };

  // ---------- sections ----------
  function capsHtml() {
    var L = all(), h = "<div class='po-grid'>";
    Object.keys(CAPS).forEach(function (c) {
      var mine = L.filter(function (x) { return x.m[0] === c; }), t = tally(mine);
      h += "<section class='po-card' aria-labelledby='cap-" + c + "'><h3 id='cap-" + c + "'>" + c + "</h3><div class='po-note' style='margin:0'>" + CAPS[c] + "</div><div class='po-tally'>" + t.met + " met · " + t.unmet + " not yet · " + t.unknown + " unknown" + (t.na ? " · " + t.na + " n/a" : "") + "</div><ul>";
      mine.forEach(function (x) {
        var fix = x.s === "met" || x.s === "na" ? "" : " <a href='" + x.m[4] + "'>" + esc(x.m[5]) + "</a>";
        h += "<li><span class='po-chip " + x.s + "'>" + SYM[x.s] + LBL[x.s] + "</span>" + esc(x.m[2]) + "<span class='po-why'>" + esc(x.w) + (x.stale ? " <b class='po-stale'>· older answer, worth rechecking</b>" : "") + fix + "</span>" +
          (x.m[7] ? "<label class='po-why'>Mark: <select data-ms='" + x.m[1] + "' aria-label='Status for: " + esc(x.m[2]) + "'>" + ["unknown", "met", "unmet", "na"].map(function (v) { return "<option value='" + v + "'" + (x.s === v ? " selected" : "") + ">" + LBL[v] + "</option>"; }).join("") + "</select></label>" : "") + "</li>";
      });
      h += "</ul></section>";
    });
    var st = MB.stage();
    return h + "</div><p class='po-note'>Capacities aren't a sequence; work on whichever matters most to you now. Statuses come from your own answers, not a score. Context only: your stage is <b>" + st.name + "</b>. " + esc(st.desc) + "</p>";
  }
  function movesHtml() {
    var L = all(), todo = L.filter(function (x) { return x.s === "unmet"; }).concat(L.filter(function (x) { return x.s === "unknown" && x.m[4].charAt(0) !== "#"; })).slice(0, 5), h = "";
    var ap = MB.actionPlan(), done = MB.apDone();
    if (ap && ap.act) {
      var mine = ap.act.filter(function (a) { return a.who === "You"; });
      h += "<h3>From your review</h3>" + (ap.next ? "<p class='po-note'>Next: " + esc(ap.next) + "</p>" : "") + "<ul class='po-card' style='list-style:none'>" + mine.map(function (a, i) {
        return "<li><label><input type='checkbox' data-ap='" + i + "'" + (done[a.t] ? " checked" : "") + "> " + esc(a.t) + (a.due ? " <span class='po-why'>Due " + esc(a.due) + "</span>" : "") + "</label></li>"; }).join("") + "</ul>";
    }
    h += "<h3>Based on your answers</h3>" + (todo.length ? "<ol class='po-card'>" + todo.map(function (x) { return "<li><b>" + esc(x.m[2]) + "</b> <span class='po-why'>" + (x.s === "unknown" ? "We don't know yet: " : "") + esc(x.w) + ". <a href='" + x.m[4] + "'>" + esc(x.m[5]) + "</a></span></li>"; }).join("") + "</ol>" : "<p class='po-note'>Nothing open right now. Update your numbers when something changes.</p>");
    return h;
  }
  var INV = [["takeHome", "Monthly take-home pay"], ["monthlySpend", "Monthly spending"], ["cashSaved", "Cash and emergency savings"], ["inv_invest", "Investments outside retirement accounts"], ["inv_retire", "Retirement account balances"], ["inv_equity", "Home equity"], ["inv_other", "Other assets"], ["inv_debt", "Total debt (blank = use debt planner)"]];
  var SEL = [["inv_dis", "Disability coverage for your income"], ["inv_health", "Health coverage"], ["inv_bene", "Beneficiaries current everywhere"], ["inv_will", "Will in place"]];
  function invHtml() {
    return "<div class='po-form'>" + INV.map(function (f) { return "<label>" + f[1] + "<input id='iv-" + f[0] + "' inputmode='decimal' autocomplete='off'></label>"; }).join("") +
      SEL.map(function (f) { return "<label>" + f[1] + "<select id='iv-" + f[0] + "'><option value=''>Not answered</option><option value='yes'>Yes</option><option value='no'>No</option><option value='na'>Doesn't apply</option></select></label>"; }).join("") +
      [["inv_nodebt", "I have no debt"], ["inv_cpa", "I have a CPA"], ["inv_atty", "I have an attorney"], ["inv_adv", "I have a financial adviser"]].map(function (f) { return "<label class='po-ck'><input type='checkbox' data-ck='" + f[0] + "'" + (MB.get(f[0]) === "1" ? " checked" : "") + "> " + f[1] + "</label>"; }).join("") + "</div><div id='po-net' class='po-note' aria-live='polite'></div>";
  }
  function netHtml() {
    var x = net(), at = MB.get("inv_at"), a = at ? ageD(at) : null;
    return "<b>Net worth:</b> " + (x.nw === null ? "unknown (" + (x.count ? "add your debt, or tick “no debt”" : "add what you own") + ")" : usd(x.nw) + " <span class='po-why'>" + usd(x.assets) + " counted" + (x.count < 5 ? " (some assets left blank)" : "") + ", minus " + usd(x.debt) + " debt</span>") + (a !== null && a > 90 ? " <b class='po-stale'>· last updated " + Math.round(a) + " days ago</b>" : "");
  }
  function goalsHtml() {
    var g = J("goals", []);
    return (g.length ? g.map(function (x, i) {
      var left = x.by ? Math.max(1, Math.round((Date.parse(x.by) - NOW) / (30.4 * DAY))) : null, pct = x.amt > 0 ? Math.min(100, Math.round((x.saved || 0) / x.amt * 100)) : 0, need = left && x.amt > (x.saved || 0) ? (x.amt - (x.saved || 0)) / left : null;
      return "<div class='po-card' style='margin-bottom:10px'><b>" + esc(x.n) + "</b> · " + usd(x.saved || 0) + " of " + usd(x.amt) + (x.by ? " by " + esc(x.by) : "") + "<div class='po-bar' role='img' aria-label='" + pct + " percent saved'><i style='width:" + pct + "%'></i></div>" + (need !== null ? "<span class='po-why'>About " + usd(need) + " a month to get there" + (left < 1 ? "" : " in " + left + " months") + "</span>" : "") +
        "<label class='po-why'>Saved so far <input data-gs='" + i + "' inputmode='decimal' value='" + (x.saved || 0) + "'></label> <button type='button' class='po-btn ghost' data-gd='" + i + "'>Remove</button></div>"; }).join("") : "<p class='po-note'>No goals yet.</p>") +
      "<div class='po-form'><label>Goal<input id='g-n'></label><label>Target amount<input id='g-a' inputmode='decimal'></label><label>By when<input id='g-b' type='date'></label></div><p><button type='button' class='po-btn' id='g-add'>Add goal</button></p>";
  }
  var SC0 = [{ n: "Income stops for 6 months", p: -100, e: 0, o: 0, m: 6 }, { n: "Move to self-employment", p: -20, e: 300, o: 5000, m: 6 }, { n: "Buy a home", p: 0, e: 900, o: 30000, m: 3 }];
  function scnHtml() {
    var S = J("scn", SC0), T = n("takeHome"), sp = n("monthlySpend"), C = n("cashSaved"), miss = [T === null ? "take-home pay" : "", sp === null ? "monthly spending" : "", C === null ? "cash saved" : ""].filter(Boolean);
    var row = function (l, f) { return "<tr><th scope='row'>" + l + "</th>" + S.map(function (s, i) { return "<td>" + f(s, i) + "</td>"; }).join("") + "</tr>"; };
    var calc = function (s) { if (miss.length) return null; var inc = T * (1 + s.p / 100), ex = sp + s.e, gap = ex - inc, need = s.o + s.m * Math.max(0, gap); return { inc: inc, ex: ex, gap: gap, need: need, short: need - C, run: gap > 0 ? C / gap : null }; };
    var inp = function (k) { return function (s, i) { return "<input data-sc='" + i + "|" + k + "' inputmode='decimal' value='" + s[k] + "' aria-label='" + esc(s.n) + " " + k + "'>"; }; };
    return "<p class='po-note'>Placeholder assumptions: change them to fit your situation. These are arithmetic on your own numbers, not predictions or advice." + (miss.length ? " <b>Unknown until you add: " + miss.join(", ") + ".</b>" : "") + "</p><div class='po-wrap'><table class='po-tbl'><caption class='po-note'>Side-by-side comparison</caption><thead><tr><th scope='col'>&nbsp;</th>" + S.map(function (s) { return "<th scope='col'>" + esc(s.n) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      row("Income change (%)", inp("p")) + row("Extra monthly cost ($)", inp("e")) + row("One-time cost ($)", inp("o")) + row("Months of gap to cover", inp("m")) +
      row("Monthly income / spending", function (s) { var c = calc(s); return c ? usd(c.inc) + " / " + usd(c.ex) : "Unknown"; }) + row("Monthly surplus or gap", function (s) { var c = calc(s); return c ? usd(-c.gap) : "Unknown"; }) +
      row("Cash needed", function (s) { var c = calc(s); return c ? usd(c.need) : "Unknown"; }) + row("Shortfall (−) or cushion (+)", function (s) { var c = calc(s); return c ? usd(-c.short) : "Unknown"; }) +
      row("Months your cash lasts", function (s) { var c = calc(s); return c ? (c.run === null ? "No monthly gap" : c.run.toFixed(1)) : "Unknown"; }) + "</tbody></table></div>";
  }
  function snapsHtml() {
    var S = J("snaps", []), last = S[S.length - 1], a = last ? ageD(last.at) : null, h = "<p class='po-note'>" + (last ? "Last snapshot " + Math.round(a) + " days ago." + (a > 35 ? " A monthly snapshot shows what really changed." : "") : "Save a snapshot now and again each month to see what changed.") + "</p><p><button type='button' class='po-btn' id='s-save'>Save a snapshot</button></p>";
    if (S.length) h += "<div class='po-wrap'><table class='po-tbl'><thead><tr><th>Date</th>" + Object.keys(CAPS).map(function (c) { return "<th scope='col'>" + c + " met</th>"; }).join("") + "<th>Net worth</th><th>Months of cash</th></tr></thead><tbody>" + S.slice(-8).reverse().map(function (s) { return "<tr><td>" + esc(s.at.slice(0, 10)) + "</td>" + Object.keys(CAPS).map(function (c) { return "<td>" + (s.c[c] ? s.c[c][0] + " of " + (s.c[c][0] + s.c[c][1] + s.c[c][2]) : "") + "</td>"; }).join("") + "<td>" + (s.nw === null ? "unknown" : usd(s.nw)) + "</td><td>" + (s.rw === null ? "unknown" : s.rw.toFixed(1)) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return h;
  }
  function newsHtml() {
    var W = window.WEEKLY, j = MB.get("journey"), h = "";
    if (!W) return "";
    var a = ageD(W.asof.replace(/^[A-Za-z]+, /, ""));
    var traits = [[function () { return R.debt && R.debt.m && R.debt.m.v > 0; }, /rate|credit|variable|payment/i, "You have debt in your plan"], [function () { return n("age") >= 58; }, /retire|annuit|social security|medicare/i, "You're close to retirement"], [function () { return R.retire; }, /401|match|retire/i, "You did the retirement checkup"]];
    var items = (W.items || []).map(function (it) { var why = j && it.for && it.for[j] ? "On your path" : ""; if (!why) traits.forEach(function (t) { if (!why && t[0]() && t[1].test(it.h + " " + it.body)) why = t[2]; }); return { it: it, why: why }; }).filter(function (x) { return x.why; }).slice(0, 3);
    if (a !== null && a > 14) h += "<p class='po-note'><b class='po-stale'>This update is from " + esc(W.asof) + ".</b> Check the sources for anything newer.</p>";
    if (!items.length) return h + "<p class='po-note'>Nothing in this week's update matches your answers yet. <a href='index.html#paths'>Pick your path</a> or finish a tool, and relevant news shows up here.</p>";
    return h + items.map(function (x) { return "<div class='po-card' style='margin-bottom:10px'><span class='po-why'>" + esc(x.why) + "</span><b>" + esc(x.it.h) + "</b><p style='margin:6px 0'>" + esc(x.it.body) + "</p>" + (j && x.it.for && x.it.for[j] ? "<p style='margin:6px 0'>" + MB.linkify(esc(x.it.for[j])) + "</p>" : "") + "<span class='po-why'>Sources: " + esc(x.it.src || "") + "</span></div>"; }).join("");
  }
  function resHtml() {
    var res = window.MB_RES || [], L = all(), open = {}; L.forEach(function (x) { if (x.s === "unmet" || x.s === "unknown") open[x.m[0]] = 1; });
    var pick = res.filter(function (r) { return open[r.c]; }), pro = res.filter(function (r) { return r.c === "Professionals"; });
    var li = function (r) { return "<li><a href='" + r.u + "' target='_blank' rel='noopener noreferrer'>" + esc(r.t) + "</a><span class='po-why'>" + esc(r.d) + "</span></li>"; };
    return "<div class='po-grid'><div class='po-card'><h3>Official sources for what's open</h3><ul>" + (pick.filter(function (r) { return r.c !== "Professionals"; }).map(li).join("") || "<li>Nothing open right now.</li>") + "</ul></div><div class='po-card'><h3>Check a professional first</h3><ul>" + pro.map(li).join("") + "</ul><p class='po-why'>Free regulator tools. Micah is licensed for life, health and annuities in Virginia; <a href='book.html'>book a review</a> if you'd like help.</p></div></div>";
  }
  function briefText() {
    var x = net(), L = all(), t = ["MY FINANCIAL PICTURE (prepared " + new Date().toISOString().slice(0, 10) + ", from my own answers; not advice)", "", "Monthly take-home: " + (n("takeHome") === null ? "unknown" : usd(n("takeHome"))), "Monthly spending: " + (n("monthlySpend") === null ? "unknown" : usd(n("monthlySpend"))), "Cash: " + (n("cashSaved") === null ? "unknown" : usd(n("cashSaved"))), "Net worth: " + (x.nw === null ? "unknown" : usd(x.nw)), ""];
    Object.keys(CAPS).forEach(function (c) { t.push(c.toUpperCase()); L.filter(function (y) { return y.m[0] === c; }).forEach(function (y) { t.push("  [" + LBL[y.s] + "] " + y.m[2] + " (" + y.w + ")"); }); });
    var g = J("goals", []); if (g.length) { t.push("", "GOALS"); g.forEach(function (y) { t.push("  " + y.n + ": " + usd(y.saved || 0) + " of " + usd(y.amt) + (y.by ? " by " + y.by : "")); }); }
    return t.join("\n");
  }
  var SEC = [["po-caps", "Your six capacities", "Each is a short list of milestones. Met, not yet, unknown or not applicable, and why.", capsHtml], ["po-moves", "Your next moves", "Built from your answers. Nothing here is a product recommendation.", movesHtml], ["po-inv", "Your inventory", "Enter once; every tool reuses it. Stays on this device.", invHtml], ["po-goals", "Goals", "What you're building toward, with a date.", goalsHtml], ["po-scn", "Compare decisions", "Test a change against your own numbers before you make it.", scnHtml], ["po-snap", "Progress over time", "", snapsHtml], ["po-news", "News that applies to you", "From the weekly update, filtered by your path and answers.", newsHtml], ["po-res", "Official resources and professionals", "Free, government and regulator sources.", resHtml], ["po-brief", "Prepare for a CPA, attorney or adviser", "A plain summary you can copy. It is not sent anywhere.", function () { return "<pre class='po-pre' id='po-pre'>" + esc(briefText()) + "</pre><p><button type='button' class='po-btn ghost' id='b-copy'>Copy</button> <button type='button' class='po-btn ghost' id='b-save'>Save backup file</button></p><p class='po-note' id='b-msg' aria-live='polite'></p>"; }]];
  var DER = ["po-caps", "po-moves", "po-scn", "po-res", "po-brief"];
  function draw(ids) { SEC.forEach(function (s) { if (ids && ids.indexOf(s[0]) < 0) return; var el = document.getElementById(s[0] + "-b"); if (el) el.innerHTML = s[3](); }); var nn = document.getElementById("po-net"); if (nn) nn.innerHTML = netHtml(); }
  root.innerHTML = SEC.map(function (s) { return "<section id='" + s[0] + "' aria-labelledby='" + s[0] + "-h'><h2 id='" + s[0] + "-h'>" + s[1] + "</h2>" + (s[2] ? "<p class='po-note'>" + s[2] + "</p>" : "") + "<div id='" + s[0] + "-b'></div></section>"; }).join("");
  draw();
  // bind inventory to the shared profile (so every tool prefills from, and saves to, the same keys)
  var map = {}; INV.concat(SEL).forEach(function (f) { map["iv-" + f[0]] = f[0]; }); MB.bind(map);
  // action plan import: only when someone opens a link with ?ap=..., and only after they confirm
  try {
    var q = new URLSearchParams(location.search).get("ap"), plan = q && MB.apDecode(q);
    if (plan && plan.act && !MB.actionPlan()) { var d = document.createElement("div"); d.className = "po-card"; d.innerHTML = "<b>Add the action plan from your review?</b><p class='po-note'>" + plan.act.length + " items. It stays on this device.</p><button type='button' class='po-btn' id='ap-add'>Add to my plan</button>"; root.insertBefore(d, root.firstChild); document.getElementById("ap-add").onclick = function () { MB.set("actionPlan", plan); location.href = "my-plan.html"; }; }
  } catch (e) {}
  root.addEventListener("input", function (e) { if (e.target.id && e.target.id.indexOf("iv-") === 0) { MB.set("inv_at", new Date().toISOString()); draw(DER.concat("po-snap")); } });
  root.addEventListener("change", function (e) {
    var t = e.target, d = t.dataset;
    if (d.ms) { var o = J("ms", {}); o[d.ms] = t.value; put("ms", o); draw(["po-caps", "po-moves", "po-brief", "po-res"]); document.querySelector("[data-ms='" + d.ms + "']").focus(); }
    else if (d.ck) { MB.set(d.ck, t.checked ? "1" : ""); MB.set("inv_at", new Date().toISOString()); draw(DER); }
    else if (d.ap !== undefined) { var ap = MB.actionPlan(), dn = MB.apDone(), a = ap.act.filter(function (x) { return x.who === "You"; })[+d.ap]; dn[a.t] = t.checked; MB.set("apDone", dn); draw(["po-caps", "po-brief"]); }
    else if (d.gs !== undefined) { var g = J("goals", []); g[+d.gs].saved = parseFloat(t.value) || 0; put("goals", g); draw(["po-goals", "po-caps", "po-brief"]); }
    else if (d.sc) { var p = d.sc.split("|"), S = J("scn", SC0); S[+p[0]][p[1]] = parseFloat(t.value) || 0; put("scn", S); draw(["po-scn"]); }
  });
  root.addEventListener("click", function (e) {
    var t = e.target, d = t.dataset;
    if (d.gd !== undefined) { var g = J("goals", []); g.splice(+d.gd, 1); put("goals", g); draw(["po-goals", "po-caps", "po-brief"]); }
    if (t.id === "g-add") { var nm = document.getElementById("g-n").value.trim(), am = parseFloat(document.getElementById("g-a").value); if (!nm || !(am > 0)) { document.getElementById("g-n").focus(); return; } var gl = J("goals", []); gl.push({ n: nm, amt: am, by: document.getElementById("g-b").value, saved: 0 }); put("goals", gl); draw(["po-goals", "po-caps", "po-brief"]); }
    if (t.id === "s-save") { var c = {}; var L = all(); Object.keys(CAPS).forEach(function (k) { var tt = tally(L.filter(function (x) { return x.m[0] === k; })); c[k] = [tt.met, tt.unmet, tt.unknown, tt.na]; }); var sn = J("snaps", []); sn.push({ at: new Date().toISOString(), c: c, nw: net().nw, rw: runway() }); put("snaps", sn.slice(-24)); draw(["po-snap", "po-caps"]); }
    if (t.id === "b-copy") { var m = document.getElementById("b-msg"); try { navigator.clipboard.writeText(briefText()).then(function () { m.textContent = "Copied."; }, function () { m.textContent = "Couldn't copy. Select the text above instead."; }); } catch (x) { m.textContent = "Couldn't copy. Select the text above instead."; } }
    if (t.id === "b-save") { try { var bl = new Blob([localStorage.getItem("mb_plan_v1") || "{}"], { type: "application/json" }), a2 = document.createElement("a"); a2.href = URL.createObjectURL(bl); a2.download = "my-plan-backup.json"; a2.click(); } catch (x) { document.getElementById("b-msg").textContent = "Couldn't create the file here."; } }
  });
  window.MBP = { milestones: all, net: net, brief: briefText };
})();
