'use strict';
/* Territory planner: non-sensitive aggregated manager-state counts; all source files remain public on GitHub Pages. */
const $=id=>document.getElementById(id),T='#24547d',J='#efa040',STORAGE='territory_dashboard_scenarios_2026_12_v8';
const num=n=>Math.round(n||0).toLocaleString('en-US');
const money=n=>'$'+(Math.abs(n)>=1e9?(n/1e9).toFixed(2)+'B':Math.abs(n)>=1e6?(n/1e6).toFixed(1)+'M':num(n));
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BASE_T='WA OR CA NV ID MT WY UT AZ CO HI MI GA SC NC VA MD DE NJ NY DC'.split(' ');
const BASE_J='AK NM TX ND SD NE KS OK MN IA WI IL IN OH AR LA FL'.split(' ');
const SHARED='ME VT NH MA CT RI WV'.split(' ');
const KNOWN_TIERS={AK:4,AL:2,AR:3,AZ:2,CA:1,CO:2,CT:2,DC:1,DE:4,FL:1,GA:1,HI:4,IA:2,ID:2,IL:1,IN:2,KS:3,KY:2,LA:4,MA:2,MD:1,ME:4,MI:2,MN:3,MO:4,MS:3,MT:3,NC:1,ND:3,NE:2,NH:4,NJ:4,NM:3,NV:3,NY:1,OH:2,OK:2,OR:3,PA:1,RI:4,SC:2,SD:3,TN:3,TX:1,UT:2,VA:1,VT:4,WA:1,WI:2,WV:4,WY:4};
// Sales regions supplied and confirmed December 8, 2026 (MI = Central; IN = Northeast).
const REGION_STATES={
 West:'AZ CA ID MT NV OR UT WA WY AK HI'.split(' '),
 Central:'CO KS NE NM ND SD OK TX MN IA MO AR LA WI IL MI'.split(' '),
 Northeast:'CT DE ME MD MA NH NJ NY OH PA RI VT WV DC IN'.split(' '),
 Southeast:'AL FL GA KY MS NC SC TN VA'.split(' ')
};
const REGION_BY_STATE=Object.fromEntries(Object.entries(REGION_STATES).flatMap(([r,states])=>states.map(code=>[code,r])));
const regionLabel=code=>REGION_BY_STATE[code]||'Unassigned';
const FIPS={'01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT','10':'DE','11':'DC','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL','18':'IN','19':'IA','20':'KS','21':'KY','22':'LA','23':'ME','24':'MD','25':'MA','26':'MI','27':'MN','28':'MS','29':'MO','30':'MT','31':'NE','32':'NV','33':'NH','34':'NJ','35':'NM','36':'NY','37':'NC','38':'ND','39':'OH','40':'OK','41':'OR','42':'PA','44':'RI','45':'SC','46':'SD','47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA','54':'WV','55':'WI','56':'WY'};
const PA={students:.6224,total:.6467,current:.6486,finance:.6306},NY={students:1591364/2503633,total:1591364/2503633,current:1591364/2503633,finance:1591364/2503633},MO={students:.05,total:.05,current:.05,finance:.05};
const EXPORTED_PLAN_OVERRIDES={'1|today|gaJ':{MI:{type:'j',tShare:50,note:''}}};
let catalog=[],edtechByState={},managerRows=[],directory={},scenario=1,nextYear=false,gaToJ=true,selected='PA',includeSharedT=false,mapFeatures=null,zoom=null,scenarioOverrides=JSON.parse(JSON.stringify(EXPORTED_PLAN_OVERRIDES)),tierOverrides={MI:"2"},cached={};
const key=()=>`${scenario}|${nextYear?'next':'today'}|${gaToJ?'gaJ':'gaT'}`;
const getTier=code=>Object.hasOwn(tierOverrides,code)?tierOverrides[code]:(KNOWN_TIERS[code]||'');
function startingPlan(){const a={};for(const s of catalog){let type=BASE_T.includes(s.code)?'t':BASE_J.includes(s.code)?'j':SHARED.includes(s.code)?'shared':'j';if(s.code==='DC')type='t';if(s.code==='MO'||s.code==='PA')type='split';if(s.code==='PA'&&!nextYear)type='paShared';if(s.code==='NY')type=nextYear?'split':'t';if(nextYear&&SHARED.includes(s.code))type='j';if(s.code==='GA'&&gaToJ)type='j';if(s.code==='TN'||s.code==='KY')type=scenario===1?'t':'j';if(s.code==='AL'||s.code==='MS')type=scenario===2?'t':'j';a[s.code]={type,tShare:s.code==='MO'?5:s.code==='PA'?62.24:s.code==='NY'?63.56:50,note:''};}return a;}
function plan(){let k=key();if(!scenarioOverrides[k])scenarioOverrides[k]={};return {...startingPlan(),...scenarioOverrides[k]};}
function entry(code){return plan()[code]||{type:'review',tShare:50,note:''};}
function shares(s){const e=entry(s.code);if(e.type==='t')return {t:1,j:0,shared:0};if(e.type==='j')return {t:0,j:1,shared:0};if(e.type==='shared')return {t:0,j:0,shared:1};if(e.type==='review')return {t:0,j:0,shared:0};const p=['split','paShared'].includes(e.type)&&s.code==='PA'?PA:s.code==='NY'&&e.type==='split'?NY:s.code==='MO'&&e.type==='split'?MO:null;
 const t=Object.fromEntries(['students','total','finance','current'].map(k=>[k,p?p[k]:e.tShare/100]));
 if(e.type==='paShared')return {t,shared:Object.fromEntries(Object.keys(t).map(k=>[k,1-t[k]])),j:0};
 return {t,j:Object.fromEntries(Object.keys(t).map(k=>[k,1-t[k]])),shared:0};
}
function portion(s,side,metric){let sh=shares(s),v=sh[side]||0;return typeof v==='number'?v:(v[metric]||0);}
function managerRoute(row){
 const c=row.state,cm=row.cm,e=entry(c);
 if(e.type==='t'||e.type==='j'||e.type==='shared'||e.type==='review')return e.type;
 if(c==='PA'){
  // Harrisburg east = T; western PA is shared now, J-only after transition.
  if(cm==='CM-2081C9B9')return e.type==='paShared'?'shared':'j';
  if(cm==='CM-A44C94D9'||cm==='CM-6BE16CC7')return 't';
  return 'review';
 }
 if(c==='NY'){
  if(cm==='CM-7E7BF3B1')return 'j';
  if(cm==='CM-18C1A8CD'||cm==='CM-36D74B5F')return 't';
  return 'review';
 }
 if(c==='MO'){
  if(cm==='CM-26B04183')return 't';
  if(cm==='CM-F7EFC52C'||cm==='CM-96CC3EBE')return 'j';
  return 'review';
 }
 // For a manually split state without an established CM boundary, do not invent one.
 return 'review';
}
function managerReport(){
 let data={};for(let r of managerRows){
  let route=managerRoute(r),reference=directory[r.cm]||{};
  let x=data[r.cm]||(data[r.cm]={cm:r.cm,accounts:0,t:0,j:0,shared:0,review:0,states:new Set(),parts:[],salesRegion:r.salesRegion,reference,discrepancy:0});
  x.accounts+=r.count;x.states.add(r.state);x.parts.push({state:r.state,count:r.count,route,rosterMatch:r.rosterStatesMatch});x[route]+=r.count;
  if(!r.rosterStatesMatch)x.discrepancy+=r.count;
 }
 return Object.values(data).sort((a,b)=>a.cm.localeCompare(b.cm));
}
function accountByState(){let result={};for(let r of managerRows){let x=result[r.state]||(result[r.state]={accounts:0,managers:new Set()});x.accounts+=r.count;x.managers.add(r.cm)}return result;}

function edtechSummary(group){
 const out={estimate:0,usable:0,added:0,financeEnrollment:0,high:0,moderate:0,low:0};
 for(const s of catalog){const r=edtechByState[s.code];if(!r)continue;
  let t=group==='all'?1:portion(s,group,'students');if(group==='jPortfolio')t=portion(s,'j','students')+portion(s,'shared','students');
  if(group==='tPortfolio')t=portion(s,'t','students')+(includeSharedT?portion(s,'shared','students'):0);
  out.estimate+=r.estimate*t;out.usable+=(r.usable||0)*t;out.added+=r.added*t;out.financeEnrollment+=r.financeEnrollment*t;
  if(t>0){const k=String(r.confidence||'low').toLowerCase();if(k==='high')out.high+=t;else if(k==='moderate')out.moderate+=t;else out.low+=t;}
 }
 out.perStudent=out.financeEnrollment?out.estimate/out.financeEnrollment:0;
 out.addedShare=out.estimate?out.added/out.estimate:0;
 return out;
}
function edtechDetail(code){const r=edtechByState[code];if(!r)return '<p class="hint">No EdTech data available for this state.</p>';
 const caveat=code==='NY'?'New York statewide estimate is unverified. Independent district and NYC accounting checks are not directly comparable.':code==='MO'?'Missouri geographic split is provisional, so its regional EdTech allocations are provisional.':code==='PA'?'Regional EdTech allocations use the researched enrollment shares, not audited district technology purchase totals.':'';
 return `<div class="edtech-detail"><h3>FY2024 K–12 EdTech purchases · planning estimate</h3><div class="stateMetrics"><div class="mini"><small>Estimated purchases</small><strong>${money(r.estimate)}</strong></div><div class="mini"><small>Per finance student</small><strong>$${num(r.perFinanceStudent)}</strong></div><div class="mini"><small>Added above usable F-33</small><strong>${(r.modeledShare*100).toFixed(1)}%</strong></div><div class="mini"><small>Confidence</small><strong class="confidence-${escapeHtml(String(r.confidence).toLowerCase())}">${escapeHtml(r.confidence)}</strong></div></div><p class="hint">Usable F-33: ${money(r.usable||0)} · Modeled addition: ${money(r.added)}. Supplies: ${escapeHtml(r.suppliesMethod)}; equipment: ${escapeHtml(r.equipmentMethod)}.</p>${caveat?`<p class="warning">${escapeHtml(caveat)}</p>`:''}</div>`;
}
function computed(){
 const blank=()=>({states:new Set(),students:0,total:0,current:0,finance:0,accounts:0});
 const byTerritory={t:blank(),j:blank(),shared:blank(),review:blank()};
 for(let s of catalog){for(let side of ['t','j','shared']){
  let result=byTerritory[side],u=portion(s,side,'students'),v=portion(s,side,'total');
  if(u>0&&s.code!=='DC')result.states.add(s.code);
  result.students+=s.students*u;result.total+=s.totalSpending*v;
  result.current+=s.currentSpending*portion(s,side,'current');result.finance+=s.financeEnrollment*portion(s,side,'finance');
 }}
 const mgr=managerReport();for(let x of mgr)for(let side of ['t','j','shared','review'])byTerritory[side].accounts+=x[side];
 const combine=(left,right)=>{let v={...left,states:new Set([...left.states,...right.states])};for(let k of ['students','total','current','finance','accounts'])v[k]+=right[k];return v};
 const jWithShared=combine(byTerritory.j,byTerritory.shared),tWorking=includeSharedT?combine(byTerritory.t,byTerritory.shared):{...byTerritory.t};
 const withT=[],withJ=[];for(let m of mgr){const threshold=.1*m.accounts;
  if(m.t+(includeSharedT?m.shared:0)>=threshold)withT.push(m.cm);
  if(m.j+m.shared>=threshold)withJ.push(m.cm);
 }
 const tierStates={t:[0,0,0,0,0],j:[0,0,0,0,0]},tierAccounts={t:[0,0,0,0,0],j:[0,0,0,0,0]};
 for(let st of catalog){if(st.code==='DC')continue;const tier=Number(getTier(st.code))||0;
  for(let side of ['t','j']){const value=portion(st,side,'students')+(side==='j'?portion(st,'shared','students'):includeSharedT?portion(st,'shared','students'):0);
   if(value>0)tierStates[side][tier]++;
  }
 }
 for(let m of mgr)for(let part of m.parts){let ti=Number(getTier(part.state))||0;
  if(part.route==='t'||part.route==='j')tierAccounts[part.route][ti]+=part.count;
  if(part.route==='shared'){tierAccounts.j[ti]+=part.count;if(includeSharedT)tierAccounts.t[ti]+=part.count;}
 }
 return {byTerritory,jWithShared,tWorking,withT,withJ,mgr,tierStates,tierAccounts};
}

function formatProfile(side,c){let x=side==='t'?c.tWorking:c.jWithShared,man=side==='t'?c.withT:c.withJ;let ts=c.tierStates[side],ta=c.tierAccounts[side];const card=(label,v)=>`<dt>${label}</dt><dd>${v}</dd>`;
 return `<article class="profile"><div class="profilehead"><i style="background:${side==='t'?T:J}"></i>${side==='t'?'T':'J'} <span class="pill">${side==='j'?'Shared first call included':'Working portfolio'}</span></div><dl>${card('States touched'+(side==='t'?' + D.C.':''),x.states.size+(side==='t'&&entry('DC').type==='t'?' + DC':''))}${card('Public school students',num(x.students))}${card('Total education expenditures',money(x.total))}${card('Estimated FY2024 EdTech purchases',money(edtechSummary(side==='t'?'tPortfolio':'jPortfolio').estimate))}${card('EdTech / finance student','$'+num(edtechSummary(side==='t'?'tPortfolio':'jPortfolio').perStudent))}${card('EdTech modeled addition', (edtechSummary(side==='t'?'tPortfolio':'jPortfolio').addedShare*100).toFixed(1)+'%')}${card('Operating spend / pupil',x.finance?'$'+num(x.current/x.finance):'—')}${card('Coded Client Managers (≥10%)',man.length)}${card('Accounts (qualified)',num(x.accounts))}${card('Tier 1 / 2 / 3 / 4 states',`${ts[1]} / ${ts[2]} / ${ts[3]} / ${ts[4]}`)}${card('Tier 1 / 2 / 3 / 4 accounts',`${num(ta[1])} / ${num(ta[2])} / ${num(ta[3])} / ${num(ta[4])}`)}${card('Unranked accounts',num(ta[0]))}</dl></article>`;}
function renderProfiles(c){$('profiles').innerHTML=formatProfile('t',c)+formatProfile('j',c);$('profileNote').textContent=`${num(c.byTerritory.review.accounts)} accounts are in unresolved split-state routes and are excluded from the T/J account subtotals pending review. Shared coverage contributes ${num(c.byTerritory.shared.students)} students and ${money(c.byTerritory.shared.total)} to the shared category. J includes it in first-contact reporting; T can include it for working opportunity with the checkbox. ${c.mgr.length} coded managers are included with all physical-location account assignments. Each manager is listed once in the directory. A manager can appear in both working-profile counts if at least 10% of accounts route to each.`;}
function renderKPIs(c){let national={students:0,total:0};for(let s of catalog){national.students+=s.students;national.total+=s.totalSpending;}const values=[['Students · full market',num(national.students),'All states + D.C.; no duplicates'],['Total education expenditures',money(national.total),'FY2024 nationwide baseline'],['Est. K–12 EdTech purchases',money(edtechSummary('all').estimate),'FY2024 modeled V02 + K14; see confidence'],['EdTech estimated / finance student','$'+num(edtechSummary('all').perStudent),'F-33 finance enrollment denominator'],['CM account records',num(managerRows.reduce((a,r)=>a+r.count,0)),'All physical-location records included'],['Coded Client Managers',num(c.mgr.length),'All 33 included; multiple strategist routes possible']];$('kpis').innerHTML=values.map(([label,v,sub])=>`<article class="kpi"><small>${label}</small><strong>${v}</strong><small>${sub}</small></article>`).join('');}
function renderScenario(){const label=scenario===1?'T receives Tennessee and Kentucky; J receives Alabama and Mississippi.':'T receives Alabama and Mississippi; J receives Tennessee and Kentucky.';$('scenarioNote').textContent=`${label} ${gaToJ?'Georgia is assigned to J.':'Georgia is assigned to T.'} ${nextYear?'Post-November 10, 2027: upstate NY goes to J; Shared Northeast and western PA become J-only.':'Before November 10, 2027: NY stays entirely with T; Shared Northeast and western PA are shared with J as first contact.'} Missouri remains geographically split (T allocation provisional).`;
 document.querySelectorAll('#scenarioSet button').forEach(b=>b.classList.toggle('active',Number(b.dataset.sc)===scenario));$('nextToggle').setAttribute('aria-pressed',String(nextYear));}
function stateText(s){const t=entry(s.code).type;return t==='t'?'T exclusive':t==='j'?'J exclusive':t==='shared'?'Shared · J first':t==='paShared'?'T east / Shared west':t==='split'?(s.code==='PA'?'T east / J west':s.code==='NY'?'Downstate T / Upstate J':s.code==='MO'?'Kansas City T / Rest J':'T / J split'):'Review';}
function renderEditor(){let s=catalog.find(x=>x.code===selected),e=entry(selected);if(!s)return;$('stateSelect').value=selected;$('regionReadout').textContent='Sales region: '+regionLabel(selected);$('assignment').value=e.type;$('tierSelect').value=String(getTier(selected));$('notes').value=e.note||'';$('shareSlider').value=e.tShare||50;$('shareLabel').textContent=e.type==='split'&&selected==='PA'?'62.24% students':e.type==='split'&&selected==='NY'?'63.56% students':`${e.tShare}%`;
 $('sliderWrap').hidden=!['split','paShared'].includes(e.type);$('shareSlider').disabled=selected==='PA'||selected==='NY';$('splitHint').textContent=selected==='PA'?'Verified district allocation: T 62.24% students / 64.67% expenditures; western allocation is shared until Nov 10, 2027.':selected==='NY'?'Downstate T 63.56% of enrollment; same share used provisionally for spending.':selected==='MO'?'5% T is a placeholder from scenario document; manager geography suggests a Kansas City-area exception, not a verified district allocation.':'Manual percentage applies to student and financial measures until researched allocations are available.';
 $('stateCaveat').textContent=selected==='PA'?'Harrisburg and eastern Pennsylvania are T; western Pennsylvania is shared first, then J exclusive after Nov 10, 2027.':selected==='MO'?'Missouri routing is manager-specific. Verify Kansas City-area manager assignments before district-facing use.':selected==='NY'?'Before Nov 10, 2027 all NY is T; afterward T covers NYC, LHRIC, Nassau, Suffolk and J covers the rest.':'';
 $('stateMetrics').innerHTML=`<div class="mini"><small>Students</small><strong>${num(s.students)}</strong></div><div class="mini"><small>Total spending</small><strong>${money(s.totalSpending)}</strong></div>`;$('edtechState').innerHTML=edtechDetail(s.code);}
function renderStates(){let search=$('stateSearch').value.trim().toLowerCase(),accounts=accountByState();let listing=catalog.filter(s=>(s.code+' '+s.name).toLowerCase().includes(search)).sort((a,b)=>a.name.localeCompare(b.name));$('stateRows').innerHTML=listing.map(s=>{let a=accounts[s.code]||{accounts:0,managers:new Set()};return `<tr><td><strong>${escapeHtml(s.name)}</strong> <span class="muted">${s.code}</span></td><td>${escapeHtml(regionLabel(s.code))}</td><td>${getTier(s.code)||'Pending'}</td><td>${escapeHtml(stateText(s))}</td><td class="num">${num(a.accounts)}</td><td class="num">${a.managers.size}</td><td class="num">${num(s.students)}</td><td class="num">${money(edtechByState[s.code]?.estimate||0)}</td><td>${escapeHtml(edtechByState[s.code]?.confidence||'—')}</td><td><button data-edit="${s.code}">Edit</button></td></tr>`}).join('');$('stateRows').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{selected=b.dataset.edit;renderEditor();drawMap();document.querySelector('.editcard').scrollIntoView({behavior:'smooth',block:'start'})});}
function renderManagers(c){
 let q=$('managerSearch').value.trim().toUpperCase(),f=$('managerFilter').value;
 let items=c.mgr.filter(m=>(m.cm+' '+m.reference.region+' '+m.reference.statedStates.join(' ')).toUpperCase().includes(q)).filter(m=>{
  let t=m.t>0,j=m.j+m.shared>0;return f==='all'||f==='mixed'&&t&&j||f==='t'&&t||f==='j'&&j||f==='review'&&m.discrepancy>0;
 });
 $('managerRows').innerHTML=items.map(m=>{
  let support=m.t&&m.j+m.shared?'T + J':m.t?'T':m.j+m.shared?'J / Shared':'Review';
  const reference=m.reference.assigned==='T'?'T':m.reference.assigned==='J'?'J':'Both';
  const parts=[...m.parts].sort((a,b)=>b.count-a.count).map(p=>`${p.state}: ${num(p.count)} (${p.route.toUpperCase()}${p.rosterMatch?'':' · check'})`).join('; ');
  const flag=m.discrepancy?`<span class="warnflag" title="${num(m.discrepancy)} accounts physically outside stated CM coverage">${num(m.discrepancy)} to review</span>`:'—';
  return `<tr><td><b>${escapeHtml(m.cm)}</b><br><small>${escapeHtml(m.reference.region||'')}</small></td><td class="num">${num(m.accounts)}</td><td>${escapeHtml(support)}</td><td>${escapeHtml(reference)}${m.reference.nextYear?' <small>(2027 change)</small>':''}</td><td>${flag}</td><td title="${escapeHtml(parts)}" style="max-width:310px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(parts)}</td></tr>`;
 }).join('')||'<tr><td colspan="6">No matching Client Managers.</td></tr>';
}

function persist(){try{localStorage.setItem(STORAGE,JSON.stringify({scenario,nextYear,gaToJ,includeSharedT,scenarioOverrides,tierOverrides}));$('saveStatus').textContent='Saved on this device';}catch(e){$('saveStatus').textContent='Export plan to save';}}
function refresh(){let c=computed();cached=c;renderScenario();renderKPIs(c);renderProfiles(c);renderEditor();renderStates();renderManagers(c);drawMap();}
function editSave(){let v=$('assignment').value;if(v==='paShared'&&selected!=='PA'){alert('The Pennsylvania hybrid assignment is available only for PA.');return;}let e={type:v,tShare:Math.min(100,Math.max(0,Number($('shareSlider').value))),note:$('notes').value};scenarioOverrides[key()]={...scenarioOverrides[key()],[selected]:e};tierOverrides[selected]=$('tierSelect').value;persist();refresh();}
const stateCode=f=>FIPS[String(f.id).padStart(2,'0')];let d3zoom=null,mapTransform=null,mapTopology=null;
function drawMap(){if(!mapFeatures||!window.d3)return;let svg=d3.select('#map');svg.selectAll('*').remove();let defs=svg.append('defs');let hatch=defs.append('pattern').attr('id','tjHatch').attr('width',12).attr('height',12).attr('patternUnits','userSpaceOnUse').attr('patternTransform','rotate(30)');hatch.append('rect').attr('width',12).attr('height',12).attr('fill',T);hatch.append('rect').attr('width',6).attr('height',12).attr('fill',J);
 let dots=defs.append('pattern').attr('id','tjDots').attr('width',10).attr('height',10).attr('patternUnits','userSpaceOnUse');dots.append('rect').attr('width',10).attr('height',10).attr('fill',J);dots.append('circle').attr('cx',5).attr('cy',5).attr('r',2.1).attr('fill',T);
 let projection=d3.geoAlbersUsa().fitExtent([[24,24],[936,560]],{type:'FeatureCollection',features:mapFeatures}),path=d3.geoPath(projection),g=svg.append('g').attr('class','mapGeo');
 const hasPA=mapFeatures.some(f=>stateCode(f)==='PA');let hb=projection([-76.8867,40.2732]);
 if(hasPA&&hb){defs.append('clipPath').attr('id','paWest').append('rect').attr('x',0).attr('y',0).attr('width',Math.max(0,hb[0])).attr('height',595);defs.append('clipPath').attr('id','paEast').append('rect').attr('x',hb[0]).attr('y',0).attr('width',Math.max(0,960-hb[0])).attr('height',595)}
 const chosen=code=>{selected=code;renderEditor();drawMap()};function color(code){let a=entry(code);return a.type==='t'?T:a.type==='j'?J:a.type==='shared'?'url(#tjDots)':a.type==='split'?'url(#tjHatch)':a.type==='paShared'?'url(#tjDots)':'#aeb9c5'}
 for(let f of mapFeatures){let code=stateCode(f),a=entry(code);if(code==='PA'&&hb&&(a.type==='split'||a.type==='paShared')){let west=a.type==='paShared'?'url(#tjDots)':J;for(let [clip,fill]of [['paWest',west],['paEast',T]]){let p=g.append('path').attr('d',path(f)).attr('clip-path',`url(#${clip})`).attr('fill',fill).attr('class','stateShape'+(code===selected?' selected':''));p.on('click',()=>chosen(code)).append('title').text('Pennsylvania: '+stateText({code}));}continue;}
 const p=g.append('path').attr('d',path(f)).attr('class','stateShape'+(code===selected?' selected':'')).attr('fill',color(code)).attr('tabindex',0).attr('role','button').attr('aria-label',code+' '+stateText({code}));p.on('click',()=>chosen(code)).on('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();chosen(code)}}).append('title').text(code+' · '+stateText({code}));}
 // Dark regional boundaries sit above state fills but do not intercept clicks or hide shared/split patterns.
 if(mapTopology&&window.topojson){
  const regionLayer=g.append('g').attr('class','regionBoundaries').attr('aria-hidden','true').style('pointer-events','none');
  for(const region of ['West','Central','Northeast','Southeast']){
   const matching=mapTopology.objects.states.geometries.filter(part=>REGION_BY_STATE[FIPS[String(part.id).padStart(2,'0')]]===region);
   if(!matching.length)continue;
   const shape=topojson.merge(mapTopology,matching);
   regionLayer.append('path').datum(shape).attr('d',path).attr('class','regionalOutline').append('title').text(region+' sales-region boundary');
  }
 }
 svg.append('text').attr('x',30).attr('y',583).attr('fill','#8091a5').attr('font-size',12).text('Alaska and Hawaii shown as insets');if(!d3zoom)d3zoom=d3.zoom().scaleExtent([1,5]).on('zoom',e=>{mapTransform=e.transform;svg.select('g.mapGeo').attr('transform',e.transform)});svg.call(d3zoom);if(mapTransform)svg.call(d3zoom.transform,mapTransform);}
async function loadMap(){try{const resp=await fetch('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json');if(!resp.ok)throw Error('Map data unavailable');const topo=await resp.json();mapTopology=topo;mapFeatures=topojson.feature(topo,topo.objects.states).features.filter(f=>stateCode(f));drawMap();}catch(e){document.querySelector('#map').innerHTML='<text x="480" y="280" text-anchor="middle" fill="#65798f">Map unavailable; state table and edits still work.</text>';}}
function csvEscape(v){const s=String(v??'');return /[,"\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}function makeCSV(rows){return rows.map(r=>r.map(csvEscape).join(',')).join('\r\n')}
function download(name,content,mime){let u=URL.createObjectURL(new Blob([content],{type:mime}));let a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function exportStates(){let count=accountByState();let rows=[['State','Code','Region','Tier','Coverage','Accounts','Managers','Students','Total expenditures','EdTech FY2024 estimate','EdTech confidence','EdTech modeled share','EdTech usable F33 subtotal','Notes']];for(let s of catalog){let x=count[s.code]||{accounts:0,managers:new Set()};rows.push([s.name,s.code,regionLabel(s.code),getTier(s.code),stateText(s),x.accounts,x.managers.size,s.students,s.totalSpending,edtechByState[s.code]?.estimate??'',edtechByState[s.code]?.confidence??'',edtechByState[s.code]?.modeledShare??'',edtechByState[s.code]?.usable??'',entry(s.code).note||''])}download('territory-states-'+key()+'.csv',makeCSV(rows),'text/csv')}
function exportManagers(){let rows=[['Client manager code','Physical state','Accounts','Scenario support route','Supplied assigned strategist','Supplied states','Matched supplied states','Sales subterritory','Scenario']];for(let x of managerRows)rows.push([x.cm,x.state,x.count,managerRoute(x),directory[x.cm]?.assigned||'',(directory[x.cm]?.statedStates||[]).join(' '),x.rosterStatesMatch?'Yes':'Review',x.salesRegion,key()]);download('territory-client-manager-routing-'+key()+'.csv',makeCSV(rows),'text/csv')}
function setup(){const sorted=[...catalog].sort((a,b)=>a.name.localeCompare(b.name));$('stateSelect').innerHTML=sorted.map(x=>`<option value="${x.code}">${escapeHtml(x.name)} (${x.code})</option>`).join('');$('stateSelect').onchange=e=>{selected=e.target.value;renderEditor();drawMap()};$('saveState').onclick=editSave;for(let b of document.querySelectorAll('#scenarioSet button'))b.onclick=()=>{scenario=Number(b.dataset.sc);persist();refresh()};$('nextToggle').onclick=()=>{nextYear=!nextYear;persist();refresh()};$('standardScenario').onclick=()=>{scenario=1;nextYear=false;gaToJ=true;persist();refresh()};$('resetScenario').onclick=()=>{if(confirm('Reset state edits for this selected scenario?')){delete scenarioOverrides[key()];persist();refresh()}};$('includeSharedT').checked=includeSharedT;$('includeSharedT').onchange=e=>{includeSharedT=e.target.checked;persist();refresh()};$('stateSearch').oninput=renderStates;$('managerSearch').oninput=()=>renderManagers(cached);$('managerFilter').onchange=()=>renderManagers(cached);$('downloadStates').onclick=exportStates;$('downloadManagers').onclick=exportManagers;
 $('exportPlan').onclick=()=>download('territory-plan.json',JSON.stringify({version:4,scenario,nextYear,gaToJ,includeSharedT,scenarioOverrides,tierOverrides},null,2),'application/json');$('importPlan').onchange=async e=>{let f=e.target.files?.[0];if(!f)return;try{let o=JSON.parse(await f.text());if(o.version!==4||!o.scenarioOverrides||!o.tierOverrides)throw Error('Unsupported plan format');scenario=[1,2].includes(o.scenario)?o.scenario:1;nextYear=!!o.nextYear;gaToJ=true;includeSharedT=!!o.includeSharedT;scenarioOverrides=o.scenarioOverrides;tierOverrides=o.tierOverrides;persist();refresh();$('includeSharedT').checked=includeSharedT;}catch(err){alert('Could not import plan: '+err.message)}e.target.value=''};
 $('zoomIn').onclick=()=>{if(d3zoom)d3.select('#map').transition().duration(200).call(d3zoom.scaleBy,1.4)};$('zoomOut').onclick=()=>{if(d3zoom)d3.select('#map').transition().duration(200).call(d3zoom.scaleBy,.72)};$('resetView').onclick=()=>{mapTransform=null;if(d3zoom)d3.select('#map').transition().duration(200).call(d3zoom.transform,d3.zoomIdentity)};
 $('dataNotes').textContent='Manager data: '+num(managerRows.reduce((x,r)=>x+r.count,0))+' account records across '+num(managerRows.length)+' manager/physical-state groups; all included, no exclusion for small groups. State attribution uses each account’s physical state, not the parent headquarters state. The Client Manager roster is a reference and mismatches are flagged. Within split states PA, NY (after transition), and MO, routing follows known coded-manager subregions; unverified cases are flagged as Review. Pennsylvania’s allocation is researched; New York spending remains provisional and Missouri’s 5% student/spending split remains a planning assumption. EdTech: FY2024 F-33 V02 + K14 modeled purchase estimate (separate from total education spending); additions and confidence vary by jurisdiction. NY statewide estimate is unverified; regional allocation of EdTech estimates follows enrollment shares and is not verified as district-level technology expenditures. State tiers use the full supplied Tier 1–4 list; D.C. uses Maryland’s Tier 1 ranking and does not count as an additional state.';}
async function init(){const [ed,m,tech]=await Promise.all([fetch('./education-data.json').then(x=>x.json()),fetch('./manager-data.json').then(x=>x.json()),fetch('./edtech-data.json').then(x=>x.json())]);catalog=ed.states;edtechByState=Object.fromEntries(tech.states.map(r=>[r.code,r]));if(catalog.some(s=>!edtechByState[s.code]))throw Error('EdTech data missing jurisdictions');managerRows=m.managerState;directory=Object.fromEntries(m.managerDirectory.map(x=>[x.cm,x]));try{let v=JSON.parse(localStorage.getItem(STORAGE)||'null');if(v){scenario=[1,2].includes(v.scenario)?v.scenario:1;nextYear=!!v.nextYear;gaToJ=true;includeSharedT=!!v.includeSharedT;scenarioOverrides=v.scenarioOverrides||{};tierOverrides=v.tierOverrides||{}}}catch(e){}setup();refresh();loadMap();}
const GATEHASH='2600860f78fc3495613ae2c0bfd0ab67b8aee8f15e926e714eb8cd8fe6a24754';async function digest(t){let d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(d)].map(v=>v.toString(16).padStart(2,'0')).join('')}
async function unlock(){try{await init();$('gate').hidden=true;$('app').hidden=false;}catch(e){$('gateError').textContent='Could not initialize planner. Check that all website files are uploaded together.';console.error(e)}}
$('gateForm').onsubmit=async e=>{e.preventDefault();try{if(await digest($('pass').value)===GATEHASH){sessionStorage.setItem('tjGate2026','open');await unlock()}else $('gateError').textContent='Incorrect password.'}catch(e){$('gateError').textContent='Password check requires HTTPS.'}};$('lock').onclick=()=>{sessionStorage.removeItem('tjGate2026');location.reload()};if(sessionStorage.getItem('tjGate2026')==='open')unlock();
