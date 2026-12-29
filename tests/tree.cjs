// Run with node tests/tree.cjs. No real library or preferences.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const prefs=new Map([['extensions.shuzhai.settingsV2',JSON.stringify({terms:[['理论','理论研究'],['文学与语言',''],['个人研究','生产'],['疑似非文献','申报表']],formats:['TXT','EPUB']})]]);
const orig=prefs.get('extensions.shuzhai.settingsV2');
const src=['templates','exchange','topics','screen'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const start=()=>{
 const c={assert,orig,prefs,oldKey:"extensions.shuzhai.settingsV2",Services:{prefs:{getStringPref:(k,v)=>prefs.get(k)??v,setStringPref:(k,v)=>{assert(k.startsWith("extensions.mondwacht.shuzhai."));prefs.set(k,v)}}}};
 vm.createContext(c);vm.runInContext(src,c);return body=>vm.runInContext(body,c)
};
let exec=start();
exec(`
assert(!configured);
assert.equal(rules.rows.length,0);

const MAIN="study";
let m=createNode(newProfile('blank'),null,'个人研究',MAIN);
m=revise(m,MAIN,{terms:'生产'});
m=revise(m,REJECT,{terms:'申报表'});
m.formats=['EPUB','TXT'];
saveTree(m);reload();
assert.equal(rules.rank(MAIN),0);
assert.equal(readPref(oldKey),orig);
assert.equal(assess("生产申报表.pdf",signals()).decision,OUT);
assert.equal(enabled.join(","),"EPUB,TXT");
for(const [id,parent,name,terms] of [
 ['a',MAIN,'生产理论','生产理论'],['b','a','马克思','马克思'],
 ['c',null,'课程','课程'],['d','c','思想史','思想史'],['e','d','马克思','马克思']]){
 m=createNode(m,parent,name,id);m=revise(m,id,{terms})
}
assert.throws(()=>createNode(m,'e','四级','f'),/三级/);
assert.throws(()=>createNode(m,'d','马克思','f'),/同一目录/);
assert.throws(()=>revise(m,'c',{parent:'e'}),/下级/);
assert.throws(()=>revise(m,'a',{parent:'a'}),/下级/);
assert.throws(()=>revise(m,'a',{parent:'d'}),/三级/);
assert.throws(()=>revise(m,'a',{parent:'missing'}),/找不到/);
assert.throws(()=>revise(m,'c',{parent:REJECT}),/排除/);
saveTree(m);reload();
assert.equal(classify('生产理论中的马克思.pdf').subject,'b');
assert.equal(classify('思想史课程中的马克思.pdf').subject,'e');
assert.equal(classify('马克思.pdf').subject,UNKNOWN);
assert.equal(classify('课程思想史.pdf').subject,'d');
assert.equal(classify('马克思.pdf','',0,compile(revise(m,'e',{priority:2}))).subject,'e');
assert.equal(matchesFilter('b',MAIN,true),true);
assert.equal(matchesFilter('e',MAIN,true),false);
assert.equal(matchesFilter('b',MAIN,false),false);
assert.equal(matchesFilter('b','b',false),true);
const stopped=compile(revise(m,'a',{on:false}));
assert(!stopped.live.has('b'));
assert.equal(classify('生产理论中的马克思.pdf','',0,stopped).subject,'e');
const changed=revise(revise(m,'a',{name:'理论史'}),'b',{parent:'c'});
saveTree(changed);reload();
assert.equal(pathLabel('b'),'课程 › 马克思');
assert.equal(pathLabel('a'),'个人研究 › 理论史');
assert.equal(readPref(oldKey),orig);
`);
exec=start();
exec(`
assert.equal(pathLabel('b'),'课程 › 马克思');
restorePrevious();
assert.equal(pathLabel('b'),'个人研究 › 生产理论 › 马克思');
assert.equal(pathLabel('e'),'课程 › 思想史 › 马克思');
assert.equal(readPref(oldKey),orig);
`);
console.log('PASS: settings isolation, limits, ancestor filters, moves, restart and rollback');
