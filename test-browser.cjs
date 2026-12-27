const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({headless:true});
try{
const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
await context.route(/^https?:\/\/(?!127\.0\.0\.1)/,route=>route.abort());
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:8921/');
await page.getByRole('button',{name:'Iniciar curso',exact:true}).waitFor();
for(const lang of ['en','ko','es','ja']){
 await page.evaluate(l=>{setLang(l);goTab('inicio')},lang);
 await page.getByRole('button',{name:'Iniciar curso',exact:true}).click();
 await page.evaluate(()=>{openCourse(courseOrder()[0]);chooseStage('quiz')});
 await page.getByRole('button',{name:'Começar avaliação'}).click();
 while(await page.evaluate(()=>!courseRun.finished)){
  const q=await page.evaluate(()=>courseRun.questions[courseRun.index]);
  if(q.opts)await page.getByRole('button',{name:q.answer,exact:true}).click();
  else{await page.locator('#courseAnswer').fill(q.answer);await page.getByRole('button',{name:'Conferir',exact:true}).click()}
  await page.getByRole('button',{name:'Continuar →',exact:true}).click();
 }
 await page.getByRole('button',{name:'Concluir aula',exact:true}).click();
 assert(await page.evaluate(l=>!!S.done[l+courseOrder()[0]],lang));
 for(const tab of ['inicio','aulas','estudos','revisao','biblioteca','boletim','dict','gramatica','pratica','dicas','escrita','papel','vocab']){
   await page.evaluate(t=>goTab(t),tab);
   assert((await page.locator('#app').innerText()).length>10);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),lang+' '+tab+' overflow');
 }

 await page.evaluate(()=>openCourse(EXPANSION_START[S.lang],'intro'));
 await page.getByText('Erro comum',{exact:true}).waitFor();
 await page.evaluate(()=>chooseStage('quiz'));
 await page.getByRole('button',{name:'Começar avaliação'}).click();
 assert.equal(await page.evaluate(()=>courseRun.questions.length),8);
 while(await page.evaluate(()=>!courseRun.finished)){
  const q=await page.evaluate(()=>courseRun.questions[courseRun.index]);
  if(q.opts)await page.getByRole('button',{name:q.answer,exact:true}).click();
  else{await page.locator('#courseAnswer').fill(q.answer);await page.getByRole('button',{name:'Conferir',exact:true}).click()}
  await page.getByRole('button',{name:'Continuar →',exact:true}).click();
 }
 await page.getByRole('button',{name:'Concluir aula',exact:true}).click();
 await page.evaluate(()=>goTab('dict'));
 const term=await page.evaluate(()=>GLOSSARY_26[S.lang][0][0]);
 await page.locator('#dictSearch').fill(term);
 assert(await page.locator('details[open]').getByText(term,{exact:true}).isVisible());
 await page.evaluate(()=>{goTab('pratica');idiomaAbrir('dialogo')});
 await page.locator('#app select').selectOption({label:'Resolver uma compra'});
 await page.getByRole('button',{name:'Mostrar tradução',exact:true}).click();
 assert(await page.getByText('Com licença',{exact:false}).isVisible());
 await page.evaluate(()=>goTab('boletim'));
 await page.getByText('Evolução dos últimos 30 dias',{exact:true}).click();
 assert(await page.getByText('Revisão prioritária',{exact:true}).isVisible());
 console.log('PASS expansion browser',lang);

 await page.evaluate(()=>{goTab('aulas');roadmapOpen=5;render()});
 await page.getByRole('button',{name:'Registrar prática',exact:true}).first().click();
 assert(await page.evaluate(()=>roadmapDone(5,0)));
 await page.getByRole('button',{name:'✓ Prática registrada',exact:true}).click();
 assert(!(await page.evaluate(()=>roadmapDone(5,0))));
 await page.evaluate(()=>{openCourse(CURRICULUM_START[S.lang]+11,'intro')});
 await page.getByText('Erro comum',{exact:true}).waitFor();
 await page.evaluate(()=>{chooseStage('quiz');beginCourseQuiz('lesson',CURRICULUM_START[S.lang]+11)});
 assert.equal(await page.evaluate(()=>courseRun.questions.length),8);
 while(await page.evaluate(()=>!courseRun.finished)){
  const q=await page.evaluate(()=>courseRun.questions[courseRun.index]);
  if(q.opts)await page.getByRole('button',{name:q.answer,exact:true}).click();
  else{await page.locator('#courseAnswer').fill(q.answer);await page.getByRole('button',{name:'Conferir',exact:true}).click()}
  await page.getByRole('button',{name:'Continuar →',exact:true}).click();
 }
 await page.getByRole('button',{name:'Concluir aula',exact:true}).click();
 await page.evaluate(()=>goTab('boletim'));
 await page.getByText('Trilha de competências por etapa',{exact:true}).click();
 assert(await page.getByText('Aulas concluídas e práticas registradas',{exact:false}).isVisible());
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 console.log('PASS curriculum browser',lang);
 console.log('PASS mobile',lang);
}
await page.setViewportSize({width:1280,height:800});
for(const tab of ['inicio','aulas','estudos','revisao','biblioteca','boletim','conta']){await page.evaluate(t=>goTab(t),tab);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),tab+' desktop overflow')}
console.log('PASS desktop');
await page.evaluate(()=>{miSwitchProfile('test-a');startLanguage('en');S.done.en0=true;save();miSwitchProfile('test-b')});
assert.equal(await page.evaluate(()=>!!S.done.en0),false);await page.evaluate(()=>{miSwitchProfile('test-a');goTab('conta')});
const dp=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar backup'}).click();const dl=await dp;await dl.saveAs('/tmp/mi-audit-fixture.json');
await page.evaluate(()=>{S.done.en0=false;save()});
page.on('dialog',d=>d.accept());await page.locator('#backupInput').setInputFiles('/tmp/mi-audit-fixture.json');await page.waitForFunction(()=>S.done.en0===true);
await page.evaluate(()=>{miSwitchProfile('test-b');goTab('conta')});
await page.locator('#backupInput').setInputFiles('/tmp/mi-audit-fixture.json');await page.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('outro perfil'));
console.log('PASS backup and profile isolation');
await page.evaluate(()=>{miSwitchProfile(null);setLang('ja')});await page.reload();assert(await page.evaluate(()=>S.lang==='ja'&&S.done.ja8));
await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
await context.setOffline(true);await page.reload();assert(await page.evaluate(()=>S.done.ja8));assert(await page.getByText('Sem internet agora',{exact:false}).isVisible());console.log('PASS offline cached navigation and persistence');
assert.deepEqual(errors,[]);console.log('PASS no page errors');
fs.unlinkSync('/tmp/mi-audit-fixture.json');
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
