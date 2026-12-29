// Inspection result contains signals, not the document text. This module is also used by the demo.
const CAND="文献候选",CHECK="需要确认",OUT="疑似非学术";
const buckets=[CAND,CHECK,OUT],memoryKey=ns+"review1";
function signals(text="",pages=0,source="",table=false,warning=""){
  const x=text.normalize("NFKC").slice(0,8000).replace(/[ \t]+/g," ");
  const flags=[];
  for(const [name,re] of [
    ["摘要",/摘\s*要|\babstract\b/i],["关键词",/关键[词字]|\bkey\s*words?\b/i],
    ["参考文献",/参考文献|\breferences\b|bibliography/i],["DOI",/\b10\.\d{4,9}\/[-._;()/:a-z\d]+/i],
    ["ISSN",/ISSN\s*[:：]?\s*\d{4}-?\d{3}[\dX]/i],
    ["ISBN",/(?:ISBN(?:-1[03])?|urn:isbn:)\s*[:：]?\s*(?:[0-9][ -]?){9,12}[0-9X]\b/i],
    ["出版信息",/出版社|图书在版编目|版权页|university press|cataloging.in.publication/i],
    ["目录",/目\s*录|table of contents/i],["学位论文",/学位论文|博士论文|硕士论文|doctoral dissertation/i],
    ["研究报告",/研究报告|调研报告|research report/i]
  ])if(re.test(x))flags.push(name);
  const admin=[];
  for(const [label,re] of [
    ["发票字段",/发票号码|纳税人识别号|价税合计|开票日期|购买方名称/],
    ["简历栏目",/求职意向|期望薪资|应聘岗位|个人简历|岗位申请/],
    ["表单字段",/申请人签字|经办人签字|审批意见|单位盖章|报名信息|填表日期|身份证号/],
    ["合同条款",/甲方[（(：:]|乙方[（(：:]|合同编号|签订日期/],
    ["票务字段",/旅客姓名|登机口|电子客票号|入住日期|订单编号/]
  ])if(re.test(x))admin.push(label);
  return {flags,admin,table,pages,source,warning,empty:!x.trim()};
}
function assess(name,e,config=rules,allowList=settings.allow||"",aliases=[]){
  const titles=[name,...aliases].map(n=>norm(n.replace(/\.[^.]+$/,"")));
  const title=titles.join(" ");
  const found=words=>words.find(w=>titles.some(t=>hit(t,w)));
  const allowed=found(splitTerms(allowList));
  const blocked=config.live.has(REJECT)&&found(config.tokens.get(REJECT));
  const positive=[],negative=[],notes=[];
  const {flags,admin,pages,source,table,warning}=e;
  const has=key=>flags.includes(key);
  const journal=has("DOI")||has("ISSN")||has("摘要")&&has("关键词");
  const book=has("ISBN")||has("出版信息")&&(has("目录")||pages>=60);
  const thesis=has("学位论文")||/学位论文|博士论文|硕士论文/.test(title);
  const titleScholarly=/研究|文献综述|学报|论文|期刊|学术|出版社|专著|理论探析|\b(journal|research|university press|dissertation)\b/i.test(title);
  const ebook=/\.(epub|azw3?|mobi|fb2)$/i.test(name);
  const draft=/未发表|初稿|送审稿|草稿|匿名稿|盲审|修改稿|未定稿|开题报告|投稿版|工作稿|保密|底稿|\bdraft\b/i.test(title);
  if(blocked)negative.push("文件名命中排除词「"+blocked+"」");
  if(admin.length)negative.push("正文含"+admin.join("、"));
  if(table)notes.push("检测到表格结构");
  if(draft)negative.push("文件名提示可能是未公开稿件");
  if(allowed)positive.push("文件名命中保留词「"+allowed+"」");
  if(flags.length)positive.push("检出"+flags.join("、"));
  if(titleScholarly)positive.push("文件名有学术或出版线索");
  if(ebook)positive.push(extension(name)+" 电子书格式");
  if(pages)notes.push("共 "+pages+" 页");
  if(source)notes.push(source);
  if(warning)notes.push(warning);
  const strong=journal||book||thesis||has("研究报告")||has("参考文献")&&has("摘要")||
    (titleScholarly&&flags.length>0)||(pages>=100&&has("目录"))||(ebook&&!warning);
  const opposed=blocked||admin.length>0;
  const academic=strong||titleScholarly||flags.length>0||ebook;
  const hardAdmin=admin.length>0&&(table||pages>0&&pages<=4||admin.length>1);
  let decision=CHECK,why;
  if(allowed){
    decision=CAND;why="按保留词列为候选";
  }else if(draft){
    why="可能是个人稿件，请核对";
  }else if(opposed&&academic){
    why="文献和非学术线索同时出现";
  }else if(blocked||hardAdmin){
    decision=OUT;why=blocked?"命中排除词「"+blocked+"」":admin[0]+"与短文档或表格特征相符";
  }else if(strong&&!warning&&!opposed){
    decision=CAND;why=flags.length?flags.slice(0,3).join(" · "):thesis?"文件名含学位论文标记":"电子书格式";
  }else{
    why=warning|| (opposed?"存在表单线索，证据不足":table?"表格为主，文献线索不足":"可用的文献线索不足");
  }
  const inferred=thesis?types[2]:book||ebook?types[0]:journal?types[1]:has("研究报告")?"研究报告":types[3];
  return {decision,why,positive,negative,notes,inferred,caution:!!(draft||opposed||decision!==CAND)};
}
function readMemory(){
  try{return new Map(JSON.parse(readPref(memoryKey,"[]")).filter(([k,v])=>typeof k==="string"&&buckets.includes(v)))}
  catch{return new Map()}
}
function rememberDecision(hash,value){
  if(!hash)return;
  const memory=readMemory();memory.delete(hash);
  if(value)memory.set(hash,value);
  writeDev(memoryKey,JSON.stringify([...memory].slice(-500)));
}
function recheck(r,memory=readMemory()){
  const old=r.bucket;
  const report=assess(r.name,r.signals||signals(),rules,settings.allow,r.aliases);
  const saved=r.hash&&memory.get(r.hash);
  r.report=report;
  r.bucket=r.verdict||saved||report.decision;
  r.reason=(r.verdict?"本次手动调整":saved?"沿用本机纠正":"")||report.why;
  if(old&&old!==r.bucket)r.selected=false;
  if(!r.item)r.type=report.inferred;
  if(r.state==="需检查"){r.bucket=CHECK;r.reason="文件检查未通过";r.selected=false}
}
function selectable(r){return r.bucket===CAND&&r.state==="可入库"}
function requiresReview(r){return r.bucket!==CAND||r.report?.caution}
