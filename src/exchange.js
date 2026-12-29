// Public interchange format, independent of Zotero's local data model.
const MAX_BYTES=256*1024;
function transferID(prefix){
  return prefix+Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,"0")).join("");
}
const isImported=id=>/^shared-[0-9a-f]{32}$/.test(id);
function profileName(id,store=profiles){
  return templateById(id)?.label||store[id]?.label||"未选模板";
}
function transferText(value,max){
  if(typeof value!=="string"||!value.trim()||value.length>max||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(value))
    throw Error("名称或关键词为空、过长或含不可见控制字符");
  return value.trim();
}
function shareName(str){return transferText(str,48)}
function checkFields(obj,fields){
  if(!obj||typeof obj!=="object"||Array.isArray(obj)||Object.keys(obj).length!==fields.length||
     !fields.every(f=>Object.hasOwn(obj,f)))throw Error("模板字段缺失或包含不支持的内容");
}
function parseTemplate(text){
  if(typeof text!=="string"||text.length>MAX_BYTES||new TextEncoder().encode(text).length>MAX_BYTES)
    throw Error("文件超过 256 KB，请分批分享");
  let file;
  try{file=JSON.parse(text.replace(/^\uFEFF/,""))}catch{throw Error("无法读取 JSON，请检查是否复制完整")}
  checkFields(file,["kind","version","name","topics"]);
  if(file.kind!=="shuzhai-template"||file.version!==1)throw Error("不是受支持的书斋模板版本");
  file.name=shareName(file.name);
  if(!Array.isArray(file.topics)||!file.topics.length||file.topics.length>300)
    throw Error("请使用含 1–300 个主题的模板");
  let terms=0;
  const rows=file.topics.map(n=>{
    checkFields(n,["id","parent","name","keywords","priority","enabled"]);
    const valid=id=>typeof id==="string"&&/^t[1-9]\d{0,2}$/.test(id);
    if(!valid(n.id)||(n.parent!==null&&!valid(n.parent))||typeof n.enabled!=="boolean"||
      ![null,0,1,2].includes(n.priority)||!Array.isArray(n.keywords))throw Error("编号、上级、关键词或优先级无效");
    n.name=cleanName(transferText(n.name,32));
    terms+=n.keywords.length;
    if(terms>5000)throw Error("关键词超过 5000 个，请分批分享");
    n.keywords=n.keywords.map(k=>{
      const word=transferText(k,160);
      if(/[，,、;；]/.test(word))throw Error("单个关键词不能包含分隔符");
      return word;
    });
    return {id:n.id,name:n.name,parent:n.parent,on:n.enabled,priority:n.priority,terms:n.keywords.join("、")};
  });
  // Reuse all hierarchy checks before making a plan. Never execute data from a file.
  const temp=newProfile("blank");
  temp.nodes.push(...rows);
  const cfg=compile(temp);
  return {name:file.name,rows:cfg.order.filter(id=>id!==REJECT).map(id=>cfg.map.get(id)),cfg};
}
function packageTemplate(profile,name,selection=null){
  const cfg=compile(profile),ids=new Map(),topics=[];
  for(const id of cfg.order){
    if(id===REJECT||(selection&&!selection.has(id)))continue;
    const n=cfg.map.get(id);
    if(n.parent&&!ids.has(n.parent))throw Error("所选主题缺少上级");
    ids.set(id,"t"+(ids.size+1));
    topics.push({id:ids.get(id),parent:ids.get(n.parent)||null,name:n.name,
      keywords:cfg.tokens.get(id),priority:n.priority??null,enabled:n.on});
  }
  return {kind:"shuzhai-template",version:1,name:shareName(name),topics};
}
function shareJSON(profile,name,selection){
  const text=JSON.stringify(packageTemplate(profile,name,selection),null,2);
  parseTemplate(text);
  return text;
}
function suggestName(value,store){
  const labels=new Set([...templates.map(t=>norm(t.label)),...Object.values(store).filter(p=>p.label).map(p=>norm(p.label))]);
  if(!labels.has(norm(value)))return value;
  for(let i=2;;i++){
    const suffix="（"+i+"）",s=value.slice(0,48-suffix.length)+suffix;
    if(!labels.has(norm(s)))return s;
  }
}
function planImport(parsed,store,target=null,extend=false){
  const model=target?clone(target):newProfile("blank");
  const idMap=new Map(),lines=[],counts={added:0,conflict:0,skipped:0,extended:0};
  for(const incoming of parsed.rows){
    const parent=incoming.parent?idMap.get(incoming.parent):null;
    let match=model.nodes.find(n=>n.parent===parent&&norm(n.name)===norm(incoming.name));
    let action,detail="";
    const keywords=splitTerms(incoming.terms);
    if(!match){
      match={...incoming,id:transferID("node-"),parent};
      model.nodes.push(match);action="added";
    }else{
      const old=splitTerms(match.terms),seen=new Set(old.map(norm));
      const extra=keywords.filter(k=>!seen.has(norm(k)));
      const different=match.on!==incoming.on||(match.priority??null)!==incoming.priority||old.some(k=>!keywords.some(w=>norm(w)===norm(k)));
      if(extend&&extra.length){
        match.terms=[...old,...extra].join("、");action="extended";
        detail="追加 "+extra.join("、")+" · 保留原优先级和启用状态";
      }else if(different||extra.length){
        action="conflict";detail="本地 "+(old.join("、")||"无关键词")+" · "+(match.on?"启用":"停用")+" · "+rankText(match);
      }else action="skipped";
    }
    idMap.set(incoming.id,match.id);counts[action]++;
    lines.push({path:pathLabel(incoming.id,parsed.cfg),action,detail,keywords:keywords.join("、"),
      rank:rankText(incoming),enabled:incoming.on});
  }
  compile(model);
  if(!target){
    model.template=transferID("shared-");
    model.label=suggestName(parsed.name,store);
    const signature=JSON.stringify(packageTemplate(model,model.label).topics);
    const duplicate=Object.values(store).find(p=>isImported(p.template)&&
      JSON.stringify(packageTemplate(p,p.label).topics)===signature);
    if(duplicate)return {model,lines,counts,duplicate:duplicate.label};
  }
  return {model,lines,counts};
}
function rankText(n){return n.parent&&n.priority==null?"随上级":priorityNames[n.priority??0]}
