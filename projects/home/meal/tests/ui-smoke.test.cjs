/* Script/DOM event smoke test; does not require a real browser or live Firebase. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const events={};class El{
 constructor(id=''){this.id=id;this.innerHTML='';this.dataset={};this.value='';this.style={};}
 insertAdjacentHTML(pos,html){this.innerHTML=html+this.innerHTML}
 focus(){}scrollIntoView(){}select(){}setSelectionRange(){}
 addEventListener(){}querySelector(){return new El()}closest(){return this}
}
const els=new Map(),get=s=>{if(!els.has(s))els.set(s,new El(s.replace(/^#/,'')));return els.get(s)};
const doc={querySelector:get,querySelectorAll:()=>[],getElementById:id=>get('#'+id),addEventListener:(n,f,c)=>{(events[n]??=[]).push({f,c:!!c})},createElement:()=>new El(),body:new El()};
let cached;const window={scrollTo(){},addEventListener(){}};
class FormData {constructor(el){this.d=el.fields||{}}get(name){return this.d[name]}getAll(name){return Array.isArray(this.d[name])?this.d[name]:[this.d[name]].filter(x=>x!==undefined)}*[Symbol.iterator](){yield* Object.entries(this.d)}}
const ctx=vm.createContext({window,document:doc,localStorage:{getItem:()=>cached,setItem:(k,v)=>cached=v},console,setTimeout:()=>0,clearTimeout:()=>{},confirm:()=>true,FormData,crypto:require('crypto').webcrypto,navigator:{clipboard:{writeText:async()=>{}}},URL,Blob});
for(let path of ['app.js','planner-core.js','planner-ui.js']){let src=fs.readFileSync(__dirname+'/../'+path,'utf8');if(path==='planner-core.js')src=src.replace('})(globalThis);','})(window);');vm.runInContext(src,ctx);}
function dispatch(type,target){let stopped=false;let e={target,preventDefault(){},stopImmediatePropagation(){stopped=true}};for(let {f} of (events[type]||[]).sort((a,b)=>Number(b.c)-Number(a.c))){if(stopped)break;f(e);}}
function click(action,id=''){let b=new El();b.dataset={action,id};dispatch('click',b)}function submit(id,fields){let f=new El(id);f.fields=fields;dispatch('submit',f)}
const state=()=>window.familyKitchen.getState();const main=()=>get('#main').innerHTML;
assert(main().includes('Next week’s plan'));
click('p-idea-day','2027-01-05');assert(main().includes('Add meal idea'));
submit('p-idea-form',{id:'',text:'Pita pockets',scope:'day',date:'2027-01-05',mealType:'Dinner',status:'idea',notes:'Portable'});
assert.equal(state().requests[0].date,'2027-01-05');assert(main().includes('Pita pockets'));
click('recipe-create');assert(main().includes('Create recipe'));
submit('recipe-form',{title:'Pita pockets',chapter:'Sandwiches & wraps',description:'',sourceUrl:'',sourceName:'',servings:'4',prepMinutes:'5',cookMinutes:'0',ingredients:'Pita | 4 | each | Bakery',steps:'Fill the pitas.',variations:'',makeAhead:'',storage:'',nutrition:'',notes:'',tags:'portable'});
assert.equal(state().library[0].chapter,'Sandwiches & wraps');
click('p-idea-recipe',state().requests[0].id);assert(main().includes('Choose a cookbook recipe'));click('p-pick-select',state().library[0].id);assert(main().includes('Confirm meal'));
submit('p-recipe-plan',{date:'2027-01-05',mealType:'Dinner',servings:'4'});
assert.equal(state().plans['2027-01-04'].meals[0].title,'Pita pockets');assert.equal(state().requests[0].status,'used');
let m=state().plans['2027-01-04'].meals[0];click('p-meal-copy',m.id);submit('p-move-form',{id:m.id,date:'2027-01-12',mealType:'Dinner',copy:'yes'});assert.equal(state().plans['2027-01-11'].meals.length,1);
click('p-ai');get('#p-paste').value='BEGIN FAMILY KITCHEN\nTYPE: MEAL_IDEAS\nWEEK: 2027-01-11\nDAY: Wednesday\nMEAL: Dinner\nTITLE: Pasta night\nSTATUS: Idea\nNOTES: Vegetarian sauce\nEND FAMILY KITCHEN';
click('p-paste-review');assert(main().includes('Review imported meal ideas'));submit('p-import-ideas',{pick:['0']});assert.equal(state().requests.length,2);
click('p-ai');let p=state().plans['2027-01-11'];get('#p-paste').value=JSON.stringify({...p,meals:[{...p.meals[0],id:'other',title:'Should not replace'}]});click('p-paste-review');assert(main().includes('Would replace: Pita pockets'));assert(!/name="pick" value="0" checked/.test(main()));submit('p-import-plan',{pick:[],reviewed:'on'});assert.equal(state().plans['2027-01-11'].meals[0].title,'Pita pockets');
console.log('PASS: script startup, UI rendering, dated ideas, chapter recipe, convert idea, copy meal, structured text import, default conflict protection and persistent state');
