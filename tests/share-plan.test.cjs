const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {collect,build} = require('../share-plan.js');
const p={c_name:'Jordan Ellis',c_email:'jordan.ellis@example.com',takeHome:'5200',monthlySpend:'3930',essentials:'2030',debtPay:'800',protection:'0',lifestyle:'1100',cashSaved:'1200',inv_retire:'14500',workLife:'50000',goals:JSON.stringify([{id:'g1',n:'Emergency reserve',amt:8000,saved:1200,base:400,src:'goal-calc'},{id:'g2',n:'Home',amt:25000,saved:3000,base:300}]),debts:JSON.stringify([{name:'Visa',bal:6400,rate:24.9,min:190}]),journal:'PRIVATE SENTINEL',journalEntries:[{text:'PRIVATE SENTINEL'}]};
const R={stress:{headline:'About three weeks',at:'2026-12-19T00:00:00Z'},debt:{headline:'Debt result'},journal:{headline:'PRIVATE SENTINEL'}};
const a={entry:'stress-test',utm:{source:'youtube',medium:'video',campaign:'one-bad-tuesday'}};
const s=collect({get:k=>p[k],results:()=>R},a,'WEBSITE');
const person={name:'Jordan Ellis',email:'jordan.ellis@example.com',state:'VA',environment:'friends_family',contactPrefs:{channel:'call',pause:true},household:{dependents:2}};
const time='2026-12-21T02:00:00Z', grant='2026-12-21T01:59:00Z';
const whole=()=>build(s,{scope:'whole',person,consent:true,goalEdits:{g1:{monthly:400,why:'For emergencies',date:'2027-12',path:'pro',stage:'Protect'}},wants:['safe','hurt'],debtTypes:['unsecured']},time,grant);
test('required fields, consent timestamp and enum values',()=>{const x=whole();assert.equal(x.format,'lifebackend.share');assert.equal(x.version,1);assert.equal(x.person.name,'Jordan Ellis');assert.equal(x.consent.grantedAt,grant);assert.equal(x.exportedAt,time);assert.equal(x.person.environment,'friends_family');assert.equal(x.person.contactPrefs.channel,'call');assert.equal(x.person.contactPrefs.pause,true);assert.equal(x.coverage[0].source,'employer');assert.equal(x.goals[0].path,'pro');assert.equal(x.goals[0].stage,'Protect');assert.equal(x.debts[0].type,'unsecured');assert.throws(()=>build(s,{scope:'whole',person}));assert.throws(()=>build(s,{scope:'whole',person:{},consent:true}));});
test('selected goals and privacy',()=>{const x=build(s,{scope:'goals',person,consent:true,goalIds:['g2']},time);assert.deepEqual(x.consent.goalIds,['g2']);assert.deepEqual(x.goals.map(g=>g.id),['g2']);for(const k of ['budget','assets','debts','coverage','results'])assert.equal(Object.hasOwn(x,k),false);assert.equal(x.source.entry,'stress-test');assert.throws(()=>build(s,{scope:'goals',person,consent:true,goalIds:['missing']}));assert.ok(!JSON.stringify(whole()).includes('PRIVATE SENTINEL'));assert.ok(!JSON.stringify(x).includes('PRIVATE SENTINEL'));});
test('stable goals, unknown omitted, and no double-counted budget',()=>{const x=whole();assert.equal(x.budget.income,5200);assert.equal(x.budget.rows.reduce((a,b)=>a+b.a,0),3930);assert.equal(x.goals[0].monthly,400);assert.equal(x.goals[0].date,'2027-12');assert.equal(Object.hasOwn(x.goals[1],'monthly'),false);assert.equal(Object.hasOwn(x.goals[1],'rate'),false);assert.deepEqual(x.goals.map(g=>g.id),whole().goals.map(g=>g.id));assert.ok(!JSON.stringify(x).includes(':null'));assert.equal(build(s,{scope:'whole',person:{name:'Only Name'},consent:true}).person.name,'Only Name');});
test('first entry and campaign survive navigation; booking links retain src',()=>{
 const values=new Map();let entries=[];
 function run(url){const loc=new URL(url), win={addEventListener(){},SITE_CONFIG:{}};const doc={querySelectorAll(){return []},querySelector(){return null},getElementById(){return null},addEventListener(){}};const ls={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
 const ctx={window:win,document:doc,location:loc,URL,URLSearchParams,localStorage:ls};vm.runInNewContext(fs.readFileSync('main.js','utf8'),ctx);return win;}
 let w=run('https://micahbryant.netlify.app/?utm_source=youtube&utm_medium=video&utm_campaign=one-bad-tuesday');assert.equal(w.MB_ENTRY,'my-plan');
 w=run('https://micahbryant.netlify.app/stress-test.html');assert.equal(w.MB_ENTRY,'stress-test');assert.equal(w.MB_shareAttribution().utm.source,'youtube');
 w=run('https://micahbryant.netlify.app/money-plan.html');assert.equal(w.MB_ENTRY,'stress-test');assert.match(w.MB_bookingLink('book.html?stop=2'),/src=stress-test/);
 const u=new URL(w.MB_withSource('https://calendly.com/example/review'));assert.equal(u.searchParams.get('utm_source'),'youtube');assert.equal(u.searchParams.get('utm_term'),'stress-test');assert.equal(u.searchParams.get('utm_campaign'),'one-bad-tuesday');
 values.clear();w=run('https://micahbryant.netlify.app/invest-path.html?j=rent');assert.equal(w.MB_ENTRY,'invest-path:rent');assert.match(w.MB_bookingLink('book.html'),/src=invest-path%3Arent/);
});
test('UI wiring and clear behavior present',()=>{const html=fs.readFileSync('my-plan.html','utf8'),shared=fs.readFileSync('shared.js','utf8');assert.match(html,/id="share-plan-open"/);assert.match(html,/src="share-plan.js"/);assert.match(shared,/my-plan.html#share-plan/);assert.match(shared,/removeItem\("mb_share_source"\)/);assert.match(fs.readFileSync('stress-test.html','utf8'),/my-plan.html#share-plan/);assert.match(fs.readFileSync('invest-path.html','utf8'),/my-plan.html#share-plan/);});

test('an open share form follows goal saves, edits and removals and resets consent',()=>{
  // Minimal DOM fixture for the production MB.set -> share form event path.
  class Control extends EventTarget {
    constructor(){ super(); this.children=[]; this.value=''; }
    append(child){ this.children.push(child); child.parentNode=this; }
    replaceChildren(){ this.children=[]; }
    fire(type){ this.dispatchEvent(new Event(type)); }
  }
  const controls=new Map();
  function find(id){ if(!controls.has(id))controls.set(id,new Control());return controls.get(id); }
  const form=find('#mbs-form'), fields={};
  for(const key of 'scope name email phone age state industry company environment partner dependents pause channel bestTime matters changeType changeNote changeDate notes'.split(' '))fields[key]=new Control();
  fields.scope.value='whole';
  form.elements=fields;
  const document=new Control();
  document.createElement=()=>new Control();
  const ctx={document,window:{},module:{exports:{}},Event,localStorage:{getItem(){return null;},setItem(){}}};
  for(const path of ['shared.js','share-plan.js'])vm.runInNewContext(fs.readFileSync(path,'utf8'),ctx);
  const mb=ctx.window.MB;
  ctx.module.exports.mount({querySelector:find},mb,{entry:'stress-test'});
  fields.name.value='Test Person';
  const preview=()=>{form.fire('submit');return JSON.parse(find('#mbs-preview').textContent);};
  const save=goals=>mb.set('goals',JSON.stringify(goals));
  const goals=[{id:42,n:'House',amt:10000},{id:52,n:'Education',amt:2000}];
  save(goals);
  assert.equal(find('#mbs-goals').children.length,2);
  assert.deepEqual(preview().goals.map(g=>g.id),['42','52']);
  const consent=find('#mbs-consent');
  consent.checked=true;
  consent.fire('change');
  assert.equal(find('#mbs-download').disabled,false);
  goals[1].amt=3200;
  save(goals);
  assert.equal(find('#mbs-download').disabled,true);
  assert.equal(consent.checked,false);
  assert.equal(find('#mbs-preview').textContent,'');
  assert.equal(preview().goals[1].target,3200);
  fields.scope.value='goals';
  form.fire('change');
  const card=find('#mbs-goals').children[1];
  card.children.find(x=>x.children[0]?.className==='mbs-pick').children[0].checked=true;
  save([goals[1],{id:'other',n:'New goal'}]);
  const restricted=preview();
  assert.deepEqual(restricted.consent.goalIds,['52']);
  assert.deepEqual(restricted.goals.map(g=>g.id),['52']);
  assert.equal(restricted.person.name,'Test Person');
  save([]);
  form.fire('submit');
  assert.match(find('#mbs-msg').textContent,/Select at least one goal/);
  assert.equal(find('#mbs-download').disabled,true);
});
