/* Live Firebase end-to-end check. Explicitly uses unique disposable audit accounts.
   Does not access real user documents. Cleans up its own documents/accounts.
   Never log passwords, email addresses, UID values or tokens. */
const {chromium}=require('playwright');
const {randomBytes}=require('node:crypto');
const assert=require('node:assert/strict');
const nonce=randomBytes(12).toString('hex');
const credentials=['a','b'].map(k=>({email:`audit-${nonce}-${k}@example.com`,password:randomBytes(24).toString('base64url')+'a1!'}));
const url='http://127.0.0.1:8921/';
async function login(page,c,signup=false,atForm=false){
 if(!atForm){await page.goto(url);await page.getByRole('button',{name:'Configurações',exact:true}).click()}
 await page.locator('#fbEmail').waitFor({timeout:30000});console.log(signup?'Signup form ready':'Login form ready');
 if(signup)await page.getByRole('button',{name:'Criar uma conta',exact:true}).click();
 await page.locator('#fbEmail').fill(c.email);
 await page.locator('#fbPass').fill(c.password);
 await page.locator('form button[type=submit]').click();
 try{
  await page.waitForFunction(()=>!!window.miAccountEmail||(/Não foi possível|Sem conexão|Muitas tentativas|Já existe/.test(document.querySelector('#fbMsg')?.textContent||'')),{},{timeout:35000});
 }catch{const state=await page.evaluate(()=>({emailFilled:!!document.querySelector('#fbEmail')?.value,passwordFilled:!!document.querySelector('#fbPass')?.value,message:document.querySelector('#fbMsg')?.textContent||'',tab}));throw Error('Auth timed out: '+JSON.stringify(state))}
 if(!await page.evaluate(()=>!!window.miAccountEmail))throw Error('Auth rejected: '+await page.locator('#fbMsg').textContent());
 await page.getByRole('heading',{name:'Conta individual',exact:true}).waitFor({timeout:30000});console.log('Authenticated UI ready');
 await page.waitForFunction(()=>document.querySelector('#fbStatus')?.textContent.includes('Sincronizado com a nuvem'),{},{timeout:30000});
}
async function cloud(page){
 return page.evaluate(async()=>{const {getAuth}=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');return getAuth().currentUser?.uid});
}
async function cleanup(page,expected){
 if(!page)return false;
 try{return await page.evaluate(async email=>{
  const {getAuth,deleteUser}=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');
  const {getFirestore,doc,deleteDoc}=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
  const user=getAuth().currentUser;
  if(!user||user.email!==email)return false;
  await window.fbSync();
  await deleteDoc(doc(getFirestore(),'users',user.uid,'idiomas','data'));
  await deleteUser(user);return true;
 },expected.email)}catch{console.error('Cleanup of disposable account failed; owner can remove synthetic audit account in Firebase Authentication.');process.exitCode=1;return false}
}
(async()=>{
 const browser=await chromium.launch({headless:true});let a,b,a2;let cleanA;
 try{
  a=await(await browser.newContext()).newPage();b=await(await browser.newContext()).newPage();a2=await(await browser.newContext()).newPage();
  await login(a,credentials[0],true);cleanA=a;
  await login(b,credentials[1],true);
  const uidA=await cloud(a),uidB=await cloud(b);assert(uidA&&uidB&&uidA!==uidB);console.log('PASS real signup and independent authenticated accounts');
  await a.evaluate(async()=>{startLanguage('en');S.done.en0=true;roadmapToggle(0,0);save();await window.fbSync()});
  await a.waitForFunction(()=>S.done.en0);
  assert.equal(await b.evaluate(()=>!!S.done.en0||roadmapDone(0,0)),false);
  const forbidden=await b.evaluate(async uid=>{
   const {getFirestore,doc,getDocFromServer,setDoc}=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
   const ref=doc(getFirestore(),'users',uid,'idiomas','data');let read=false,write=false;try{await getDocFromServer(ref)}catch(e){read=e.code==='permission-denied'}try{await setDoc(ref,{state:'{}',t:Date.now()})}catch(e){write=e.code==='permission-denied'}return read&&write
  },uidA);assert(forbidden);console.log('PASS cross-account real Firestore read/write denied');
  await login(a2,credentials[0]);cleanA=a2;
  await a2.waitForFunction(()=>S.done.en0===true&&roadmapDone(0,0),{},{timeout:30000});
  assert.equal(await b.evaluate(()=>!!S.done.en0),false);console.log('PASS real sync across two isolated browser contexts');
  await a2.evaluate(()=>goTab('conta'));await a2.getByRole('button',{name:'Sair da conta',exact:true}).click();
  await a2.waitForFunction(()=>profileKey===GUEST_KEY,{},{timeout:20000});
  assert.equal(await a2.evaluate(()=>!!S.done.en0||roadmapDone(0,0)),false);
  await a2.getByRole('button',{name:'Configurações',exact:true}).click();await a2.locator('#fbEmail').waitFor({timeout:20000});console.log('PASS logout does not expose account progress');
  await login(a2,credentials[0],false,true);await a2.waitForFunction(()=>S.done.en0===true,{},{timeout:30000});console.log('PASS login after logout retains progress');
 }finally{if(!await cleanup(cleanA||a,credentials[0])&&cleanA!==a)await cleanup(a,credentials[0]);await cleanup(b,credentials[1]);await browser.close()}
})().catch(e=>{console.error('FAIL live Firebase E2E:',e.name, credentials.reduce((msg,c)=>msg.replaceAll(c.password,'[redacted]'),String(e.message).split('\n')[0]).replace(/audit-[a-z0-9-]+@example\.com/g,'[test-account]').slice(0,200));process.exitCode=1});
