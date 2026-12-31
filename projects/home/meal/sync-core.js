/* Pure state partitioning and three-way merge. Used by the Firebase adapter and tests. */
(function(root){
"use strict";
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const maps=['weeks','plans','manual','checks','groceryEdits'];
const lists=['library','favorites','feedback','requests','standard'];
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function equal(a,b){
 if(a===b)return true;
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>equal(v,b[i]));
 if(object(a)&&object(b)){let ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>own(b,k)&&equal(a[k],b[k]));}
 return false;
}
function merge(base,local,remote,path=''){
 if(equal(local,base))return clone(remote);
 if(equal(remote,base)||equal(local,remote))return clone(local);
 if(object(local)&&object(remote)&&(object(base)||base===undefined)){
  let b=base||{},out=Object.create(null);
  for(let k of new Set([...Object.keys(b),...Object.keys(local),...Object.keys(remote)])){
   let v=merge(own(b,k)?b[k]:undefined,own(local,k)?local[k]:undefined,own(remote,k)?remote[k]:undefined,path+'/'+k);
   if(v!==undefined)out[k]=v;
  }return out;
 }
 throw Error('Concurrent edit: '+path);
}
function pack(s){
 let docs=Object.create(null);
 docs.core={version:1,profiles:s.profiles,rules:s.rules,pantry:s.pantry,householdDefaultsApplied:s.householdDefaultsApplied===true};
 let weeks=new Set(maps.flatMap(k=>Object.keys(s[k]||{})));
 for(let w of weeks){let v={};for(let k of maps)if(own(s[k]||{},w))v[k]=s[k][w];docs['week-'+w]=v;}
 for(let k of lists){let rows=s[k]||[];for(let [n,r] of rows.entries()){let id=r.id||r.key||('legacy-'+n);docs[k+'-'+encodeURIComponent(id)]={value:r,order:n};}}
 for(let [id,reviews] of Object.entries(s.recipeReviews||{}))docs['review-'+encodeURIComponent(id)]={value:reviews};
 return clone(docs);
}
function unpack(docs,current){
 if(docs.core?.version!==1)throw Error('Shared household is missing its core record.');
 let s={...clone(docs.core),week:current.week,ui:clone(current.ui||{}),recipeReviews:{}};
 for(let k of maps)s[k]={};
 for(let k of lists)s[k]=[];
 let indexed=Object.fromEntries(lists.map(k=>[k,[]]));
 for(let [id,d] of Object.entries(docs)){
  if(id.startsWith('week-')){let w=id.slice(5);for(let k of maps)if(own(d,k))s[k][w]=clone(d[k]);}
  else if(id.startsWith('review-'))Object.defineProperty(s.recipeReviews,decodeURIComponent(id.slice(7)),{value:clone(d.value),enumerable:true,writable:true,configurable:true});
  else for(let k of lists)if(id.startsWith(k+'-'))indexed[k].push({id,...d});
 }
 for(let k of lists)s[k]=indexed[k].sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)).map(d=>clone(d.value));
 return s;
}
function changed(base,next){return [...new Set([...Object.keys(base),...Object.keys(next)])].filter(k=>!equal(base[k],next[k]));}
function applyDocChanges(base,desired,remote){let result=clone(remote);for(let k of changed(base,desired)){let v=merge(base[k],desired[k],remote[k],k);if(v===undefined)delete result[k];else result[k]=v;}return result;}
const api={clone,equal,merge,pack,unpack,changed,applyDocChanges};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FamilySyncCore=api;
})(globalThis);
