const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const C=require('../sync-core.js');
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.listeners={};this.value='';this.open=false;this.textContent='';}
 append(...els){this.children.push(...els);}
 replaceChildren(...els){this.children=els;}
 addEventListener(k,f){this.listeners[k]=f;}
 setAttribute(){}
 showModal(){this.open=true;}
 close(){this.open=false;this.listeners.close?.();}
}
const find=(x,f)=>f(x)?x:x.children.map(c=>find(c,f)).find(Boolean);
const elements=new Map;const doc={body:new El('body'),getElementById(id){if(!elements.has(id))elements.set(id,new El());return elements.get(id);},createElement:t=>new El(t),addEventListener(){},querySelector(){return null}};
let calls=[];let user={uid:'same-uid',email:'sample@example.com',emailVerified:true,providerData:[{providerId:'google.com'}],reload:async()=>{},getIdToken:async()=>{}};
let auth={currentUser:user};
const api={signInWithEmailAndPassword:async(a,email,pw)=>{calls.push(['signIn',email,pw]);},EmailAuthProvider:{credential:(email,pw)=>({email,pw})},linkWithCredential:async(u,c)=>{calls.push(['link',u.uid,c]);u.providerData.push({providerId:'password'});},sendPasswordResetEmail:async(a,email)=>calls.push(['reset',email])};
const state={version:1,profiles:[],rules:'',pantry:'',week:'2026-12-07'};
let app={getState:()=>state,showHome(){},render(){},setState(){},validateBackup:()=>true};
const window={familyKitchen:app,FamilySyncCore:C,FAMILY_FIREBASE_CONFIG:{apiKey:'test',authDomain:'test',projectId:'test',appId:'test'},addEventListener(){}};
const ctx=vm.createContext({window,document:doc,console,setTimeout,clearTimeout,confirm:()=>true,mockApi:api,mockAuth:auth,mockUser:user});
let src=fs.readFileSync(__dirname+'/../firebase-sync.js','utf8');
src=src.replace(/async function connect\(\)\{[\s\S]*?\n\}\nfunction onUser/, 'async function connect(){api=mockApi;auth=mockAuth;}\nfunction onUser');
src=src.replace("if(configured){phase='loading';paint();connect().catch(e=>{phase='local';message=e.message;paint();});}", "window.testAuth={showAuthDialog,authError,setupReady:()=>{phase='ready';user=mockUser;base=packed();paint();}};");
vm.runInContext(src,ctx);
const dlg=doc.body.children[0], test=window.testAuth;
function input(name){return find(dlg,x=>x.name===name);}
function form(){return dlg.children[0];}
async function submit(){await form().onsubmit({preventDefault(){}});}
(async()=>{
 test.showAuthDialog('email');input('email').value=user.email;input('password').value='examplepass';await submit();
 assert.deepEqual(calls[0],['signIn',user.email,'examplepass']);assert(!dlg.open);
 test.setupReady();test.showAuthDialog('link');assert.equal(input('email').value,user.email);assert.equal(input('email').readOnly,true);
 input('password').value='examplepass';input('confirm-password').value='mismatch';await submit();assert.equal(calls.length,1);assert(dlg.open);
 input('confirm-password').value='examplepass';await submit();assert.equal(calls[1][0],'link');assert.equal(calls[1][1],'same-uid');assert(!dlg.open);
 test.showAuthDialog('reset',user.email);await submit();assert.deepEqual(calls[2],['reset',user.email]);
 assert.match(test.authError({code:'auth/invalid-credential'}),/not accepted/);
 console.log('PASS: mocked email login, password confirmation, same UID linked credential, password reset, error feedback');
})().catch(e=>{console.error(e);process.exitCode=1});
