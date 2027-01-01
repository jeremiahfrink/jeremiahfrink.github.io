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
// v1.5.1 recipe-first planning, incomplete imports, editing, separate recipe save
let rec=state().library[0],rid=rec.id,selected=state().week;
click('go-recipes');assert(main().includes('Add to plan'));assert(main().includes('recipe-title'));
click('p-quick-add',rid+'|2027-01-18');assert.equal(state().week,selected);assert(main().includes('Our cookbook'));
let linked=state().requests.find(i=>i.recipeId===rid&&i.weekStart==='2027-01-18');assert(linked);assert.equal(linked.date,'');assert(!state().plans['2027-01-18']);
let n=state().requests.length;click('p-quick-add',rid+'|2027-01-18');assert.equal(state().requests.length,n);
click('p-recipe-detail',rid);assert(main().includes('Add to plan'));click('p-combo-edit',rid);assert(main().includes('Save details'));submit('p-combo-form',{id:rid,title:rec.title,chapter:'Lunch & light meals',tags:'portable, weeknight; portable',description:'Updated'});
assert.equal(state().library[0].chapter,'Lunch & light meals');assert.deepEqual(Array.from(state().library[0].tags),['portable','weeknight']);assert(main().includes('weeknight'));assert.equal(JSON.parse(cached).library[0].chapter,'Lunch & light meals');
click('p-add-recipe');submit('p-bookmark-form',{urls:'https://pin.example/pin/123',title:'New recipe',intent:'save'});let saved=state().library.find(r=>r.kind==='bookmark');assert(saved);let bid=saved.id;assert(main().includes('Recipe details needed'));
click('p-quick-add',bid+'|2027-01-18');assert(state().requests.find(i=>i.recipeId===bid));assert(!state().plans['2027-01-18']);
click('p-add-recipe');get('#p-recipe-paste').value=JSON.stringify({version:1,type:'recipe-library',recipes:[{title:'Lemon rice',description:'',sourceUrl:'https://recipe.example/lemon-rice',submittedUrl:'https://pin.example/pin/123',servings:4,ingredients:[{name:'Rice',unit:'cup',quantity:1,category:'Pantry'}],steps:['Cook rice.'],chapter:'Sides & vegetables',tags:['side']}]});
click('p-recipe-paste');assert(main().includes('Completes a saved link'));submit('p-recipe-import',{pick:['0']});let full=state().library.find(r=>r.id===bid);assert.equal(full.kind,'recipe');assert.equal(full.title,'Lemon rice');assert.equal(state().requests.find(r=>r.recipeId===bid).text,'Lemon rice');
let idea=state().requests.find(r=>r.recipeId===bid);click('p-idea-linked',idea.id);assert(main().includes('Confirm meal'));submit('p-recipe-plan',{date:'2027-01-19',mealType:'Dinner',servings:'4'});assert.equal(state().plans['2027-01-18'].meals[0].components[0].name,'Lemon rice');assert.equal(idea.status,'used');
let meal=state().plans['2027-01-18'].meals[0];meal.components.push({name:'Roasted carrots',servings:4,diners:[],ingredients:[{name:'Carrot',quantity:4,unit:'each',category:'Produce'}],steps:['Roast carrots.']});
click('p-meal-save',meal.id);assert(main().includes('Save individual recipes'));assert(main().includes('Roasted carrots'));submit('p-save-components',{id:meal.id,legacy:'',pick:['0','1']});assert(state().library.find(r=>r.title==='Roasted carrots'));assert(!state().library.some(r=>r.kind==='meal'));assert.equal(meal.components.length,2);
let core=require('../sync-core.js'),packed=core.pack(state()),round=core.unpack(packed,state());assert.equal(round.library.find(r=>r.id===rid).chapter,'Lunch & light meals');assert.equal(round.library.find(r=>r.id===bid).sourceUrl,'https://recipe.example/lemon-rice');assert.equal(round.requests.find(r=>r.id===idea.id).recipeId,bid);assert(window.familyKitchen.validateBackup(round));
// Saved link or manual idea may be held without ingredients.
click('p-own-recipe');submit('p-own-recipe',{id:'',title:'Homemade salad',notes:'Try later',sourceUrl:'',chapter:'Sides & vegetables',tags:'salad',servings:'',ingredients:'',steps:''});assert(state().library.some(r=>r.title==='Homemade salad'&&r.kind==='bookmark'));
console.log('PASS: recipe-first week ideas, duplicate handling, tag/chapter persistence, bookmark-to-recipe matching, linked idea confirmation, separate dish saves, sync round-trip and quick manual recipe');
