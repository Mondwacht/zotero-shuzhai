let handle, panel, active = false;
const menuID = "mondwachtshuzhai-inbox-menu";
function install() {}
function uninstall() {}
function startup({rootURI}) {
  const manager = Components.classes["@mozilla.org/addons/addon-manager-startup;1"]
    .getService(Components.interfaces.amIAddonManagerStartup);
  handle = manager.registerChrome(Services.io.newURI(rootURI + "manifest.json"),
    [["content", "mondwachtshuzhai", rootURI]]);
  active = true;
  for (const window of Zotero.getMainWindows()) onMainWindowLoad({window});

}
function onMainWindowLoad({window}) {
  const doc = window.document;
  const popup = doc.getElementById("menu_ToolsPopup");
  if (!popup || doc.getElementById(menuID)) return;
  const entry = doc.createXULElement("menuitem");
  entry.id = menuID;
  entry.setAttribute("label","书斋 · 文献收件箱…");
  entry.addEventListener("command", () => show(window));
  popup.appendChild(entry);
}
function onMainWindowUnload({window}) {
  window.document.getElementById(menuID)?.remove();
}
function shutdown() {
  active = false;
  if (panel && !panel.closed) panel.close();
  for (const window of Zotero.getMainWindows()) onMainWindowUnload({window});
  if (handle) handle.destruct();
}
function show(window) {
  if (panel && !panel.closed) return panel.focus();
  if (processing) return window.alert("上一批文件正在结束处理，请稍后再打开。");
  panel = window.openDialog("chrome://mondwachtshuzhai/content/panel.xhtml", "mondwachtshuzhaiPanel",
    "chrome,dialog=no,centerscreen,resizable,width=1080,height=790");
  panel.addEventListener("load", () => mount(panel), {once:true});
}

const join=(...p)=>PathUtils.join(...p);
const base=p=>PathUtils.filename(p);
const readable=e=>String(e.message||e).slice(0,220);
const sizeText=n=>n>=1e9?(n/1e9).toFixed(2)+" GB":n>=1e6?(n/1e6).toFixed(1)+" MB":Math.ceil(n/1000)+" KB";
const lib=()=>Zotero.Libraries.userLibraryID;
function isLink(p) { return Zotero.File.pathToFile(p).isSymlink() }
async function children(p) {
  if (isLink(p)) return [];
  return IOUtils.getChildren(p);
}
async function wechatDirs(home=Services.dirsvc.get("Home",Components.interfaces.nsIFile).path) {
  const folder=join(home,"Library","Containers","com.tencent.xinWeChat","Data","Documents","xwechat_files");
  const dirs=[];
  for (const account of await children(folder)) {
    if (base(account).startsWith(".") || isLink(account) || (await IOUtils.stat(account)).type!=="directory") continue;
    const p=join(account,"msg","file");
    if (await IOUtils.exists(p) && !isLink(join(account,"msg")) && !isLink(p)) dirs.push(p);
  }
  return dirs;
}
async function walk(dir,out,depth=0) {
  for (const path of await children(dir)) {
    if (/^[.~]/.test(base(path))) continue;
    try {
      if (isLink(path)) continue;
      const st=await IOUtils.stat(path);
      if (st.type==="directory" && depth<4) await walk(path,out,depth+1);
      else if (st.type==="regular" && enabled.includes(extension(path)))
        out.files.push({path,name:base(path),size:st.size,time:st.lastModified});
    } catch(e) { out.errors++ }
  }
}
function digest(path) {
  const C=Components.classes,I=Components.interfaces;
  const stream=C["@mozilla.org/network/file-input-stream;1"].createInstance(I.nsIFileInputStream);
  const hash=C["@mozilla.org/security/hash;1"].createInstance(I.nsICryptoHash);
  hash.init(hash.SHA256);
  stream.init(Zotero.File.pathToFile(path), -1, -1, 0);
  try { hash.updateFromStream(stream,-1); return hash.finish(true) }
  finally { stream.close() }
}
async function check(row) {
  if (isLink(row.path)) throw Error("跳过快捷链接");
  const st=await IOUtils.stat(row.path);
  if (st.size!==row.size || st.lastModified!==row.time) throw Error("文件已变动，请重新扫描");
  if (st.size<1 || Date.now()-st.lastModified<5000) throw Error("尚未下载完成或文件过小");
  const head=String.fromCharCode(...await IOUtils.read(row.path,{maxBytes:1024}));
  if (/\.pdf$/i.test(row.name)) {
    if (!head.includes("%PDF-")) throw Error("无法识别 PDF");
    const end=String.fromCharCode(...await IOUtils.read(row.path,{offset:Math.max(0,st.size-4096),maxBytes:4096}));
    if (!end.includes("%%EOF")) throw Error("PDF 可能不完整");
  } else if (["EPUB","DOCX","PPTX","ODT"].includes(extension(row.name))) {
    const expected={EPUB:"META-INF/container.xml",DOCX:"word/document.xml",PPTX:"ppt/presentation.xml",ODT:"content.xml"}[extension(row.name)];
    if (!head.startsWith("PK")) throw Error("格式不符或文件加密");
    const zip=Components.classes["@mozilla.org/libjar/zip-reader;1"].createInstance(Components.interfaces.nsIZipReader);
    zip.open(Zotero.File.pathToFile(row.path));
    try { if (!zip.hasEntry(expected)) throw Error("文件内部结构不完整") }
    finally {zip.close()}
  }
  return digest(row.path);
}
async function indexLibrary(rows,report) {
  const sizes=new Set(rows.map(r=>r.size)), hashes=new Map();
  let missing=0;
  const items=await Zotero.Items.getAll(lib(),false,false);
  for (const item of items) {
    if (!item.isAttachment()) continue;
    try {
      const p=item.getFilePath();
      if (!p || !supported.includes(extension(p))) continue;
      const st=await IOUtils.stat(p);
      if (sizes.has(st.size)) hashes.set(digest(p),item.id);
    } catch(e) {missing++}
  }
  report.missing=missing;
  return hashes;
}
async function preview(dirs,update=()=>{},cancelled=()=>false) {
  const report={files:[],errors:0,missing:0};
  for (const dir of dirs) {if(cancelled())throw Error("已取消扫描");await walk(dir,report)}
  const rows=report.files.sort((a,b)=>b.time-a.time);
  update("正在比对个人文库中的本地附件…");
  const known=await indexLibrary(rows,report), seen=new Map(),memory=readMemory();
  for (let i=0;i<rows.length;i++) {
    if (!active || panel?.closed || cancelled()) throw Error("已取消扫描");
    const r=rows[i];
    if (!(i%4)) { update("正在本机查重并检查文献线索  "+(i+1)+" / "+rows.length); await Zotero.Promise.delay(1) }
    Object.assign(r,classify(r.name));
    try {
      r.hash=await check(r);
      r.signals=seen.get(r.hash)?.signals||await inspectLocal(r);
      if (known.has(r.hash)) {r.state="已有附件"; r.item=known.get(r.hash)}
      else if (seen.has(r.hash)) {
        const first=seen.get(r.hash);
        r.state="重复"; r.note="与「"+first.name+"」相同";
        first.aliases.push(r.name);recheck(first,memory);
        if (combine(first.subject,r.subject)===r.subject) {
          first.subject=r.subject; first.keyword=r.keyword;
        }
      }
      else {r.state="可入库"; r.aliases=[]; seen.set(r.hash,r)}
    } catch(e) {r.state="需检查"; r.note=readable(e)}
    recheck(r,memory);
  }
  if(cancelled())throw Error("已取消扫描");
  return report;
}
// Keys are local hints, never a reason to move a user's old collection.
async function collection(name,parent=null,binding=null) {
  const list=parent?Zotero.Collections.getByParent(parent.id):Zotero.Collections.getByLibrary(lib());
  const pref=binding?ns+"bindings."+lib()+"."+binding:null;
  const key=pref?readPref(pref):"";
  let result=list.find(c=>key&&c.key===key&&c.name===name);
  if(!result)result=list.find(c=>c.name===name);
  if(!result){
    result=new Zotero.Collection();
    result.libraryID=lib();result.name=name;
    if(parent)result.parentID=parent.id;
    await result.saveTx();
  }
  if(pref&&result.key!==key)writeDev(pref,result.key);
  return result;
}
async function resolveTopic(id,under){
  if(id===UNKNOWN)return collection(other,under,UNKNOWN);
  if(!rules.live.has(id)&&id!==REJECT)throw Error("所选主题已停用，请重新选择");
  let parent=under;
  for(const n of rules.chains.get(id)) parent=await collection(n.name,parent,n.id);
  return parent;
}
async function readSample(item,row) {
  if (item.isPDFAttachment() && row.size<=60000000) {
    const {text,totalPages}=await Zotero.PDFWorker.getFullText(item.id,3);
    return classify(row.name,text||"",totalPages);
  }
  if (item.isEPUBAttachment()) {
    const {EPUB}=ChromeUtils.importESModule("chrome://zotero/content/EPUB.mjs");
    const epub=new EPUB(item.getFilePath());
    try {return classify(row.name,(await epub.getMetadataRDF()).replace(/<[^>]*>/g," "))}
    finally {epub.close()}
  }
  return classify(row.name);
}
async function saveRows(rows,recognize,update=()=>{}) {
  const stats={saved:0,skipped:0,failed:0,partial:0,missing:0};
  const known=await indexLibrary(rows,stats);
  const items=[];
  for (const r of rows) {
    if (!active || panel?.closed) break;
    update("正在入库  "+(rows.indexOf(r)+1)+" / "+rows.length+"　"+r.name);
    let item;
    try {
      if (await check(r)!==r.hash) throw Error("内容已改变，请重扫");
      if (known.has(r.hash)) {r.state="已有附件"; r.item=known.get(r.hash); stats.skipped++;continue}
      const root=await collection(rootName,null,"root");
      const pending=await collection("待整理",root);
      item=await Zotero.Attachments.importFromFile({file:r.path,libraryID:lib(),collections:[pending.id],moveFile:false});
      r.item=item.id;
      known.set(r.hash,item.id);
      if (digest(item.getFilePath())!==r.hash) throw Error("副本校验失败，请检查原件和附件");
      let suggestion=classify(r.name);
      try {suggestion=await readSample(item,r)} catch(e) {r.note="仅按文件名分类"}
      r.subject=r.override||combine(r.subject,suggestion.subject);
      r.type=r.report?.inferred&&r.report.inferred!==types[3]?r.report.inferred:suggestion.type;
      const under=await collection("按主题",root,"topics");
      const ids=new Set();
      for (const id of new Set([r.subject,...(r.extra||[])]))ids.add((await resolveTopic(id,under)).id);
      const type=await collection(r.type,await collection("按类型",root));
      item.setCollections([...ids,type.id]);
      r.savedPath=Array.from(new Set([r.subject,...(r.extra||[])])).map(id=>pathLabel(id)).join("、");
      await item.saveTx();
      if(!requiresReview(r))items.push(item);
      stats.saved++;
      r.state="已入库";
    } catch(e) {
      if (item) {stats.partial++; r.state="待整理"}
      else {stats.failed++;r.state="需检查"}
      r.note=readable(e);
    } finally {r.selected=false}
  }
  if (recognize && items.some(i=>Zotero.RecognizeDocument.canRecognize(i)) && active && !panel?.closed) {
    update("正在请 Zotero 识别题录…");
    try {await Zotero.RecognizeDocument.recognizeItems(items.filter(i=>Zotero.RecognizeDocument.canRecognize(i)))}
    catch(e) {stats.recognitionError=readable(e)}
  }
  return stats;
}

