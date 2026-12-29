const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const db=new Map(),ctx={assert,db,TextEncoder,Services:{prefs:{
  getStringPref:(k,f)=>db.get(k)??f,
  setStringPref:(k,v)=>{assert(k.startsWith("extensions.mondwacht.shuzhai."));db.set(k,v)}
}}};
vm.createContext(ctx);
for(const name of ["templates","exchange","topics","screen"])vm.runInContext(fs.readFileSync(__dirname+"/../src/"+name+".js","utf8"),ctx);
vm.runInContext(`
const profile=newProfile("art");saveTree(profile);reload();
const cases=[
 ["电子发票制度研究.pdf","摘要 关于贸易 关键词 参考文献",18,CHECK],
 ["电子发票.pdf","发票号码 纳税人识别号",1,OUT],
 ["电子发票制度研究.pdf","",0,CHECK],
 ["数据.pdf","开票日期 价税合计",1,OUT],
 ["数据.pdf","开票日期 价税合计 摘要",1,CHECK],
 ["家庭资料.pdf","甲方： 乙方：",24,CHECK],
 ["履历.docx","求职意向",0,OUT,true],
 ["文稿.pdf","摘要：关于绘画 关键词 参考文献",20,CAND],
 ["期刊.pdf","DOI 10.1234/digital.123",9,CAND],
 ["C.pdf","",170,CHECK,false,"文字过少，可能为扫描件"],
 ["学术报名表.docx","报名信息",0,CHECK,true],
 ["试题.pdf","",1,CHECK],
 ["资料.odt","",0,CHECK,true],
 ["研究报告.pdf","研究报告",55,CAND],
 ["三卷本.pdf","ISBN 978-7-01-123456-7",692,CAND],
 ["D.pdf","出版社 目录",90,CAND],
 ["新著.epub","",0,CAND],
 ["表格.docx","填表日期",0,OUT,true],
 ["AI产品实习生.doc","",0,OUT],
 ["个人简历.pdf","个人简历 求职意向",1,OUT],
 ["致谢.md","",0,CHECK],
 ["博士学位论文.pdf","学位论文",192,CAND],
 ["硕士学位论文初稿.docx","摘要 关键词",0,CHECK],
 ["匿名稿.pdf","Abstract Keywords References",17,CHECK],
 ["申请表.docx","",0,OUT],
 ["会议报名表.docx","",0,OUT],
 ["票务.pdf","订单编号",1,OUT],
 ["电影史.pptx","",0,CHECK],
 ["作品.pdf","ISSN 1000-100X",12,CAND],
 ["审核.txt","参考文献",0,CHECK]
];
for(const [name,text,pages,want,table,warning] of cases){
  const e=signals(text,pages,"测试",table,warning);
  const actual=assess(name,e);
  assert.equal(actual.decision,want,name);
  assert(actual.why.length>0);
  assert.equal(selectable({bucket:want,state:"可入库"}),want===CAND);
  assert.equal(selectable({bucket:want,state:"重复"}),false);
}
const e=signals("摘要 关键词 参考文献",4);
const custom=assess("发票制度研究.pdf",e,rules,"发票制度");
assert.equal(custom.decision,CAND);assert(custom.caution);
assert.equal(assess("附件.pdf",e,rules,"",["个人简历.pdf"]).decision,CHECK);
const a={name:"报名表.pdf",hash:"test-content",state:"可入库",signals:signals()};
recheck(a);assert.equal(a.bucket,OUT);
rememberDecision(a.hash,CAND);
const renamed={...a,name:"000.txt"};
recheck(renamed);assert.equal(renamed.bucket,CAND);
const changed={...a,hash:"changed"};recheck(changed);assert.equal(changed.bucket,OUT);
rememberDecision(a.hash,null);recheck(a);assert.equal(a.bucket,OUT);
assert.equal(readMemory().size,0);
const copy={...profile,allow:"不应导出"};
const file=shareJSON(copy,"测试");
assert(!file.includes("不应导出")&&!file.includes("test-content")&&!file.includes("发票"));
`,ctx);
console.log("PASS: 30 synthetic decision cases, reason, risk, duplicates, exception, memory and template privacy");
