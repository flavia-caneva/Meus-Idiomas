/* Run with node test-audit.cjs. Pure JS and render-string regression tests;
   DOM, storage and browser APIs are isolated stubs, not live Firebase. */
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),store=new Map(),nodes=new Map();
function element(){return {innerHTML:'',textContent:'',style:{},classList:{toggle(){}},setAttribute(){},removeAttribute(){},content:{querySelector(){return null},querySelectorAll(){return []}},click(){},focus(){}}}
let exported;const document={documentElement:{dataset:{}},querySelector(s){if(!nodes.has(s))nodes.set(s,element());return nodes.get(s)},getElementById(s){return this.querySelector('#'+s)},createElement(tag){const e=element();if(tag==='a')e.click=()=>{exported=require('node:buffer').resolveObjectURL(e.href)};return e}};
const c=vm.createContext({console,document,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},navigator:{onLine:true},setTimeout(){},clearTimeout(){},confirm:()=>true,alert(){},Blob,URL,Intl,addEventListener(){},scrollTo(){}});
c.window=c;
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
for(const [,attrs,src] of scripts){if(attrs.includes('module')){new vm.Script(src.replace(/^import .*;$/gm,''));continue;}new vm.Script(src).runInContext(c)}
const run=s=>vm.runInContext(s,c);
const check=(name,fn)=>{fn();console.log('PASS',name)};
check('syntax and initial render',()=>assert.match(document.querySelector('#app').innerHTML,/Iniciar curso/));
check('four curricula and answer keys',()=>{const stats=JSON.parse(run('JSON.stringify(Object.entries(LANGS).map(([k,l])=>({lang:k,lessons:l.lessons.length,words:l.dict.length,expressions:l.lessons.reduce((s,x)=>s+x.items.length,0),meta:COURSE_META[k].length,bad:COURSE_META[k].filter(m=>m.q&&(!m.q.options.includes(m.q.answer)||new Set(m.q.options).size!==m.q.options.length)).length})))'));console.log(stats);assert(stats.every(r=>r.lessons===r.meta&&r.bad===0))});
for(const lang of ['en','ko','es','ja']){
 check(lang+' course activation, assessment and completion',()=>{run(`setLang('${lang}');startLanguage('${lang}');openCourse(courseOrder()[0]);chooseStage('quiz');beginCourseQuiz('lesson',courseOrder()[0]);while(!courseRun.finished){courseAnswer(courseRun.questions[courseRun.index].answer);courseNext()}finishCourseLesson()`);assert(run(`S.done['${lang}'+courseOrder()[0]]`))});
 check(lang+' 13 render strings',()=>{for(const tab of ['inicio','aulas','estudos','revisao','biblioteca','boletim','dict','gramatica','pratica','dicas','escrita','papel','vocab']){run(`goTab('${tab}')`);assert(document.querySelector('#app').innerHTML.length>10)}});
 check(lang+' all questions structurally valid',()=>{assert(run("L().lessons.every((_,i)=>lessonQuestions(i).every(q=>typeof q.answer==='string'&&q.answer.length&&(!q.opts||q.opts.includes(q.answer))))"))});
}
check('profile isolation and persistence',()=>{run("miSwitchProfile('test-a');startLanguage('en');S.done.en0=true;save();miSwitchProfile('test-b')");assert.equal(run('!!S.done.en0'),false);run("miSwitchProfile('test-a')");assert(run('S.done.en0'))});
check('last-write-wins favorite unmark',()=>{assert.equal(run("markFlag('fav','enhello',true);var remote=miReadCurrent();markFlag('fav','enhello',false);applyCloudState(remote);S.fav.enhello"),false)});
check('dedup events and distinct exam cycles',()=>{assert.equal(run("unirArrays([{id:'x',ts:1}],[{id:'x',ts:1},{id:'y',ts:2}],'courseEvents').length"),2);assert.equal(run("unirArrays([{lang:'en',ciclo:1,tentativa:1,nota:5}],[{lang:'en',ciclo:2,tentativa:1,nota:5}],'quiz').length"),2)});
check('backup same owner validation and merge',()=>{assert(run("var bk={format:'meus-idiomas-backup',version:1,owner:backupOwner(),state:miReadCurrent()};validateBackup(bk,backupOwner()).done.en0"));assert.throws(()=>run("validateBackup(bk,'other-profile')"),/outro perfil/);assert.throws(()=>run("validateBackup({...bk,state:{done:[]}},backupOwner())"),/inválida/)});
check('backup controls render',()=>{run("goTab('conta')");assert.match(document.querySelector('#app').innerHTML,/Exportar backup/);assert.match(document.querySelector('#app').innerHTML,/backupInput/)});
check('final exam recovery delay enforced',()=>{assert(run("S.examCycles.en1={ciclo:2,desde:'2099-01-01'};provaInfo('en','final',1).repete"))});
check('prototype pollution protection',()=>{assert.equal(run("unirEstados({},JSON.parse('{\"__proto__\":{\"polluted\":true}}'));({}).polluted"),undefined)});
check('service worker syntax and manifest',()=>{new vm.Script(fs.readFileSync('sw.js','utf8'));const m=JSON.parse(fs.readFileSync('manifest.webmanifest'));assert.equal(m.display,'standalone');assert.equal(m.icons.length,2)});

check('2.5 immutable curriculum, dictionary and dialog records',()=>{
 const old=run("JSON.stringify(Object.entries(LANGS).map(([k,l])=>[k,l.lessons.slice(0,EXPANSION_START[k]),l.dict,COURSE_META[k].slice(0,EXPANSION_START[k]),ID_DIALOGOS[k].slice(0,3)]))");
 assert.equal(require('node:crypto').createHash('sha256').update(old).digest('hex'),'f7f847e9caf246e7aecb321d60eed0496a5a56beca0f479694f0b9cadee9edfc');
});
for(const lang of ['en','es','ko','ja']){
 check(lang+' expansion: five lessons, 40 question instances, 10 terms and two dialogues',()=>{
  run(`setLang('${lang}');startLanguage('${lang}')`);
  assert.equal(run('CURRICULUM_START[S.lang]-EXPANSION_START[S.lang]'),5);
  assert.equal(run('GLOSSARY_26[S.lang].length'),10);
  assert.equal(run('ID_DIALOGOS[S.lang].length'),5);
  assert(run('courseOrder().every((i,j,a)=>j===0||COURSE_META[S.lang][i].level>=COURSE_META[S.lang][a[j-1]].level)'));
  assert(run('L().lessons.slice(EXPANSION_START[S.lang],CURRICULUM_START[S.lang]).every((l,j)=>l.items.length===4&&lessonQuestions(j+EXPANSION_START[S.lang]).length===8)'));
  run('openCourse(EXPANSION_START[S.lang],"intro")');assert.match(document.querySelector('#app').innerHTML,/Erro comum/);
  run('chooseStage("quiz");beginCourseQuiz("lesson",EXPANSION_START[S.lang]);while(!courseRun.finished){courseAnswer(courseRun.questions[courseRun.index].answer);courseNext()}');
  assert.equal(run('courseRun.score'),8);run('finishCourseLesson()');
  run('goTab("dict");dictQ=GLOSSARY_26[S.lang][0][0];render()');assert.match(document.querySelector('#app').innerHTML,/Vocabulário complementar · [1-9]/);
  run('goTab("pratica");idiomaAbrir("dialogo");idiomaDialogoMudar(4);extraShow=true;render()');assert.match(document.querySelector('#app').innerHTML,/Resolver uma compra/);
  run('goTab("boletim")');assert.match(document.querySelector('#app').innerHTML,/Evolução dos últimos 30 dias/);
  assert(run('(()=>{let qs=balancedChallenge([EXPANSION_START[S.lang],EXPANSION_START[S.lang]+4]);return qs.length===10&&new Set(qs.map(q=>q.qid)).size===10&&["grammar","reading","translation","listen","writing"].every(k=>qs.some(q=>q.kind===k))})()'));
 });
}
check('repeated mistakes first; resolved error drops from queue',()=>{
 run("setLang('en');var qA=mkQuestion(EXPANSION_START.en,'translation',0),qB=mkQuestion(EXPANSION_START.en,'translation',1);var tm=Date.now()+1000;S.courseEvents.push(...[qA,qA,qB].map((q,j)=>({id:'priority-'+j,ts:tm+j,day:hojeISO(),lang:'en',kind:'answer',qid:q.qid,skill:q.kind,question:q,ok:false})))");
 assert.equal(run('courseMissed()[0].qid'),run('qA.qid'));
 run("S.courseEvents.push({id:'priority-correct',ts:tm+4,day:hojeISO(),lang:'en',kind:'answer',qid:qA.qid,skill:qA.kind,question:qA,ok:true})");
 assert(run('!courseMissed().some(e=>e.qid===qA.qid)'));
});
check('glossary search without Portuguese accents',()=>{run("setLang('en');dictQ='consulta'");assert(run("glossaryRows().some(w=>w[0]==='appointment')"))});


check('2.6 immutable curriculum, original dictionary and dialogues',()=>{
 const old=run("JSON.stringify(Object.entries(LANGS).map(([k,l])=>[k,l.lessons.slice(0,CURRICULUM_START[k]),l.dict,COURSE_META[k].slice(0,CURRICULUM_START[k]),ID_DIALOGOS[k]]))");
 assert.equal(require('node:crypto').createHash('sha256').update(old).digest('hex'),'88a597c9e61ea1011c08c13934658398741176cbf7c74bc7409207458b5ccbbf');
});
for(const lang of ['en','es','ko','ja'])check(lang+' six curriculum bands, portfolio, and new assessments',()=>{
 run(`setLang('${lang}');startLanguage('${lang}');goTab('aulas')`);
 assert.equal(run('L().lessons.length-CURRICULUM_START[S.lang]'),12);
 assert(run('ROADMAP_27[S.lang].length===6&&ROADMAP_27[S.lang].every(r=>r.length===7&&r.every(Boolean))'));
 assert(run('Array.from({length:6},(_,b)=>COURSE_META[S.lang].filter(m=>m.band===b).length).every(n=>n===2)'));
 assert(run('courseOrder().every((i,j,a)=>j===0||curriculumBand(S.lang,i)>=curriculumBand(S.lang,a[j-1]))'));
 assert(run('L().lessons.slice(CURRICULUM_START[S.lang]).every((l,j)=>l.items.length===4&&lessonQuestions(j+CURRICULUM_START[S.lang]).length===8)'));
 assert.match(document.querySelector('#app').innerHTML,/Portfólio de comunicação/);
 for(let band=0;band<6;band++){run(`roadmapToggle(${band},0)`);assert(run(`roadmapDone(${band},0)`));}
 run('roadmapToggle(5,0)');assert(!run('roadmapDone(5,0)'));
 run('openCourse(CURRICULUM_START[S.lang]+11,"quiz");beginCourseQuiz("lesson",CURRICULUM_START[S.lang]+11);while(!courseRun.finished){courseAnswer(courseRun.questions[courseRun.index].answer);courseNext()}');
 assert.equal(run('courseRun.score'),8);run('finishCourseLesson()');
 run('goTab("boletim")');assert.match(document.querySelector('#app').innerHTML,/Trilha de competências por etapa/);
});
check('curriculum portfolio is account-scoped and persists',()=>{
 run("miSwitchProfile('roadmap-a');startLanguage('en');roadmapToggle(0,0);miSwitchProfile('roadmap-b')");
 assert(!run('roadmapDone(0,0)'));run("miSwitchProfile('roadmap-a')");assert(run('roadmapDone(0,0)'));
 run("miSwitchProfile('test-a')");
});

(async()=>{
 run("miSwitchProfile('test-a');goTab('conta');exportBackup()");
 assert(exported instanceof Blob);
 const blobText=await exported.text();assert.equal(JSON.parse(blobText).owner,'test-a');
 run("S.done.en0=false;save()");
 c.backupInput={files:[new Blob([blobText])],value:'file'};
 await run('restoreBackup(backupInput)');
 assert(run('S.done.en0'));console.log('PASS actual backup serialization and restore function (stub DOM/storage)');
 run("miSwitchProfile('test-b');goTab('conta')");
 await run('restoreBackup(backupInput)');assert.match(document.querySelector('#backupStatus').textContent,/outro perfil/);console.log('PASS actual wrong-owner restore rejection');
 console.log('All isolated checks passed. No live authentication, browser, audio, service worker lifecycle or Firestore test is represented by this output.');
})().catch(err=>{console.error(err);process.exitCode=1});
