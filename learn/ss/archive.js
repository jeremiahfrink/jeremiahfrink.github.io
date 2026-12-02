/* The Archive · shared script · v5 (Dec 1, 2026)
   Used by archive.html and every leap page.
   Save key is archive_v1. Field names (data-key values) must never change once used.
   Keys that start with __ are the console's own bookkeeping, not student answers. */
(function(){
  var KEY='archive_v1', state={};
  try{ state=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ state={}; }
  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(state)); }catch(e){} }
  function val(k){ var v=state[k]; return (v==null?'':String(v)).trim(); }
  function set(k,v){ state[k]=v; save(); changed(); }
  function bump(k){ state[k]=(parseInt(state[k],10)||0)+1; save(); }
  function count(k){ return parseInt(state[k],10)||0; }
  var listeners=[];
  function onChange(f){ listeners.push(f); }
  function changed(){ listeners.forEach(function(f){ try{f();}catch(e){ if(window.console)console.error(e); } }); hud(); }

  /* Bind every [data-key] field on the page to the save file. */
  function bind(root){
    (root||document).querySelectorAll('[data-key]').forEach(function(f){
      if(f.__bound) return; f.__bound=true;
      var k=f.getAttribute('data-key');
      if(state[k]!==undefined) f.value=state[k];
      f.addEventListener('input',function(){ state[k]=f.value; save(); changed(); });
    });
  }

  /* ---- Briefing rules: what counts as done. Kept here so every page's HUD agrees. ---- */
  var FEATS=['cities','gov','religion','jobs','classes','writing','tech'];
  var RIVERS=[/tigris|euphrat/,/nile/,/indus/,/yellow|huang|hwang/];
  function len(k,n){ return val(k).length>=n; }
  function riverOk(i){ return RIVERS[i-1].test(val('r'+i+'_river').toLowerCase()); }
  function pinOk(i){ return riverOk(i)&&len('r'+i+'_civ',2)&&len('r'+i+'_country',2)&&len('r'+i+'_when',2); }
  function num(k){ var m=val(k).replace(/,/g,'').match(/\d+(\.\d+)?/); return m?parseFloat(m[0]):NaN; }
  function dialOk(i){
    var yr=new Date().getFullYear(), n=num('d'+i), t=val('d4').toLowerCase();
    if(i===1) return n>=3200+yr-30 && n<=3200+yr+5;
    if(i===2) return n===1450;
    if(i===3) return n===6600;
    return /300/.test(t) && /2050/.test(t) && !/1750[^.;]*\bolder/.test(t);
  }
  function featOk(id){ return len('f_'+id+'_words',12)&&len('f_'+id+'_ex',12)&&len('f_'+id+'_paid',3); }
  function featCount(){ return FEATS.filter(featOk).length; }
  var LENS=['g_what','g_who','g_when','g_for','g_why','g_believe'];
  function lensOk(k){ return len(k, k==='g_believe'?20:2); }
  function check(n){
    var i;
    if(n===1){ for(i=1;i<=4;i++){ if(!pinOk(i)||!dialOk(i)) return false; } return len('map_common',20)&&len('map_flood',30); }
    if(n===2) return featCount()===7 && len('feat_who',12) && FEATS.every(function(f){ return !!state['__carried_'+f]; });
    if(n===3) return LENS.every(lensOk);
    if(n===4) return len('archive_link',8) && /\./.test(val('archive_link')) && len('curious',15);
    return false;
  }
  function checksDone(){ var c=0; for(var n=1;n<=4;n++) if(check(n)) c++; return c; }
  function records(){ return 1+((state.__records&&state.__records.length)||0); }
  var unlocked=/[?&]unlock=1/.test(location.search);

  /* ---- HUD ---- */
  function el(id){ return document.getElementById(id); }
  function buildHud(){
    var h=el('hud'); if(!h) return;
    h.className='hud';
    h.innerHTML='<div class="hud-row">'+
      '<a class="brand" href="archive.html" id="hudBrand">THE ARCHIVE</a>'+
      '<div class="hud-stats">'+
        '<span class="stat"><i>Agent</i><b id="hudCall"></b></span>'+
        '<span class="stat"><i>Clearance</i><b id="hudClear"></b></span>'+
        '<span class="stat"><i>Features</i><b id="hudFeat"></b></span>'+
        '<span class="stat"><i>Records</i><b id="hudRec"></b></span>'+
        '<span class="stat"><i>Fragments</i><b id="hudFrag"></b></span>'+
        '<span class="stat"><i>Agent trust</i><span class="meter off" id="hudTrust" title="No agent in the field yet"><span></span></span></span>'+
      '</div>'+
      '<div class="hud-btns">'+
        '<button type="button" id="hudAsk"></button>'+
        '<button type="button" id="hudRef">Reference</button>'+
        '<button type="button" id="hudSound" aria-pressed="false">Sound off</button>'+
        '<button type="button" class="primary" id="hudReport">File report</button>'+
      '</div></div>'+
      '<div class="hud-status" id="hudStatus"></div><div class="hud-bar"><div id="hudBar"></div></div>';
    el('hudRef').addEventListener('click',function(){ drawer(true,'drawer'); });
    el('hudAsk').addEventListener('click',function(){ drawer(true,'ask'); });
    if(!el('ask')) el('hudAsk').style.display='none';
    el('hudReport').addEventListener('click',function(){ fileReport(); });
    el('hudSound').addEventListener('click',sound);
    if(!el('drawer')) el('hudRef').style.display='none';
  }
  var statusFn=null, barFn=null;
  function hud(){
    if(!el('hudCall')) return;
    el('hudCall').textContent=val('callsign')||'unassigned';
    var c=checksDone();
    el('hudClear').textContent=c===4?'Cleared':c+' of 4 checks'; el('hudClear').className=c===4?'ok':'';
    var f=featCount(); el('hudFeat').textContent=f+' of 7'; el('hudFeat').className=f===7?'ok':'';
    el('hudRec').textContent=records();
    var fr=0; for(var q=1;q<=5;q++) if(state['__frag_'+q]) fr++; el('hudFrag').textContent=fr+' of 5';
    el('hudAsk').textContent='Ask '+(val('chair_name')||'your Chair');
    var t=el('hudTrust');
    if(typeof state.__trust==='number'){ t.className='meter'; t.firstChild.style.width=Math.max(0,Math.min(100,state.__trust))+'%'; t.title='Agent trust'; }
    el('hudStatus').innerHTML=statusFn?statusFn():'';
    el('hudBar').style.width=(barFn?barFn():Math.round(c*25))+'%';
  }

  /* ---- Drawer, toast, files ---- */
  function drawer(open,id){ document.querySelectorAll('.drawer').forEach(function(d){ d.classList.toggle('open',!!open&&d.id===(id||'drawer')); }); }
  function toast(m){ var t=el('toast'); if(!t){ t=document.createElement('div'); t.id='toast'; t.className='toast'; document.body.appendChild(t); } t.textContent=m; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(function(){ t.classList.remove('show'); },2600); }
  function copyText(txt,ok){
    function fb(){ var ta=document.createElement('textarea'); ta.value=txt; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); toast(ok); }catch(e){ toast('Copy did not work. Use File report to download instead.'); } document.body.removeChild(ta); }
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(function(){ toast(ok); },fb); } else fb();
  }
  function download(txt,name){ var blob=new Blob([txt],{type:'text/markdown'}); var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); document.body.removeChild(a); }
  function stamp(){ var d=new Date(); function p(n){ return (n<10?'0':'')+n; } return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }
  var reportFn=null;
  function fileReport(){
    if(!reportFn){ toast('Nothing to report from this screen yet.'); return; }
    var r=reportFn(); download(r.text, r.name+'_'+stamp()+'.md'); toast('Report filed. Look in your Downloads folder for '+r.name+'_'+stamp()+'.md');
  }

  /* ---- Sound slot. Off by default. Plays archive_theme.mp3 from this folder if someone has made one. ---- */
  var audio=null;
  function sound(){
    var b=el('hudSound');
    if(audio&&!audio.paused){ audio.pause(); b.textContent='Sound off'; b.setAttribute('aria-pressed','false'); return; }
    if(!audio){ audio=new Audio('archive_theme.mp3'); audio.loop=true; audio.volume=.5;
      audio.addEventListener('error',function(){ audio=null; b.textContent='Sound off'; b.setAttribute('aria-pressed','false'); toast('No score yet. This slot is waiting for a composer.'); }); }
    var p=audio.play(); b.textContent='Sound on'; b.setAttribute('aria-pressed','true');
    if(p&&p.catch) p.catch(function(){ if(audio){ b.textContent='Sound off'; b.setAttribute('aria-pressed','false'); } });
  }

  document.addEventListener('click',function(e){ if(e.target.closest('[data-drawer-close]')) drawer(false); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') drawer(false); });

  window.Archive={
    state:state, val:val, set:set, save:save, bump:bump, count:count, bind:bind, onChange:onChange, changed:changed,
    FEATS:FEATS, LENS:LENS, riverOk:riverOk, pinOk:pinOk, dialOk:dialOk, featOk:featOk, featCount:featCount, lensOk:lensOk,
    check:check, checksDone:checksDone, records:records, unlocked:unlocked,
    hud:hud, setStatus:function(f){ statusFn=f; }, setBar:function(f){ barFn=f; }, setReport:function(f){ reportFn=f; },
    toast:toast, copyText:copyText, download:download, stamp:stamp, fileReport:fileReport, drawer:drawer
  };
  function start(){ buildHud(); bind(); hud(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
