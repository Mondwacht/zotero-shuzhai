const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const sample=fs.readFileSync(__dirname+'/../samples/art-reading-group.json','utf8');
function device(){
 const data=new Map();
 const c={data,sample,TextEncoder,crypto:webcrypto,assert,Services:{prefs:{
   getStringPref:(key,f)=>{assert(key.startsWith("extensions.mondwacht.shuzhai."));return data.get(key)??f},
   setStringPref:(key,v)=>{assert(key.startsWith("extensions.mondwacht.shuzhai."));data.set(key,v)}
 }}};
 vm.createContext(c);
 for(const file of ['templates','exchange','topics'])vm.runInContext(fs.readFileSync(__dirname+'/../src/'+file+'.js','utf8'),c);
 return c;
}
const sender=device(),recipient=device();
vm.runInContext(`
const art=newProfile("art");
const source=planImport(parseTemplate(sample),{},null).model;
source.nodes.find(n=>n.id===REJECT).terms="我的排除词";
source.formats=["DOCX"];
source.account="abc";source.file="/sample/local/hello.pdf";
source.nodes[1].zoteroKey="PERSONAL_KEY";
const privateModel=createNode(source,null,"保密课题","private");
const selected=new Set(compile(source).rows);
globalThis.exportText=shareJSON(privateModel,"读书会副本",selected);
for(const secret of ["保密课题","private","/sample/local/","PERSONAL_KEY","abc","DOCX","我的排除词","node-","shared-"])assert(!exportText.includes(secret),secret);
assert.equal(data.size,0);
const parsed=parseTemplate(exportText);
assert.equal(parsed.rows.length,6);
const plan=planImport(parsed,{},art);
assert.deepEqual(plan.counts,{added:3,conflict:2,skipped:1,extended:0});
assert.equal(compile(plan.model).rank('art-6'),0);
assert.equal(plan.model.nodes.find(n=>n.id==='art-6').terms,art.nodes.find(n=>n.id==='art-6').terms);
const second=planImport(parsed,{},plan.model);
assert.equal(second.counts.added,0);
const enriched=planImport(parsed,{},plan.model,true);
assert.equal(enriched.counts.extended,1);
assert.equal(planImport(parsed,{},enriched.model,true).counts.extended,0);
assert.equal(compile(enriched.model).rank('art-6'),0);
assert.equal(data.size,0);
const issues=[
 o=>o.version=99,o=>o.account="leak",o=>o.topics[0].path="/tmp/test",o=>o.topics[0].parent="t2",
 o=>o.topics[0].parent="t999",o=>o.topics[1].id="t1",o=>o.topics[0].priority=8,
 o=>o.topics[3].parent="t3",o=>o.topics[3].name="生成艺术",o=>o.topics[0].keywords=[false],
 o=>o.topics[0].enabled=1,o=>o.topics[0].name="疑似非文献",o=>o.topics[0].name="",
 o=>o.topics[0].id="__proto__",o=>o.topics=[],o=>o.topics[0].keywords=Array(5001).fill("X")];
for(const change of issues){const bad=JSON.parse(sample);change(bad);assert.throws(()=>parseTemplate(JSON.stringify(bad)))}
assert.throws(()=>parseTemplate("not-json"));assert.throws(()=>parseTemplate("国".repeat(100000)));
assert.equal(data.size,0);
globalThis.answers=["机器绘画","生成式影像","影像档案","测试篇目"].map(name=>{
 const cfg=compile(source);return pathLabel(classify(name,"",0,cfg).subject,cfg);
}).join("|");
`,sender);
recipient.file=sender.exportText;recipient.answers=sender.answers;
vm.runInContext(`
const parsed=parseTemplate(file);
const fresh=planImport(parsed,profiles);
assert(!fresh.duplicate);assert.equal(data.size,0);
saveTree(fresh.model);reload();
assert.equal(Object.keys(profiles).length,1);
assert.equal(profileName(settings.template),"读书会副本");
assert.equal(planImport(parsed,profiles).duplicate,"读书会副本");
const again=planImport(parsed,profiles,settings);assert.equal(again.counts.skipped,6);
assert.equal(answers,["机器绘画","生成式影像","影像档案","测试篇目"].map(name=>pathLabel(classify(name).subject)).join("|"));
assert.equal(shareJSON(settings,"读书会副本"),file);
restorePrevious();assert(!configured);assert.equal(Object.keys(profiles).length,0);
saveTree(newProfile("art"));reload();
saveTree(planImport(parsed,profiles,settings,true).model);reload();
assert.equal(settings.nodes.length,newProfile("art").nodes.length+3);
restorePrevious();assert.deepEqual(settings,newProfile("art"));
`,recipient);
console.log("PASS: two independent preference stores, portable rules, selective privacy, merge, duplicate detection, invalid input and undo");
