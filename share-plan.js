// My Plan -> Life Backend share file v1. Local-only export with explicit consent.
// Selected-goal enum and optional-field behavior must be confirmed against the importer before production.
(function shareFileV1() {
  "use strict";
  const TOOLS={stress:"stress-test",moneyplan:"money-plan",debt:"debt-freedom",dime:"dime-calculator",events:"life-events",prep:"prepare",transition:"income-transition",negotiate:"negotiate",independence:"independence-number",retire:"retirement-accounts",business:"business-exposure",leadership:"leadership-risk",checklist:"product-checklist",iul:"iul-explained"};
  const WANT={hurt:"Avoid being hurt by my job, business or financial system",safe:"Keep myself and loved ones safe and comfortable",growing:"Grow my money and reach milestones",protected:"Reduce exposure to losses and creditors",convenient:"Make managing money easier"};
  const str=v=>typeof v==="string"?v.trim():typeof v==="number"&&Number.isFinite(v)?String(v):"";
  const num=v=>{if(v==null||str(v)==="")return null;const n=Number(str(v).replace(/[$,\s]/g,""));return Number.isFinite(n)&&n>=0?n:null;};
  const arr=v=>Array.isArray(v)?v:[];
  const parse=(v,fallback)=>{if(v&&typeof v==="object")return v;try{return JSON.parse(v)||fallback;}catch{return fallback;}};
  const month=v=>/^\d{4}-(0[1-9]|1[0-2])$/.test(str(v))?str(v):"";
  const dateFromYears=(years,at)=>{const y=num(years);if(y===null||!at)return "";const d=new Date(at);if(!Number.isFinite(d.getTime()))return "";d.setUTCMonth(d.getUTCMonth()+Math.round(y*12));return d.toISOString().slice(0,7);};
  function collect(MB,attribution={},fallbackSource="") {
    const get=k=>MB.get(k), R=MB.results()||{};
    const results=Object.keys(TOOLS).filter(k=>R[k]&&str(R[k].headline)).map(k=>({tool:TOOLS[k],summary:str(R[k].headline)}));
    const completed=Object.keys(TOOLS).filter(k=>R[k]).map(k=>TOOLS[k]);
    const earliest=Object.keys(TOOLS).filter(k=>R[k]&&R[k].at).sort((a,b)=>String(R[a].at).localeCompare(String(R[b].at)))[0];
    const entry=Object.values(TOOLS).includes(attribution.entry)?attribution.entry:earliest?TOOLS[earliest]:"my-plan";
    const utm={source:str(attribution.utm?.source)||str(fallbackSource),medium:str(attribution.utm?.medium),campaign:str(attribution.utm?.campaign)};
    const source={site:"micahbryant.netlify.app",entry,toolsCompleted:completed,utm};
    let rows=[["Essentials","essentials","fixed"],["Debt payments","debtPay","debt"],["Protection","protection","fixed"],["Lifestyle","lifestyle","flex"]].map(([l,k,kind])=>({l,a:num(get(k)),k:kind})).filter(x=>x.a!==null);
    const total=num(get("monthlySpend"));
    // Never count the monthly aggregate and its component rows twice.
    if(total!==null&&(rows.length!==4||Math.abs(rows.reduce((s,r)=>s+r.a,0)-total)>.01)) rows=[{l:"Monthly spending (total)",a:total,k:"fixed"}];
    const budget={income:num(get("takeHome")),rows};
    const seen=new Set(), goals=[];
    const addGoal=(id,name,target,saved,date,why="",monthly=null,rate=0,path="",help="",stage="")=>{
      if(!str(name)||!str(id)||seen.has(str(id)))return;
      seen.add(str(id));goals.push({id:str(id),name:str(name),why:str(why),target:num(target),saved:num(saved),monthly:num(monthly),date:month(date),rate:num(rate),path:str(path),help:str(help),stage:str(stage)});
    };
    arr(parse(get("goals"),[])).forEach(g=>{if(g&&typeof g==="object")addGoal(g.id,g.n,g.amt,g.saved,g.by,g.why,g.monthly,0,g.path,g.help,g.stage);});
    // The goal calculator's `base` is total available margin, not a committed contribution.
    if(R.moneyplan)for(let i=1;i<=3;i++){
      const p="g"+i, name=get(p+"n"),target=num(get(p+"a"));
      if(str(name)&&target>0)addGoal("money-plan-"+i,name,target,get(p+"s"),dateFromYears(get(p+"y"),R.moneyplan.at));
    }
    const debts=arr(parse(get("debts"),[])).filter(d=>d&&str(d.name)&&num(d.bal)!==null).map(d=>({name:str(d.name),balance:num(d.bal),rate:num(d.rate),minimum:num(d.min),type:""}));
    const assets=[["Cash and emergency savings","cashSaved","liquid"],["Investments outside retirement","inv_invest","growth"],["Retirement accounts","inv_retire","growth"],["Home equity","inv_equity","growth"],["Other assets","inv_other",""]].map(([name,k,bucket])=>({name,value:num(get(k)),bucket})).filter(x=>x.value!==null);
    const coverage=[["Individual life","ownLife","personal"],["Group life","workLife","employer"]].map(([type,k,source])=>({type,amount:num(get(k)),source})).filter(x=>x.amount>0);
    const events=parse(get("lifeEvents"),{}),changes=R.events?arr(events.sel).filter(x=>typeof x==="string").map(k=>({type:k,date:dateFromYears(num(events.mo?.[k])===null?null:num(events.mo[k])/12,R.events.at),note:""})):[];
    const person={name:str(get("c_name"))||str(get("fullName")),email:str(get("c_email")),phone:str(get("c_phone")),age:num(get("age")),state:"",environment:"",industry:"",company:"",household:{partner:null,dependents:num(get("kidsCount"))},contactPrefs:{channel:"",bestTime:"",pause:false}};
    return {source,person,budget,goals,debts,assets,coverage,results,changes};
  }
  function build(snapshot,choices,now=new Date().toISOString()){
    if(!choices||choices.consent!==true)throw Error("Consent is required.");
    const scope=choices.scope;
    if(scope!=="whole"&&scope!=="goals")throw Error("Choose what to share.");
    const p=choices.person||{}, name=str(p.name),email=str(p.email),phone=str(p.phone);
    if(!name||(!email&&!phone))throw Error("Enter your name and at least one contact detail.");
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error("Enter a valid email or leave it blank.");
    const ids=new Set(arr(choices.goalIds).map(str));
    const goals=arr(snapshot.goals).filter(g=>scope==="whole"||ids.has(str(g.id))).map(g=>{
      const e=choices.goalEdits?.[g.id]||{};
      return {id:str(g.id),name:str(g.name),why:str(e.why??g.why),target:num(g.target),saved:num(g.saved),monthly:num(e.monthly??g.monthly),date:month(e.date??g.date),rate:0,path:str(e.path??g.path),help:str(e.help??g.help),stage:str(e.stage??g.stage)};
    });
    if(scope==="goals"&&!goals.length)throw Error("Select at least one goal.");
    const src=snapshot.source||{};
    const person={name,email,phone,contactPrefs:{channel:str(p.contactPrefs?.channel),bestTime:str(p.contactPrefs?.bestTime),pause:p.contactPrefs?.pause===true}};
    const source={site:"micahbryant.netlify.app",entry:scope==="whole"?str(src.entry)||"my-plan":"my-plan",toolsCompleted:scope==="whole"?arr(src.toolsCompleted).filter(x=>Object.values(TOOLS).includes(x)):[],utm:scope==="whole"?{source:str(src.utm?.source),medium:str(src.utm?.medium),campaign:str(src.utm?.campaign)}:{source:"",medium:"",campaign:""}};
    const out={format:"lifebackend.share",version:1,exportedAt:now,source,person,consent:{scope,goalIds:scope==="goals"?goals.map(g=>g.id):[],grantedAt:now,sharedWith:"Micah Bryant"}};
    if(scope==="whole"){
      Object.assign(person,{age:num(p.age),state:str(p.state),environment:str(p.environment),industry:str(p.industry),company:str(p.company),household:{partner:typeof p.household?.partner==="boolean"?p.household.partner:null,dependents:num(p.household?.dependents)}});
      const ranked=arr(choices.wants).filter(k=>Object.prototype.hasOwnProperty.call(WANT,k));
      out.wants=[...new Set(ranked)];
      out.budget={income:num(snapshot.budget?.income),rows:arr(snapshot.budget?.rows).filter(r=>num(r.a)!==null).map(r=>({l:str(r.l),a:num(r.a),k:str(r.k)}))};
      out.debts=arr(snapshot.debts).map((d,i)=>({name:str(d.name),balance:num(d.balance),rate:num(d.rate),minimum:num(d.minimum),type:str(choices.debtTypes?.[i]||d.type)}));
      out.assets=arr(snapshot.assets).map(d=>({name:str(d.name),value:num(d.value),bucket:str(d.bucket)}));
      out.coverage=arr(snapshot.coverage).map(d=>({type:str(d.type),amount:num(d.amount),source:str(d.source)}));
      out.results=arr(snapshot.results).filter(r=>Object.values(TOOLS).includes(r.tool)).map(r=>({tool:str(r.tool),summary:str(r.summary)}));
      out.matters=arr(choices.matters).filter(m=>str(m.words)).map(m=>({cat:str(m.cat),words:str(m.words)}));
      out.changes=arr(snapshot.changes).concat(arr(choices.changes)).filter(c=>str(c.type)).map(c=>({type:str(c.type),date:month(c.date),note:str(c.note)}));
      out.notes=str(choices.notes);
    }
    out.goals=goals;
    return out;
  }
  function mount(root,MB,attribution,source){
    const $=s=>root.querySelector(s), q=s=>Array.from(root.querySelectorAll(s));
    const S=collect(MB,attribution,source);
    root.innerHTML=`<div class="po-card"><h2>Send to Micah</h2><p>Share a prepared plan before your conversation. You choose what is included, review the exact file, and download it. Nothing is sent automatically.</p>
    <form id="mbs-form"><fieldset><legend>What would you like to share?</legend><label><input type="radio" name="scope" value="whole"> My full plan (the fields shown in the preview)</label><br><label><input type="radio" name="scope" value="goals"> Only selected goals and my contact details</label></fieldset>
    <div class="gc-grid"><label>Name <input name="name" autocomplete="name" required></label><label>Email <input name="email" type="email" autocomplete="email"></label><label>Phone <input name="phone" type="tel" autocomplete="tel"></label><label>Preferred contact <select name="channel"><option value="">Not specified</option><option value="email">Email</option><option value="phone">Phone</option><option value="text">Text</option></select></label><label>Best time <input name="bestTime"></label><label><input name="pause" type="checkbox"> Please do not contact me for now</label></div>
    <div id="mbs-whole" hidden><details><summary>Optional profile and priorities</summary><div class="gc-grid"><label>Age <input name="age" type="number" min="0" max="120"></label><label>State (two letters) <input name="state" maxlength="2"></label><label>Environment <select name="environment"><option value="">Not specified</option><option value="individual">Individual</option><option value="family">Family</option><option value="business">Business</option></select></label><label>Industry <input name="industry"></label><label>Company <input name="company"></label><label>Partner <select name="partner"><option value="">Not specified</option><option value="yes">Yes</option><option value="no">No</option></select></label><label>Dependents <input name="dependents" type="number" min="0" step="1"></label></div><p>Rank what matters to you (1 = highest priority). Leave blank if you prefer.</p><div id="mbs-wants" class="gc-grid"></div></details>
    <details><summary>Optional context for Micah</summary><label>What matters to you <textarea name="matters" rows="2"></textarea></label><label>Upcoming life change <input name="changeType"></label><label>When <input name="changeDate" type="month"></label><label>What is changing <textarea name="changeNote" rows="2"></textarea></label><label>Anything else you want to share <textarea name="notes" rows="3"></textarea></label><p class="fine">Do not enter Social Security numbers, bank account details or medical records. Private journal entries are never included.</p></details>
    <details id="mbs-debts" hidden><summary>Confirm debt types (optional)</summary><div id="mbs-debtrows"></div></details></div>
    <div id="mbs-goals"></div><button type="submit" class="btn">Preview my share file</button></form>
    <div id="mbs-review" hidden><h3>Review exactly what will be shared</h3><p class="fine">Unknown amounts remain blank or null. Check the figures and goal commitments; these are your estimates, not verified financial advice. The downloaded JSON contains personal financial information in plain text. Use a secure agreed channel to give it to Micah. Do not post it publicly.</p><pre id="mbs-preview" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto"></pre><label><input id="mbs-consent" type="checkbox"> I agree to share this specific information with Micah Bryant for review. This is optional and not consent to unrelated marketing.</label><div class="gc-act"><button type="button" id="mbs-download" class="btn" disabled>Download share file</button><a href="book.html">Book a review</a></div></div><p id="mbs-msg" role="status" aria-live="polite" class="fine"></p></div>`;
    const form=$("#mbs-form"),F=form.elements;
    for(const k of ["name","email","phone","age","state","industry","company"]) F[k].value=S.person[k]??"";
    F.dependents.value=S.person.household.dependents??"";
    function label(parent,caption,tag,props={}){
      const l=document.createElement("label");l.textContent=caption+" ";const e=document.createElement(tag);
      Object.assign(e,props);l.append(e);parent.append(l);return e;
    }
    function option(select,value,caption){const e=document.createElement("option");e.value=value;e.textContent=caption;select.append(e);}
    const priorities=Object.entries(WANT).map(([k,v])=>{const s=label($("#mbs-wants"),v,"select",{name:"want-"+k});option(s,"","Not ranked");for(let i=1;i<=5;i++)option(s,String(i),String(i));return [k,s];});
    const debtTypes=S.debts.map(d=>{const s=label($("#mbs-debtrows"),d.name,"select");option(s,"","Unknown");option(s,"secured","Secured");option(s,"unsecured","Unsecured");return s;});$("#mbs-debts").hidden=!debtTypes.length;
    const goalInputs=S.goals.map(g=>{
      const card=document.createElement("fieldset");card.className="po-card";
      const heading=document.createElement("legend");heading.textContent=g.name;card.append(heading);
      const c=label(card,"Include this goal","input",{type:"checkbox",checked:false});c.className="mbs-pick";
      const note=document.createElement("p");note.className="fine";note.textContent=`Target: ${g.target===null?"not entered":"$"+g.target.toLocaleString("en-US")} · Saved: ${g.saved===null?"not entered":"$"+g.saved.toLocaleString("en-US")}`;card.append(note);
      const why=label(card,"Why it matters","textarea",{rows:2,value:g.why});
      const monthly=label(card,"Amount actually committed per month ($)","input",{type:"number",min:"0",step:"0.01",value:g.monthly??""});
      const date=label(card,"Target month","input",{type:"month",value:g.date});
      const path=label(card,"Funding path","select");[["","Not decided"],["surplus","Monthly surplus"],["credit","Credit or financing"],["assets","Existing assets"],["collective","Collective resources"],["professional","Professional assistance"]].forEach(x=>option(path,...x));path.value=g.path;
      const help=label(card,"Help wanted","input",{value:g.help});
      const stage=label(card,"Stage","select");[["","Not decided"],["Build","Build"],["Protect","Protect"],["Deploy","Deploy"],["Preserve","Preserve"]].forEach(x=>option(stage,...x));stage.value=g.stage;
      $("#mbs-goals").append(card);
      return {g,card,c,why,monthly,date,path,help,stage};
    });
    let frozen=null;
    const msg=t=>$("#mbs-msg").textContent=t;
    const invalidate=()=>{frozen=null;$("#mbs-review").hidden=true;$("#mbs-consent").checked=false;$("#mbs-download").disabled=true;};
    const mode=()=>{const scope=F.scope.value;$("#mbs-whole").hidden=scope!=="whole";goalInputs.forEach(x=>{x.c.disabled=scope!=="goals";x.c.parentNode.hidden=scope!=="goals";});$("#mbs-goals").hidden=!scope||!goalInputs.length;};
    form.addEventListener("input",()=>{invalidate();msg("");mode();});form.addEventListener("change",()=>{invalidate();mode();});mode();
    function choices(){
      const ranked=priorities.filter(x=>x[1].value).map(x=>[x[0],Number(x[1].value)]);
      if(F.scope.value==="whole"&&new Set(ranked.map(x=>x[1])).size!==ranked.length)throw Error("Give each ranked priority a different number.");
      return {scope:F.scope.value,consent:true,person:{name:F.name.value,email:F.email.value,phone:F.phone.value,age:F.age.value,state:F.state.value.toUpperCase(),environment:F.environment.value,industry:F.industry.value,company:F.company.value,household:{partner:F.partner.value===""?null:F.partner.value==="yes",dependents:F.dependents.value},contactPrefs:{channel:F.channel.value,bestTime:F.bestTime.value,pause:F.pause.checked}},wants:ranked.sort((a,b)=>a[1]-b[1]).map(x=>x[0]),goalIds:goalInputs.filter(x=>x.c.checked).map(x=>x.g.id),goalEdits:Object.fromEntries(goalInputs.map(x=>[x.g.id,{why:x.why.value,monthly:x.monthly.value,date:x.date.value,path:x.path.value,help:x.help.value,stage:x.stage.value}])),debtTypes:debtTypes.map(x=>x.value),matters:F.matters.value?[{cat:"",words:F.matters.value}]:[],changes:F.changeType.value?[{type:F.changeType.value,date:F.changeDate.value,note:F.changeNote.value}]:[],notes:F.notes.value};
    }
    form.addEventListener("submit",e=>{e.preventDefault();invalidate();try{
      frozen=choices();const preview=build(S,frozen,"<timestamp added when you download>");$("#mbs-preview").textContent=JSON.stringify(preview,null,2);$("#mbs-review").hidden=false;msg("Review the file, then confirm whether you want to share it.");
    }catch(err){msg(err.message);}});
    $("#mbs-consent").addEventListener("change",()=>{$("#mbs-download").disabled=!frozen||!$("#mbs-consent").checked;});
    $("#mbs-download").addEventListener("click",()=>{if(!frozen||!$("#mbs-consent").checked)return;try{
      const file=build(S,frozen);const json=JSON.stringify(file,null,2);$("#mbs-preview").textContent=json;
      const url=URL.createObjectURL(new Blob([json+"\n"],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="my-plan-for-micah.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);msg("Downloaded. Nothing was sent. Share the file with Micah through your agreed secure channel.");
      $("#mbs-consent").checked=false;$("#mbs-download").disabled=true;
    }catch(err){msg(err.message);}});
  }
  const api={collect,build,mount};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else if(typeof window!=="undefined"){
    window.MBShare=api;
    const root=document.getElementById("share-plan");
    if(root&&window.MB){let a={};try{a=JSON.parse(sessionStorage.getItem("mb_share_source")||"{}")||{};}catch{}mount(root,window.MB,a,window.MB_SOURCE);}
  }
  return api;
})();
