// My Plan -> Life Backend share file v1. Local-only export with explicit consent.
// Implements the provided v1 field specification; data stays in the browser.
(function shareFileV1() {
  "use strict";
  const TOOLS={stress:"stress-test",moneyplan:"money-plan",debt:"debt-freedom",dime:"dime-calculator",events:"life-events",prep:"prepare",transition:"income-transition",negotiate:"negotiate",independence:"independence-number",retire:"retirement-accounts",business:"business-exposure",leadership:"leadership-risk",checklist:"product-checklist",iul:"iul-explained"};
  const WANT={hurt:"Avoid being hurt by my job, business or financial system",safe:"Keep myself and loved ones safe and comfortable",growing:"Grow my money and reach milestones",protected:"Reduce exposure to losses and creditors",convenient:"Make managing money easier"};
  const str=v=>typeof v==="string"?v.trim():typeof v==="number"&&Number.isFinite(v)?String(v):"";
  const num=v=>{if(v==null||str(v)==="")return null;const n=Number(str(v).replace(/[$,\s]/g,""));return Number.isFinite(n)&&n>=0?n:null;};
  const arr=v=>Array.isArray(v)?v:[];
  const parse=(v,fallback)=>{if(v&&typeof v==="object")return v;try{return JSON.parse(v)||fallback;}catch{return fallback;}};
  const month=v=>/^\d{4}-(0[1-9]|1[0-2])$/.test(str(v))?str(v):"";
  const dateFromYears=(years,at)=>{const y=num(years);if(y===null||!at)return "";const d=new Date(at);if(!Number.isFinite(d.getTime()))return "";d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+Math.round(y*12));return d.toISOString().slice(0,7);};
  function collect(MB,attribution={},fallbackSource="") {
    const get=k=>MB.get(k), R=MB.results()||{};
    const results=Object.keys(TOOLS).filter(k=>R[k]&&str(R[k].headline)).map(k=>({tool:TOOLS[k],summary:str(R[k].headline)}));
    const completed=Object.keys(TOOLS).filter(k=>R[k]).map(k=>TOOLS[k]);
    const earliest=Object.keys(TOOLS).filter(k=>R[k]&&R[k].at).sort((a,b)=>String(R[a].at).localeCompare(String(R[b].at)))[0];
    const entry=(/^(invest-path:(ret|near|self|buy|own|rent)|invest-path|goal-hub|my-plan)$/.test(str(attribution.entry))||Object.values(TOOLS).includes(attribution.entry)||attribution.entry==="opportunities")&&!(attribution.entry==="my-plan"&&earliest)?attribution.entry:earliest?TOOLS[earliest]:"my-plan";
    const utm={source:str(attribution.utm?.source)||(!fallbackSource||fallbackSource==="WEBSITE"||Object.values(TOOLS).includes(str(fallbackSource).toLowerCase())?"":str(fallbackSource)),medium:str(attribution.utm?.medium),campaign:str(attribution.utm?.campaign)};
    const source={site:"micahbryant.netlify.app",entry,toolsCompleted:completed,utm};
    let rows=[["Essentials","essentials","fixed"],["Debt payments","debtPay","debt"],["Protection","protection","fixed"],["Lifestyle","lifestyle","flex"]].map(([l,k,kind])=>({l,a:num(get(k)),k:kind})).filter(x=>x.a!==null);
    const total=num(get("monthlySpend"));
    // Never count the monthly aggregate and its component rows twice.
    if(total!==null&&(rows.length!==4||Math.abs(rows.reduce((s,r)=>s+r.a,0)-total)>.01)) rows=[{l:"Monthly spending (total)",a:total,k:"fixed"}];
    const budget={income:num(get("takeHome")),rows};
    const seen=new Set(), goals=[];
    const addGoal=(id,name,target,saved,date,why="",monthly=null,rate=null,path="",help="",stage="")=>{
      if(!str(name)||!str(id)||seen.has(str(id)))return;
      seen.add(str(id));goals.push({id:str(id),name:str(name),why:str(why),target:num(target),saved:num(saved),monthly:num(monthly),date:month(date),rate:num(rate),path:str(path),help:str(help),stage:str(stage)});
    };
    arr(parse(get("goals"),[])).forEach(g=>{if(g&&typeof g==="object")addGoal(g.id,g.n,g.amt,g.saved,g.by,g.why,g.monthly,g.src==="goal-calc"?0:g.rate,g.path,g.help,g.stage);});
    // The goal calculator's `base` is total available margin, not a committed contribution.
    if(R.moneyplan)for(let i=1;i<=3;i++){
      const p="g"+i, name=get(p+"n"),target=num(get(p+"a"));
      if(str(name)&&target>0)addGoal("money-plan-"+i,name,target,get(p+"s"),dateFromYears(get(p+"y"),R.moneyplan.at));
    }
    if(R.independence&&!goals.some(g=>/financial independence/i.test(g.name)))addGoal("independence-number","Financial independence",get("indepNumber"),get("longSaved"),dateFromYears(get("indepYears"),R.independence.at));
    if(R.transition&&num(R.transition.goal)>0)addGoal("income-transition","Reach $"+num(R.transition.goal).toLocaleString("en-US")+" per month in income",null,null,dateFromYears(get("transitionYears"),R.transition.at));
    const journey=get("journey")||str(attribution.entry).split(":")[1];
    if(journey==="buy"||journey==="rent"){const n=journey==="buy"?"Buy a home":"Own rental property";if(!goals.some(g=>journey==="buy"?/home|house|down payment/i.test(g.name):/rental/i.test(g.name)))addGoal("invest-path-"+journey,n,null,null,"");}
    const debts=arr(parse(get("debts"),[])).filter(d=>d&&str(d.name)&&num(d.bal)!==null).map(d=>({name:str(d.name),balance:num(d.bal),rate:num(d.rate),minimum:num(d.min),type:""}));
    const assets=[["Cash and emergency savings","cashSaved","liquid"],["Investments outside retirement","inv_invest","growth"],["Retirement accounts","inv_retire","growth"],["Home equity","inv_equity","growth"],["Other assets","inv_other",""]].map(([name,k,bucket])=>({name,value:num(get(k)),bucket})).filter(x=>x.value!==null);
    // Retirement checkup balances are a fallback, not additions to an entered total.
    if(R.retire&&num(get("inv_retire"))===null){const old=num(get("rOldBal")),ira=num(get("rIra"));if(old!==null)assets.push({name:"Old employer retirement accounts",value:old,bucket:"growth"});if(ira!==null)assets.push({name:"IRA balance",value:ira,bucket:"growth"});}
    const coverage=[["Individual life","ownLife","individual"],["Group life","workLife","employer"]].map(([type,k,source])=>({type,amount:num(get(k)),source})).filter(x=>x.amount>0);
    const eventTypes={married:["family","Getting married"],baby:["family","Having a baby"],buyhome:["financing","Buying a home"],rent:["move","Renting or moving"],newjob:["job","New job or raise"],jobloss:["job","Losing a job or income"],business:["business","Starting a business"],college:["family","Child heading to college"],parent:["family","Caring for a parent"],retire:["job","Nearing retirement"],windfall:["other","Windfall or inheritance"]};
    const events=parse(get("lifeEvents"),{}),changes=R.events?arr(events.sel).filter(k=>Object.hasOwn(eventTypes,k)).map(k=>({type:eventTypes[k][0],date:dateFromYears(num(events.mo?.[k])===null?null:num(events.mo[k])/12,R.events.at),note:eventTypes[k][1]})):[];
    const person={name:str(get("c_name"))||str(get("fullName")),email:str(get("c_email")),phone:str(get("c_phone")),age:num(get("age")),state:"",environment:(R.business||R.leadership||(R.transition&&["business","indie","owner"].includes(get("tMove"))))?"business":"",industry:"",company:"",household:{partner:null,dependents:num(get("kidsCount"))},contactPrefs:{channel:"",bestTime:"",pause:false}};
    return {source,person,budget,goals,debts,assets,coverage,results,changes};
  }
  function build(snapshot,choices,now=new Date().toISOString(),grantedAt=now){
    if(!choices||choices.consent!==true)throw Error("Consent is required.");
    const scope=choices.scope;
    if(scope!=="whole"&&scope!=="goals")throw Error("Choose what to share.");
    const p=choices.person||{}, name=str(p.name),email=str(p.email),phone=str(p.phone);
    if(!name)throw Error("Enter your full name.");
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error("Enter a valid email or leave it blank.");
    const ids=new Set(arr(choices.goalIds).map(str));
    const goals=arr(snapshot.goals).filter(g=>scope==="whole"||ids.has(str(g.id))).map(g=>{
      const e=choices.goalEdits?.[g.id]||{};
      return {id:str(g.id),name:str(g.name),why:str(e.why??g.why),target:num(g.target),saved:num(g.saved),monthly:num(e.monthly??g.monthly),date:month(e.date??g.date),rate:num(g.rate),path:["surplus","credit","assets","collective","pro"].includes(e.path??g.path)?(e.path??g.path):"",help:str(e.help??g.help),stage:["Build","Protect","Deploy","Preserve"].includes(e.stage??g.stage)?(e.stage??g.stage):""};
    });
    if(scope==="goals"&&!goals.length)throw Error("Select at least one goal.");
    const src=snapshot.source||{};
    const person={name,email,phone,contactPrefs:{channel:["text","call","email"].includes(p.contactPrefs?.channel)?p.contactPrefs.channel:"",bestTime:str(p.contactPrefs?.bestTime),pause:p.contactPrefs?.pause===true}};
    const source={site:"micahbryant.netlify.app",entry:str(src.entry)||"my-plan",toolsCompleted:scope==="whole"?arr(src.toolsCompleted).filter(x=>Object.values(TOOLS).includes(x)):[],utm:{source:str(src.utm?.source),medium:str(src.utm?.medium),campaign:str(src.utm?.campaign)}};
    const out={format:"lifebackend.share",version:1,exportedAt:now,source,person,consent:{scope,goalIds:scope==="goals"?goals.map(g=>g.id):[],grantedAt,sharedWith:"Micah Bryant"}};
    if(scope==="whole"){
      Object.assign(person,{age:num(p.age),state:/^[A-Z]{2}$/.test(str(p.state).toUpperCase())?str(p.state).toUpperCase():"",environment:["individual","friends_family","business"].includes(p.environment)?p.environment:"",industry:str(p.industry),company:str(p.company),household:{partner:typeof p.household?.partner==="boolean"?p.household.partner:null,dependents:num(p.household?.dependents)}});
      const ranked=arr(choices.wants).filter(k=>Object.prototype.hasOwnProperty.call(WANT,k));
      out.wants=[...new Set(ranked)];
      out.budget={income:num(snapshot.budget?.income),rows:arr(snapshot.budget?.rows).filter(r=>num(r.a)!==null).map(r=>({l:str(r.l),a:num(r.a),k:str(r.k)}))};
      out.debts=arr(snapshot.debts).map((d,i)=>({name:str(d.name),balance:num(d.balance),rate:num(d.rate),minimum:num(d.minimum),type:["secured","unsecured"].includes(choices.debtTypes?.[i]||d.type)?(choices.debtTypes?.[i]||d.type):""}));
      out.assets=arr(snapshot.assets).map(d=>({name:str(d.name),value:num(d.value),bucket:str(d.bucket)}));
      out.coverage=arr(snapshot.coverage).map(d=>({type:str(d.type),amount:num(d.amount),source:str(d.source)}));
      out.results=arr(snapshot.results).filter(r=>Object.values(TOOLS).includes(r.tool)).map(r=>({tool:str(r.tool),summary:str(r.summary)}));
      out.matters=arr(choices.matters).filter(m=>str(m.words)).map(m=>({cat:str(m.cat),words:str(m.words)}));
      out.changes=arr(snapshot.changes).concat(arr(choices.changes)).filter(c=>str(c.type)).map(c=>({type:str(c.type),date:month(c.date),note:str(c.note)}));
      out.notes=str(choices.notes);
    }
    // The importer permits optional context for selected goals, but do not
    // disclose unrelated details unless the visitor explicitly enters them.
    if(scope==="goals"){out.wants=arr(choices.wants).filter(k=>Object.hasOwn(WANT,k));out.matters=arr(choices.matters).filter(m=>str(m.words)).map(m=>({cat:str(m.cat),words:str(m.words)}));out.changes=arr(choices.changes).filter(c=>str(c.type)).map(c=>({type:str(c.type),date:month(c.date),note:str(c.note)}));}
    out.goals=goals;
    // Unknown optional values are omitted, never turned into a zero.
    function clean(x){if(Array.isArray(x))return x.map(clean);if(x&&typeof x==="object"){const y={};for(const [k,v] of Object.entries(x))if(v!==null&&v!==undefined&&v!=="")y[k]=clean(v);return y;}return x;}
    return clean(out);
  }
  function mount(root,MB,attribution,source){
    const $=s=>root.querySelector(s), q=s=>Array.from(root.querySelectorAll(s));
    let S=collect(MB,attribution,source);
    root.innerHTML=`<div class="po-card"><h2>Send to Micah</h2><p>Share a prepared plan before your conversation. You choose what is included, review the exact file, and download it. Nothing is sent automatically.</p>
    <form id="mbs-form"><fieldset><legend>What would you like to share?</legend><label><input type="radio" name="scope" value="whole" checked> My full plan (the fields shown in the preview)</label><br><label><input type="radio" name="scope" value="goals"> Only selected goals and my contact details</label></fieldset>
    <div class="gc-grid"><label>Name <input name="name" autocomplete="name" required></label><label>Email <input name="email" type="email" autocomplete="email"></label><label>Phone <input name="phone" type="tel" autocomplete="tel"></label><label>Preferred contact <select name="channel"><option value="">Not specified</option><option value="email">Email</option><option value="call">Call</option><option value="text">Text</option></select></label><label>Best time <input name="bestTime"></label><label><input name="pause" type="checkbox"> Please do not contact me for now</label></div>
    <div id="mbs-whole" hidden><details><summary>Optional profile and priorities</summary><div class="gc-grid"><label>Age <input name="age" type="number" min="0" max="120"></label><label>State (two letters) <input name="state" maxlength="2"></label><label>Environment <select name="environment"><option value="">Not specified</option><option value="individual">Individual</option><option value="friends_family">Friends and family</option><option value="business">Business</option></select></label><label>Industry <input name="industry"></label><label>Company <input name="company"></label><label>Partner <select name="partner"><option value="">Not specified</option><option value="yes">Yes</option><option value="no">No</option></select></label><label>Dependents <input name="dependents" type="number" min="0" step="1"></label></div><p>Rank what matters to you (1 = highest priority). Leave blank if you prefer.</p><div id="mbs-wants" class="gc-grid"></div></details>
    <details><summary>Optional context for Micah</summary><label>What matters to you <textarea name="matters" rows="2"></textarea></label><label>Upcoming life change <select name="changeType"><option value="">Not specified</option><option value="job">Job</option><option value="family">Family</option><option value="business">Business</option><option value="financing">Financing</option><option value="move">Move</option><option value="other">Other</option></select></label><label>When <input name="changeDate" type="month"></label><label>What is changing <textarea name="changeNote" rows="2"></textarea></label><label>Anything else you want to share <textarea name="notes" rows="3"></textarea></label><p class="fine">Do not enter Social Security numbers, bank account details or medical records. Private journal entries are never included.</p></details>
    <details id="mbs-debts" hidden><summary>Confirm debt types (optional)</summary><div id="mbs-debtrows"></div></details></div>
    <div id="mbs-goals"></div><button type="submit" class="btn">Preview my share file</button></form>
    <div id="mbs-review" hidden><h3>Review exactly what will be shared</h3><p class="fine">Unknown amounts are omitted. Check the figures and goal commitments; these are your estimates, not verified financial advice. The downloaded JSON contains personal financial information in plain text. Use a secure agreed channel to give it to Micah. Do not post it publicly.</p><pre id="mbs-preview" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto"></pre><label><input id="mbs-consent" type="checkbox"> I agree to share this specific information with Micah Bryant for review. This is optional and not consent to unrelated marketing.</label><div class="gc-act"><button type="button" id="mbs-download" class="btn" disabled>Download share file</button></div></div><div id="mbs-next" hidden><h3>Next steps</h3><p>Attach the downloaded file in your email app only if you are comfortable sharing it that way. If you prefer, arrange a secure transfer with Micah.</p><div class="gc-act"><a id="mbs-email" class="btn ghost">Email it to Micah</a><a id="mbs-book" class="btn" href="book.html">Book a review</a></div><p id="mbs-emailnote" class="fine"></p></div><p id="mbs-msg" role="status" aria-live="polite" class="fine"></p></div>`;
    const form=$("#mbs-form"),F=form.elements;
    for(const k of ["name","email","phone","age","state","industry","company","environment"]) F[k].value=S.person[k]??"";
    F.dependents.value=S.person.household.dependents??"";
    function label(parent,caption,tag,props={}){
      const l=document.createElement("label");l.textContent=caption+" ";const e=document.createElement(tag);
      Object.assign(e,props);l.append(e);parent.append(l);return e;
    }
    function option(select,value,caption){const e=document.createElement("option");e.value=value;e.textContent=caption;select.append(e);}
    const priorities=Object.entries(WANT).map(([k,v])=>{const s=label($("#mbs-wants"),v,"select",{name:"want-"+k});option(s,"","Not ranked");for(let i=1;i<=5;i++)option(s,String(i),String(i));return [k,s];});
    function renderDebts(){
      $("#mbs-debtrows").replaceChildren();
      $("#mbs-debts").hidden=!S.debts.length;
      return S.debts.map(d=>{
        const s=label($("#mbs-debtrows"),d.name,"select");
        option(s,"","Unknown");option(s,"secured","Secured");option(s,"unsecured","Unsecured");
        return s;
      });
    }
    let debtTypes=renderDebts();
    function renderGoal(g){
      const card=document.createElement("fieldset");card.className="po-card";
      const heading=document.createElement("legend");heading.textContent=g.name;card.append(heading);
      const c=label(card,"Include this goal","input",{type:"checkbox",checked:false});c.className="mbs-pick";
      const note=document.createElement("p");note.className="fine";note.textContent=`Target: ${g.target===null?"not entered":"$"+g.target.toLocaleString("en-US")} · Saved: ${g.saved===null?"not entered":"$"+g.saved.toLocaleString("en-US")}`;card.append(note);
      const details=document.createElement("details"), summary=document.createElement("summary");summary.textContent="Add or confirm goal details";details.append(summary);card.append(details);
      const why=label(details,"Why it matters","textarea",{rows:2,value:g.why});
      const monthly=label(details,"Amount actually committed per month ($)","input",{type:"number",min:"0",step:"0.01",value:g.monthly??""});
      const date=label(details,"Target month","input",{type:"month",value:g.date});
      const path=label(details,"Funding path","select");[["","Not decided"],["surplus","Monthly surplus"],["credit","Credit or financing"],["assets","Existing assets"],["collective","Collective resources"],["pro","Professional assistance"]].forEach(x=>option(path,...x));path.value=g.path;
      const help=label(details,"Help wanted","input",{value:g.help});
      const stage=label(details,"Stage","select");[["","Not decided"],["Build","Build"],["Protect","Protect"],["Deploy","Deploy"],["Preserve","Preserve"]].forEach(x=>option(stage,...x));stage.value=g.stage;
      $("#mbs-goals").append(card);
      return {g,card,c,why,monthly,date,path,help,stage,details};
    }
    let goalInputs=S.goals.map(renderGoal);
    let frozen=null,grantedAt="";
    const msg=t=>$("#mbs-msg").textContent=t;
    const invalidate=()=>{frozen=null;grantedAt="";$("#mbs-next").hidden=true;$("#mbs-review").hidden=true;$("#mbs-consent").checked=false;$("#mbs-download").disabled=true;};
    const mode=()=>{const scope=F.scope.value;$("#mbs-whole").hidden=scope!=="whole";goalInputs.forEach(x=>{x.c.disabled=scope!=="goals";x.c.parentNode.hidden=scope!=="goals";});$("#mbs-goals").hidden=!scope||!goalInputs.length;};
    form.addEventListener("input",()=>{invalidate();msg("");mode();});form.addEventListener("change",()=>{invalidate();mode();});mode();
    // The share form can open from a tool before the visitor adds a goal.
    // Keep drafts by ID, never by position, and require a new review after edits.
    function syncPlan(){
      const next=collect(MB,attribution,source);
      if(JSON.stringify(next)===JSON.stringify(S))return false;
      invalidate();
      $("#mbs-preview").textContent="";
      const old=S;
      S=next;
      if(JSON.stringify(old.debts)!==JSON.stringify(S.debts))debtTypes=renderDebts();
      if(JSON.stringify(old.goals)!==JSON.stringify(S.goals)){
        const prior=new Map(goalInputs.map(x=>[x.g.id,x]));
        $("#mbs-goals").replaceChildren();
        goalInputs=S.goals.map(g=>{
          const item=renderGoal(g), prev=prior.get(g.id);
          if(prev && prev.g.name===g.name){
            item.c.checked=prev.c.checked;
            item.details.open=prev.details.open;
            for(const k of ["why","monthly","date","path","help","stage"]){
              if(prev.g[k]===g[k])item[k].value=prev[k].value;
            }
          }
          return item;
        });
      }
      mode();
      msg("Your plan changed. Preview the updated information before downloading.");
      return true;
    }
    document.addEventListener("mb:plan-changed",syncPlan);
    function choices(){
      const ranked=priorities.filter(x=>x[1].value).map(x=>[x[0],Number(x[1].value)]);
      if(F.scope.value==="whole"&&new Set(ranked.map(x=>x[1])).size!==ranked.length)throw Error("Give each ranked priority a different number.");
      return {scope:F.scope.value,consent:true,person:{name:F.name.value,email:F.email.value,phone:F.phone.value,age:F.age.value,state:F.state.value.toUpperCase(),environment:F.environment.value,industry:F.industry.value,company:F.company.value,household:{partner:F.partner.value===""?null:F.partner.value==="yes",dependents:F.dependents.value},contactPrefs:{channel:F.channel.value,bestTime:F.bestTime.value,pause:F.pause.checked}},wants:F.scope.value==="whole"?ranked.sort((a,b)=>a[1]-b[1]).map(x=>x[0]):[],goalIds:goalInputs.filter(x=>x.c.checked).map(x=>x.g.id),goalEdits:Object.fromEntries(goalInputs.map(x=>[x.g.id,{why:x.why.value,monthly:x.monthly.value,date:x.date.value,path:x.path.value,help:x.help.value,stage:x.stage.value}])),debtTypes:debtTypes.map(x=>x.value),matters:F.scope.value==="whole"&&F.matters.value?[{cat:"",words:F.matters.value}]:[],changes:F.scope.value==="whole"&&F.changeType.value?[{type:F.changeType.value,date:F.changeDate.value,note:F.changeNote.value}]:[],notes:F.scope.value==="whole"?F.notes.value:""};
    }
    form.addEventListener("submit",e=>{e.preventDefault();invalidate();try{
      syncPlan();frozen=choices();const preview=build(S,frozen,"<timestamp added when you download>");$("#mbs-preview").textContent=JSON.stringify(preview,null,2);$("#mbs-review").hidden=false;msg("Review the file, then confirm whether you want to share it.");
    }catch(err){msg(err.message);}});
    $("#mbs-consent").addEventListener("change",()=>{grantedAt=$("#mbs-consent").checked?new Date().toISOString():"";$("#mbs-download").disabled=!frozen||!grantedAt;});
    $("#mbs-download").addEventListener("click",()=>{if(syncPlan()||!frozen||!$("#mbs-consent").checked||!grantedAt)return;try{
      const file=build(S,frozen,new Date().toISOString(),grantedAt);const json=JSON.stringify(file,null,2);$("#mbs-preview").textContent=json;
      const url=URL.createObjectURL(new Blob([json+"\n"],{type:"application/json"}));const a=document.createElement("a");a.href=url;const filename=(file.person.name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"my")+"-plan.json";a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);msg("Downloaded. Nothing was sent. Share the file with Micah through your agreed secure channel.");const recipient=str((window.SITE_CONFIG||{}).shareEmail);$("#mbs-email").href="mailto:"+encodeURIComponent(recipient)+"?subject="+encodeURIComponent("My plan")+"&body="+encodeURIComponent("Hi Micah, I am sharing my plan for our review. Reminder: attach "+filename+" before sending.");$("#mbs-emailnote").textContent=recipient?"":"Micah’s email is not configured on this site. Enter the address he has given you before sending." ;$("#mbs-book").href="book.html?src="+encodeURIComponent(file.source.entry||"my-plan");$("#mbs-next").hidden=false;
      $("#mbs-consent").checked=false;$("#mbs-download").disabled=true;
    }catch(err){msg(err.message);}});
  }
  const api={collect,build,mount};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else if(typeof window!=="undefined"){
    window.MBShare=api;
    const root=document.getElementById("share-plan");
    if(root&&window.MB){const open=document.getElementById("share-plan-open");function start(){let a={};try{a=JSON.parse(localStorage.getItem("mb_share_source")||"{}")||{};}catch{}if(!a.entry&&window.MB_ENTRY)a.entry=window.MB_ENTRY;mount(root,window.MB,a,window.MB_SOURCE);root.hidden=false;if(open)open.hidden=true;root.scrollIntoView({block:"start"});}if(open)open.addEventListener("click",start);if(location.hash==="#share-plan"||!open)start();}
  }
  return api;
})();
