const other="待分类";
const types = ["图书","期刊论文","学位论文","其他与待核"];
const formats=[
  ["常用阅读格式",["PDF","EPUB"]],
  ["论文与文稿",["DOCX","DOC","WPS","ODT","RTF","PAGES","TXT","MD"]],
  ["中文学术资料",["CAJ","NH","KDH"]],
  ["其他电子书",["MOBI","AZW","AZW3","DJVU","DJV","FB2"]],
  ["讲稿与课件",["PPTX","PPT"]]
];
const supported=formats.flatMap(g=>g[1]);
const extension=p=>p.split(".").pop().toUpperCase();
const nonlit="疑似非文献";
const rejectTerms="简历、实习生、aigc全文报告、查重报告、检测报告、个人履历、报销单、行程单、发票、收据、水单、订单详情、成绩单、准考证、申请表、报名表、登记表、考核表、年度考核、立项名单、通知书、录取通知、试卷扫描、作业扫描、学情分析、会议手册、参会回执、证明材料、身份证、缴费、个人信息表、体检报告、保险单、劳动合同、银行卡、机票、车票、入场券、邀请函、课表、电子客票、准予毕业、一寸照、奖学金申请";
function splitTerms(text) {
  const result=new Map();
  for (const raw of text.split(/[，,、;；\n]+/)) {
    const word=raw.trim();
    if (word && !result.has(norm(word))) result.set(norm(word),word);
  }
  return Array.from(result.values());
}
function norm(str) {
  return str.normalize("NFKC").toLowerCase().replace(/[_‐‑–—-]+/g," ").replace(/\s+/g," ");
}
function hit(txt,key) {
  const k=norm(key).trim();
  if (!k) return false;
  if (/^[a-z0-9 ]+$/.test(k)) return new RegExp("(^|[^a-z])"+k.replace(/ +/g," +")+"(?=$|[^a-z])").test(txt);
  return txt.replace(/ /g,"").includes(k.replace(/ /g,""));
}
function inferType(name,combined,pages) {
  let type=types[3];
  if (/\.(epub|mobi|azw3?|fb2)$/i.test(name)) type=types[0];
  else if (/(博士|硕士|碩士)(研究生)?(学位|學位)?(论文|論文)|学位论文|dissertation|ph\.?d\.? thesis|master.s thesis/.test(combined)) type=types[2];
  else if (/图书在版编目|版权页|isbn[ :\d]|出版社|出版公司|著作集|全集|文集|专著|university press/.test(combined) || pages>=100) type=types[0];
  else if (/期刊|学报|第\s*\d+\s*期|journal of|vol\.?\s*\d+|issn|doi\s*[:：]?\s*10\.|10\.\d{4,9}\//.test(combined)) type=types[1];
  return type;
}

// Beta 3 never writes older snapshots. Only known templates can be activated.
const ns="extensions.mondwacht.shuzhai.", treeKey=ns+"templatesV5", backupKey=ns+"previousV5";
const REJECT="reject", UNKNOWN="unassigned";
const rootName="书斋 · Shuzhai";
const priorityNames=["普通","优先","最高"];
const choices=[],enabled=[];
let rules,settings,profiles,configured;
function readPref(key,fallback=""){return Services.prefs.getStringPref(key,fallback)}
function writeDev(key,value){
  if(!key.startsWith(ns)) throw Error("禁止修改正式版配置");
  Services.prefs.setStringPref(key,value);
}
function clone(x){return JSON.parse(JSON.stringify(x))}
function newProfile(id){
  if(!templateById(id))throw Error("请选择可用的分类模板");
  return {template:id,version:3,nodes:templateNodes(id),formats:["PDF","EPUB"]};
}
function defaultKeywords(id,template){
  if(id===REJECT)return rejectTerms;
  if(isImported(template))return undefined;
  return templateNodes(template).find(n=>n.id===id)?.terms;
}
function compile(model){
  if(model.version!==3||!Array.isArray(model.nodes)||!Array.isArray(model.formats)||
     !model.formats.length||model.formats.some(f=>!supported.includes(f))) throw Error("无法识别配置或扫描格式");
  const map=new Map(),siblings=new Set(),children=new Map();
  for(const item of model.nodes){
    const {id,parent,name,terms,on}=item;
    if(typeof id!=="string"||!id||map.has(id)||id===UNKNOWN||typeof terms!=="string"||
       typeof on!=="boolean"||typeof name!=="string"||!name.trim()||name===other||
       (name===nonlit&&id!==REJECT)) throw Error("无效的主题编号或名称");
    if(item.priority!=null&&![0,1,2].includes(item.priority))throw Error("优先级无效");
    if(parent===REJECT||id===REJECT&&(parent!==null||name!==nonlit)) throw Error("排除规则必须单独保留");
    const key=JSON.stringify([parent,norm(name.trim())]);
    if(siblings.has(key)) throw Error("同一目录中已经有这个名称");
    siblings.add(key);map.set(id,item);
    if(!children.has(parent)) children.set(parent,[]);
    children.get(parent).push(item);
  }
  if(!map.has(REJECT))throw Error("缺少内置规则");
  const chains=new Map(),paths=new Map([[UNKNOWN,other]]),live=new Set(),tokens=new Map();
  for(const item of map.values()){
    const chain=[];
    for(let cur=item;cur;cur=map.get(cur.parent)){
      if(chain.includes(cur)) throw Error("不能把主题移到自身或其下级中");
      chain.unshift(cur);
      if(cur.parent!==null&&!map.has(cur.parent)) throw Error("找不到上级主题");
    }
    if(chain.length>3)throw Error("移动后会超过三级，请选择更高一级的目录");
    chains.set(item.id,chain);
    paths.set(item.id,chain.map(c=>c.name).join(" › "));
    if(chain.every(c=>c.on))live.add(item.id);
    tokens.set(item.id,splitTerms(item.terms));
  }
  const group=n=>n.id===REJECT?1:0;
  const order=[];
  function visit(parent){
    for(const n of (children.get(parent)||[]).sort((a,b)=>group(a)-group(b))){
      order.push(n.id);visit(n.id);
    }
  }
  visit(null);
  const rows=order.filter(id=>live.has(id)&&id!==REJECT);
  const under=(id,parent)=>chains.get(id)?.some(n=>n.id===parent)||false;
  const ranks=new Map();
  for(const id of order){
    const n=map.get(id);
    ranks.set(id,n.priority??ranks.get(n.parent)??0);
  }
  const rank=id=>ranks.get(id)??0;
  return {map,chains,paths,live,children,tokens,order,rows,under,rank};
}
function revise(model,id,properties){
  const next=clone(model);
  const item=next.nodes.find(n=>n.id===id);
  if(!item)throw Error("找不到主题");
  for(const prop of ["name","parent","on","terms","priority"]){
    if(Object.hasOwn(properties,prop))item[prop]=properties[prop];
  }
  compile(next);
  return next;
}
function cleanName(value){
  const name=value.trim();
  if(!name||name.length>32||/[›\r\n]/.test(name)||[other,nonlit].includes(name))
    throw Error("请填写 1–32 字的主题名，不能含路径分隔符或使用保留名称");
  return name;
}
function createNode(model,parent,value,id){
  const next=clone(model);
  next.nodes.push({id,parent,name:cleanName(value),terms:"",on:true});
  compile(next);
  return next;
}
// Keep V4 (including any retired profile) untouched, even after save and undo.
function readSnapshot(key,oldSuffix){
  const raw=readPref(key)||readPref(ns+oldSuffix);
  if(!raw)return {profiles:{}};
  const stored=JSON.parse(raw);
  const available={};
  for(const [id,item] of Object.entries(stored.profiles||{})){
    if((templateById(id)||isImported(id))&&item?.template===id)available[id]=item;
  }
  const current=Object.hasOwn(available,stored.current)?stored.current:null;
  return {current,profiles:available};
}
function recoverable(){
  const prior=readSnapshot(backupKey,"previousV4");
  if(prior.current)return prior;
  return JSON.parse(readPref(backupKey)||"{}").empty?{empty:true}:null;
}
function saveTree(model,otherProfiles=profiles){
  if(!templateById(model.template)&&!isImported(model.template))throw Error("请先选择分类模板");
  const all={...otherProfiles,[model.template]:model};
  for(const item of Object.values(all))compile(item);
  const serialized=JSON.stringify({current:model.template,profiles:all});
  if(serialized.length>220000)throw Error("设置内容过长，请精简关键词");
  const prev=readSnapshot(treeKey,"templatesV4");
  if(JSON.stringify(prev)!==serialized){
    const oldBackup=readPref(backupKey);
    writeDev(backupKey,JSON.stringify(prev.current?prev:{current:null,profiles:{},empty:true}));
    try{writeDev(treeKey,serialized)}catch(e){writeDev(backupKey,oldBackup);throw e}
    return;
  }
  writeDev(treeKey,serialized);
}
function restorePrevious(){
  const prior=recoverable();
  if(!prior)throw Error("还没有上次保存的设置");
  if(prior.empty){
    const current=readPref(treeKey);
    writeDev(treeKey,"{}");writeDev(backupKey,current);
  }else saveTree(prior.profiles[prior.current],prior.profiles);
  reload();
}
function reload(){
  const data=readSnapshot(treeKey,"templatesV4");
  profiles=data.profiles;
  configured=!!data.current;
  settings=configured?clone(profiles[data.current]):newProfile("blank");
  if(!configured){
    const raw=readPref(ns+"standaloneFormats","[]");
    const selected=supported.filter(ext=>JSON.parse(raw).includes(ext));
    if(selected.length)settings.formats=selected;
  }
  rules=compile(settings);
  choices.splice(0,choices.length,...rules.rows,UNKNOWN);
  enabled.splice(0,enabled.length,...settings.formats);
}
const pathLabel=(id,cfg=rules)=>cfg.paths.get(id)||other;
const matchesFilter=(id,filter,nested=true,cfg=rules)=>!filter||id===filter||(nested&&cfg.under(id,filter));
function classify(name,excerpt="",pages=0,cfg=rules){
  const title=norm(name.replace(/\.[a-z0-9]{1,6}$/i,""));
  const first=norm(excerpt.slice(0,2200)),scores=new Map();
  for(const id of cfg.rows){
    let score=0,top="",fallback="";
    for(const term of cfg.tokens.get(id)){
      if(hit(title,term)){score+=6;top=top||term}
      else if(first&&hit(first,term)){score++;fallback=fallback||term}
    }
    if(score)scores.set(id,{score,keyword:top||fallback});
  }
  // A child needs its own match. Matching ancestors provide context.
  const candidates=[];
  for(const [id,match] of scores){
    const chain=cfg.chains.get(id);
    const priority=cfg.rank(id);
    const strength=chain.reduce((sum,n)=>sum+(scores.get(n.id)?.score||0),0);
    candidates.push({id,priority,strength,depth:chain.length,keyword:match.keyword});
  }
  candidates.sort((a,b)=>b.priority-a.priority||b.strength-a.strength||b.depth-a.depth);
  // Resolve identically named leaves by the evidence in their parent paths.
  // A different user-assigned rank breaks an otherwise ambiguous tie.
  let winner=candidates[0],ambiguous=false;
  if(winner){
    const peers=candidates.filter(x=>x.priority===winner.priority&&norm(cfg.map.get(x.id).name)===norm(cfg.map.get(winner.id).name));
    peers.sort((a,b)=>b.strength-a.strength);
    winner=peers[0];
    ambiguous=peers.length>1&&peers[1].strength===winner.strength;
  }
  return {subject:!winner||ambiguous?UNKNOWN:winner.id,keyword:winner?.keyword,
    type:inferType(name,title+" "+first),ambiguous:!!ambiguous};
}
function combine(a,b){
  if(a===UNKNOWN)return b;
  if(b===UNKNOWN)return a;

  if(rules.rank(a)!==rules.rank(b))return rules.rank(a)>rules.rank(b)?a:b;
  if(rules.under(b,a))return b;
  if(rules.under(a,b))return a;
  return b;
}
reload();
