/* Firebase bridge: enables shared mode only after explicit sign-in and server acknowledgement. */
(function(){
'use strict';
const app=window.familyKitchen,C=window.FamilySyncCore,bar=document.getElementById('cloudbar'),storage=document.getElementById('storage-label');
const cfg=window.FAMILY_FIREBASE_CONFIG||{};
const configured=['apiKey','authDomain','projectId','appId'].every(k=>typeof cfg[k]==='string'&&cfg[k].trim());
const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
let accountOpen=false;
let api,auth,db,records,user=null,unsubscribe=null,phase='local',message='',base={},latest=null,revision=0,minRevision=0,localState=null,clock=null,inflight=false,problem=null,session=0,refreshPending=false;
const ready=()=>phase==='ready';
const local=()=>phase==='local';
const packed=()=>C.pack(app.getState());
const dirty=()=>ready()&&C.changed(base,packed()).length>0;
const pending=()=>inflight||dirty()||!!problem;
function button(label,action,primary=false){let b=document.createElement('button');b.textContent=label;b.dataset.cloudAction=action;if(primary)b.className='primary';return b;}
function paint(){
 bar.replaceChildren();let t=document.createElement('span');t.className='cloud-label';
 let label=({local:configured?'Local mode · not shared':'Local mode · Firebase setup needed',loading:'Connecting securely…',setup:'Create your shared household',ready:problem?'Sync paused · changes not uploaded':inflight||dirty()?'Saving shared changes…':refreshPending?'Shared updates available':'Shared household · synced',error:'Connection needs attention'})[phase];t.textContent=label+(user?' · '+(user.displayName||user.email||'Household account'):'');bar.append(t);
 if(message){let p=document.createElement('small');p.className='cloud-message';p.textContent=message;bar.append(p);}
 if(local())bar.append(button('Google sign-in','sign-in',true),button('Email sign-in','email-sign-in'));
 if(phase==='setup'){bar.append(button('Use existing local data','initialize',true),button('Start with an empty household','initialize-empty'),button('Download local backup','backup'));}
 if(ready()){if(problem){bar.append(button('Retry sync','retry'),button('Download unsynced backup','backup'),button('Reload shared data','reload'));}else if(refreshPending)bar.append(button('Refresh','refresh'));bar.append(button(accountOpen?'Close account':'Account','account-toggle'));if(accountOpen){if(user?.providerData?.some(p=>p.providerId==='google.com')&&!user.providerData.some(p=>p.providerId==='password'))bar.append(button('Set up email sign-in','link-password'));bar.append(button('Sign out','sign-out'));}}
 if(phase==='loading'||phase==='error'||phase==='setup')bar.append(button('Return to local mode','sign-out'));
 // Do not expose editable state during a partial/failed sign-in or migration.
 const blocked=!local()&&!ready();
 for(let id of ['main','nav','weeklabel'])document.getElementById(id).inert=blocked;
 storage.textContent=local()?'Saved on this device only':ready()?(pending()?'Shared data · changes pending':'Shared household data'):'Shared storage not connected';
}
function fail(e){problem=e;message=e?.message||String(e);paint();}
function errorState(e){if(ready()){fail(e);return;}phase='error';message=e?.code==='permission-denied'?'This account is not authorized. Use your approved Google account or its linked email/password login, and check the published Firestore rules.':(e?.message||String(e));paint();}
function renderSafe(){let a=document.activeElement;let busy=a&&['INPUT','TEXTAREA','SELECT'].includes(a.tagName);let editor=document.querySelector('#recipe-form,#schedule-recipe,#request-form,#bulkentry,#reviewed,[data-action=recipe-confirm],[data-action=bulk-confirm],form[id^=p-],#p-paste:focus,#p-ai-task:focus,.quick-plan[open],#p-recipe-paste:focus');let title=document.querySelector('#main h1')?.textContent;let standard=['Family Kitchen','Weekly menu','Weekly plan','Plan the week','Shopping','Our recipes','Our cookbook','Prepare & cook','Our household','Files & AI exchange','AI exchange & files','More'];return !busy&&!editor&&!document.getElementById('p-paste')?.value?.trim()&&standard.includes(title);}
function docFromSnap(s){return s.exists()?JSON.parse(s.data().payload):undefined;}
function recordData(value){let payload=JSON.stringify(value);if(new TextEncoder().encode(payload).length>850000)throw Error('A shared record is too large. Download a backup and split this record before syncing.');return {payload,updatedAt:api.serverTimestamp(),updatedBy:user.uid};}
function decodeSnapshot(s){let d=Object.create(null);let rev=null;for(let x of s.docs){if(x.id==='_meta'){rev=x.data().revision;continue;}d[x.id]=JSON.parse(x.data().payload);}return {docs:d,rev};}
function installShared(snapshot,force=false){
 if(snapshot.rev===null)throw Error('The shared household has not been initialized.');
 let next=C.unpack(snapshot.docs,app.getState());
 if(!app.validateBackup(next))throw Error('Shared data did not pass validation. Local backup remains unchanged.');
 const first=phase!=='ready';app.setState(next);base=C.pack(app.getState());revision=snapshot.rev;minRevision=Math.max(minRevision,revision);phase='ready';problem=null;message='';refreshPending=false;
 if(first)app.showHome();else app.render();paint();
}
function tryApply(force=false){
 if(!ready()||!latest||latest.rev<minRevision||inflight||problem||dirty())return;
 if(latest.rev===revision&&C.equal(base,latest.docs)){if(refreshPending){if(!force&&!renderSafe()){paint();return;}app.render();}refreshPending=false;paint();return;}
 if(!force&&!renderSafe()){refreshPending=true;paint();return;}
 try{installShared(latest,force);}catch(e){fail(e);}
}
function observe(s){
 if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
 try{
  latest=decodeSnapshot(s);
  if(phase==='loading'||phase==='setup'){
   if(latest.rev===null){
    if(Object.keys(latest.docs).length)throw Error('Incomplete shared database. Contact the household administrator.');
    phase='setup';message='This is the first connection. Choose whether to copy the data from this browser.';
    paint();
   }else installShared(latest,true);
  }else if(ready())tryApply();
 }catch(e){errorState(e);}
}
async function connect(){
 if(api)return;
 if(!configured)throw Error('First add your Firebase web configuration in firebase-config.js and publish the security rules. See FIREBASE-SETUP.md.');
 const [a,b,c]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
 api={...a,...b,...c};const fa=api.initializeApp(cfg);auth=api.getAuth(fa);db=api.getFirestore(fa);
 // A private household is a single shared workspace, not one collection per login.
 records=api.collection(db,'households','family-kitchen','records');
 api.onAuthStateChanged(auth,onUser,errorState);
}
function onUser(u){
 const token=++session;clearTimeout(clock);unsubscribe?.();unsubscribe=null;
 if(!u){user=null;if(localState){app.setState(localState);localState=null;app.showHome();}phase='local';base={};latest=null;problem=null;inflight=false;refreshPending=false;revision=minRevision=0;message='';paint();return;}
 user=u;if(!localState)localState=C.clone(app.getState());
 phase='loading';message='Checking household access…';paint();
 unsubscribe=api.onSnapshot(records,{includeMetadataChanges:true},s=>{if(token===session)observe(s)},e=>{if(token===session)errorState(e)});
}
async function signIn(){
 if(!configured){message='Setup required: open FIREBASE-SETUP.md. You can continue using the local version.';paint();return;}
 phase='loading';message='Opening Google sign-in…';paint();
 try{await connect();await api.signInWithPopup(auth,new api.GoogleAuthProvider());}
 catch(e){if(!user){phase='local';message=e?.message||String(e);paint();}else errorState(e);}
}
// Password credentials are linked to the existing Google user, never a new registration.
const loginDialog=document.createElement('dialog');
loginDialog.className='auth-dialog';
document.body.append(loginDialog);
function authError(e){
 const messages={
 'auth/invalid-credential':'Email or password was not accepted. Check your details or reset your password.',
 'auth/wrong-password':'Email or password was not accepted.',
 'auth/user-not-found':'Email or password was not accepted. First link a password using Google sign-in.',
 'auth/requires-recent-login':'For security, sign out and sign in with Google again before setting your password.',
 'auth/credential-already-in-use':'This email belongs to another Firebase account. Do not create another account; contact the household administrator.',
 'auth/email-already-in-use':'This email belongs to another Firebase account. Sign in using Google and contact the household administrator.',
 'auth/provider-already-linked':'Email sign-in is already linked. Use the reset password option if needed.',
 'auth/operation-not-allowed':'Enable Email/Password in Firebase Authentication, then try again.',
 'auth/weak-password':'Choose a longer, stronger password.',
 'auth/password-does-not-meet-requirements':'Choose a password that meets the Firebase password policy.',
 'auth/too-many-requests':'Too many attempts. Wait and try again later.',
 'auth/network-request-failed':'Network error. Check the internet connection and try again.'
 };
 return messages[e?.code]||'Unable to complete the request. '+(e?.code||'Please try again.');
}
function showAuthDialog(mode,email=''){
 if(!configured){message='Add your Firebase web configuration first. Local mode remains available.';paint();return;}
 if(mode==='link'&&(!ready()||!user?.emailVerified||!user.providerData.some(p=>p.providerId==='google.com'))){message='Sign in with your approved Google account first.';paint();return;}
 const titles={email:'Email sign-in',link:'Set up email sign-in',reset:'Reset password'};
 const detail={email:'Use the email and Family Kitchen password you linked to your Google account. First time? Sign in with Google on a computer and set up email sign-in.',link:'Create a separate Family Kitchen password for this Google account. Your recipes and reviews stay under the same account. Do not enter your Google password.',reset:'We’ll send password-reset instructions if email sign-in is available for that account.'};
 loginDialog.replaceChildren();
 const form=document.createElement('form');form.className='stack';
 const h=document.createElement('h2');h.textContent=titles[mode];h.id='auth-dialog-title';loginDialog.setAttribute('aria-labelledby',h.id);
 const intro=document.createElement('p');intro.textContent=detail[mode];form.append(h,intro);
 function field(label,type,name,autocomplete,value=''){
  const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.type=type;i.name=name;i.autocomplete=autocomplete;i.required=true;i.value=value;l.append(i);form.append(l);return i;
 }
 const emailField=field('Email address','email','email','username',mode==='link'?user.email:email);
 if(mode==='link')emailField.readOnly=true;
 let pass=null,confirmPass=null;
 if(mode!=='reset'){pass=field(mode==='link'?'New password':'Password','password','password',mode==='link'?'new-password':'current-password');if(mode==='link'){pass.minLength=8;confirmPass=field('Confirm new password','password','confirm-password','new-password');confirmPass.minLength=8;}}
 const status=document.createElement('p');status.className='auth-feedback';status.setAttribute('role','status');form.append(status);
 const row=document.createElement('div');row.className='row';
 const submit=document.createElement('button');submit.type='submit';submit.className='primary';submit.textContent=mode==='email'?'Sign in':mode==='link'?'Link password':'Send reset email';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>loginDialog.close();row.append(submit,cancel);form.append(row);
 if(mode==='email'){const reset=document.createElement('button');reset.type='button';reset.textContent='Forgot password?';reset.onclick=()=>showAuthDialog('reset',emailField.value);form.append(reset);}
 loginDialog.append(form);if(!loginDialog.open)loginDialog.showModal();
 form.onsubmit=async e=>{
  e.preventDefault();if(submit.disabled)return;
  if(mode==='link'&&pass.value!==confirmPass.value){status.textContent='Passwords do not match.';return;}
  submit.disabled=true;cancel.disabled=true;status.textContent='Working…';
  try{
   await connect();
   if(mode==='email'){
    await api.signInWithEmailAndPassword(auth,emailField.value.trim(),pass.value);
    loginDialog.close();
   }else if(mode==='link'){
    const u=auth.currentUser;if(!u||u.uid!==user?.uid||u.email!==emailField.value||!u.emailVerified||!u.providerData.some(p=>p.providerId==='google.com'))throw Error('Sign in with Google again.');
    const credential=api.EmailAuthProvider.credential(u.email,pass.value);
    await api.linkWithCredential(u,credential);await u.reload();user=auth.currentUser;await user.getIdToken(true);
    loginDialog.close();message='Email sign-in linked. You can use this email and new password on your iPhone.';paint();
   }else{
    await api.sendPasswordResetEmail(auth,emailField.value.trim());
    status.textContent='If this account has email sign-in, check your email for reset instructions.';
    submit.disabled=true;cancel.disabled=false;cancel.textContent='Close';return;
   }
  }catch(err){
   status.textContent=authError(err);submit.disabled=false;cancel.disabled=false;
  }finally{if(pass)pass.value='';if(confirmPass)confirmPass.value='';}
 };
}
loginDialog.addEventListener('close',()=>loginDialog.replaceChildren());
async function initialize(useLocal){
 if(phase!=='setup'||inflight)return;
 let token=session;inflight=true;message='Creating shared household…';paint();
 try{
  const data=useLocal?C.clone(localState):app.fresh();
  let old=app.getState();app.setState(data);let docs=packed();app.setState(old);
  let keys=Object.keys(docs);if(keys.length>400)throw Error('Too many records for first migration. Contact the administrator; your local data has not changed.');
  const meta=api.doc(records,'_meta');
  await api.runTransaction(db,async tx=>{let snap=await tx.get(meta);if(snap.exists())throw Error('Another device already initialized this household. Reconnect to use the shared data.');for(let k of keys)tx.set(api.doc(records,k),recordData(docs[k]));tx.set(meta,{revision:1,updatedAt:api.serverTimestamp(),updatedBy:user.uid});});
  if(token!==session)return;message='Waiting for server confirmation…';
 }catch(e){if(token===session){message=e.message;paint();}}finally{if(token===session){inflight=false;paint();}}
}
function queue(){if(!ready()){message='Shared storage is not ready.';paint();return false;}if(problem){paint();return false;}clearTimeout(clock);clock=setTimeout(flush,450);paint();return true;}
async function flush(){
 if(!ready()||inflight||problem)return;
 let initial=C.clone(base),target=packed(),keys=C.changed(initial,target);if(!keys.length){tryApply();paint();return;}
 if(keys.length>400){fail(Error('Too many changes in one operation. Download a backup.'));return;}
 let token=session;inflight=true;message='';paint();
 try{
  const result=await api.runTransaction(db,async tx=>{
   const meta=api.doc(records,'_meta'),m=await tx.get(meta);
   if(!m.exists())throw Error('Shared household is missing.');
   const snaps=await Promise.all(keys.map(k=>tx.get(api.doc(records,k))));
   const merged=C.clone(initial);
   for(let [n,k] of keys.entries()){
    let remote=docFromSnap(snaps[n]);let next=C.merge(initial[k],target[k],remote,k);
    if(next===undefined){tx.delete(api.doc(records,k));delete merged[k];}else{tx.set(api.doc(records,k),recordData(next));merged[k]=next;}
   }
   let rev=m.data().revision+1;tx.update(meta,{revision:rev,updatedAt:api.serverTimestamp(),updatedBy:user.uid});return {merged,rev};
  });
  if(token!==session)return;
  // Keep local edits made while the transaction was in flight. Merge rather than replace.
  let now=packed(),newLocal=C.applyDocChanges(target,now,result.merged);
  let next=C.unpack(newLocal,app.getState());app.setState(next);base=result.merged;
  minRevision=result.rev;revision=result.rev;refreshPending=refreshPending||!C.equal(target,result.merged);
 }catch(e){if(token===session)fail(e);}
 finally{if(token===session){inflight=false;if(!problem&&dirty())queue();else if(!problem)tryApply();paint();}}
}
async function signOut(){
 if(pending()&&!confirm('Some shared edits may not be saved. Download an unsynced backup first, or continue and leave them behind?'))return;
 if(inflight){message='Wait for the current save to finish before signing out.';paint();return;}
 if(auth){try{await api.signOut(auth);}catch(e){errorState(e);}}else{phase='local';message='';paint();}
}
window.familyCloud={get active(){return !local();},get accountId(){return user?.uid||null;},get accountName(){return user?.displayName||user?.email||null;},save:queue};
bar.addEventListener('click',async e=>{
 let a=e.target.closest('button')?.dataset.cloudAction;
 if(a==='sign-in')await signIn();
 else if(a==='account-toggle'){accountOpen=!accountOpen;paint();}
 else if(a==='email-sign-in')showAuthDialog('email');
 else if(a==='link-password')showAuthDialog('link');
 else if(a==='initialize'||a==='initialize-empty'){if(confirm('Create the shared household using '+(a==='initialize'?'this device’s existing data':'a fresh empty plan')+'?'))await initialize(a==='initialize');}
 else if(a==='sign-out')await signOut();
 else if(a==='retry'){problem=null;message='';await flush();if(!problem){try{latest=decodeSnapshot(await api.getDocsFromServer(records));tryApply();}catch(e){fail(e);}}}
 else if(a==='backup')app.downloadBackup(C.clone(app.getState()));
 else if(a==='refresh')tryApply(true);
 else if(a==='reload'&&confirm('Discard unsynced shared edits and reload the server version? Download the unsynced backup first if you need it.')){try{latest=decodeSnapshot(await api.getDocsFromServer(records));if(latest.rev===null)throw Error('Shared household missing.');problem=null;installShared(latest,true);}catch(e){fail(e);}}
});
document.addEventListener('focusout',()=>setTimeout(()=>{if(refreshPending)tryApply();},300));
window.addEventListener('beforeunload',e=>{if(pending()){e.preventDefault();e.returnValue='';}});
window.addEventListener('online',()=>{if(problem&&!String(problem.message).includes('Concurrent edit')){problem=null;queue();}});
paint();
// Restore Firebase's remembered authenticated session, but keep local mode when signed out.
if(configured){phase='loading';paint();connect().catch(e=>{phase='local';message=e.message;paint();});}
})();
