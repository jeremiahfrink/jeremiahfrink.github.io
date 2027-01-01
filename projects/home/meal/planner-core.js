/* v1.5 planning helpers. Version 1 household/meal contracts remain unchanged. */
(function(root){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
const types=['Breakfast','Lunch','Dinner','Snack'];
const chapters=['Breakfast & brunch','Lunch & light meals','Meat & poultry','Fish & seafood','Vegetarian mains','Soups & stews','Pasta & grains','Sandwiches & wraps','Sides & vegetables','Appetizers','Breads & baking','Desserts','Sauces & dressings','Snacks','Drinks','Complete meals','Uncategorized'];
const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
function addDays(s,n){let d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function weekFor(s){if(!validDate(s))throw Error('Invalid date.');let d=new Date(s+'T12:00:00Z');return addDays(s,-((d.getUTCDay()+6)%7));}
const kind=r=>r.kind==='meal'&&r.mealTemplate?'meal':'recipe';
const ideaStatus=r=>['idea','planned','used'].includes(r.status)?r.status:'idea';
function matchesWeek(r,w){return !r.weekStart&&!r.date||r.weekStart===w||(r.date&&weekFor(r.date)===w)}
function mealMatches(r,m){return m.sourceRecipeId===r.id||(m.components||[]).some(c=>c.sourceRecipeId===r.id)||r.originMealId===m.id||m.sourceMealId===r.originMealId&&!!r.originMealId}
function usage(r,plans,asOf){let uses=Object.values(plans||{}).flatMap(p=>p.meals||[]).filter(m=>!asOf||m.date<=asOf||m.completed===true).filter(m=>mealMatches(r,m)||(!m.sourceRecipeId&&!m.sourceMealId&&norm(m.title)===norm(r.title)));return {count:uses.length,last:uses.map(m=>m.date).sort().at(-1)||''}}
function makeCookbookMeal(m,id){let comps=clone(m.components||[]);return {id,kind:'meal',chapter:'Complete meals',title:m.title,description:m.description||'',sourceUrl:m.sourceUrl||'',sourceName:'',servings:Math.max(1,...comps.map(c=>c.servings||1)),prepMinutes:null,cookMinutes:m.totalMinutes??null,ingredients:comps.flatMap(c=>c.ingredients||[]),steps:comps.flatMap(c=>[...c.steps.map(s=>c.name+': '+s)]),tags:[],notes:'',variations:'',makeAhead:'',storage:m.storage||'',nutrition:m.nutrition||'',favorite:false,originMealId:m.id,mealTemplate:clone(m)}}
function relocate(m,date,type,id){let offset=Math.round((Date.parse(date)-Date.parse(m.date))/86400000);return {...clone(m),id,date,mealType:type,completed:false,prep:(m.prep||[]).map(p=>({...p,date:addDays(p.date,offset)}))}}
function parseIdeas(text,selectedWeek){
 let raw=String(text).trim().replace(/^\x60\x60\x60(?:text|json)?\s*\n/i,'').replace(/\n\x60\x60\x60\s*$/,'');
 if(raw.startsWith('{')||raw.startsWith('['))return JSON.parse(raw);
 if(!/^BEGIN FAMILY KITCHEN\s*$/mi.test(raw)||!/^END FAMILY KITCHEN\s*$/mi.test(raw))throw Error('Expected JSON or a BEGIN FAMILY KITCHEN / END FAMILY KITCHEN text block.');
 let content=raw.match(/BEGIN FAMILY KITCHEN\s*\n([\s\S]*?)\nEND FAMILY KITCHEN/i)?.[1]||'', type=content.match(/^TYPE:\s*(.*)$/mi)?.[1]?.trim(), w=content.match(/^WEEK:\s*(.*)$/mi)?.[1]?.trim()||selectedWeek;
 if(type!=='MEAL_IDEAS'||!validDate(w)||weekFor(w)!==w)throw Error('Text block must use TYPE: MEAL_IDEAS and a Monday WEEK date.');
 let rows=[],row=null,issues=[];
 const weekday=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
 for(let line of content.split(/\r?\n/)){if(!line.trim())continue;let m=line.match(/^([A-Z]+):\s*(.*)$/);if(!m){issues.push('Unrecognized line: '+line);continue}let [,k,v]=m;if(k==='TYPE'||k==='WEEK')continue;if(k==='DAY'){if(row)rows.push(row);let idx=weekday.findIndex(d=>norm(d)===norm(v));let date=idx>=0?addDays(w,idx):validDate(v)?v:'';if(!date&&norm(v)!=='unassigned')issues.push('Unrecognized day: '+v);row={date,weekStart:w,mealType:'Dinner',text:'',notes:'',status:'idea'};continue}if(!row){issues.push('Missing DAY before '+k);continue}if(k==='TITLE')row.text=v;else if(k==='MEAL')row.mealType=v;else if(k==='NOTES')row.notes=v;else if(k==='STATUS'&&norm(v)!=='idea')issues.push('Imported ideas must use STATUS: Idea.');else if(k!=='STATUS')issues.push('Unknown field: '+k);}
 if(row)rows.push(row);return {version:1,type:'meal-ideas',weekStart:w,ideas:rows,issues};
}
function validateIdeas(x,selectedWeek){let errors=[...(Array.isArray(x?.issues)?x.issues:[])];if(x?.version!==1||x.type!=='meal-ideas'||!Array.isArray(x.ideas)||!x.ideas.length)return ['Expected version 1 meal-ideas with at least one idea.'];for(let [i,r] of x.ideas.entries()){let w=r?.weekStart||x.weekStart||selectedWeek;if(!r||typeof r.text!=='string'||!r.text.trim()||!types.includes(r.mealType||'Dinner')||!validDate(w)||weekFor(w)!==w||(r.date&&(!validDate(r.date)||weekFor(r.date)!==w))||(r.notes!==undefined&&typeof r.notes!=='string'))errors.push('Idea '+(i+1)+': invalid title, meal type or date.');}return errors;}
const api={clone,types,chapters,norm,validDate,addDays,weekFor,kind,ideaStatus,matchesWeek,mealMatches,usage,makeCookbookMeal,relocate,parseIdeas,validateIdeas};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FamilyPlannerCore=api;
})(globalThis);
