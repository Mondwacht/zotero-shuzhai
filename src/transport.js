// Zotero adapter. File selection is always initiated by the user.
function templateTransport(win){
  function picker(save){
    const {FilePicker}=ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
    const fp=new FilePicker();
    fp.init(win,save?"导出书斋模板":"打开书斋模板",save?fp.modeSave:fp.modeOpen);
    fp.appendFilter("书斋模板 (*.json)","*.json");
    return fp;
  }
  return {
    async read(){
      const fp=picker(false);
      if(await fp.show()!==fp.returnOK)return null;
      return readTemplateFile(fp.file);
    },
    async save(text,name){
      const fp=picker(true);fp.defaultExtension="json";fp.defaultString=name;
      const result=await fp.show();
      if(result!==fp.returnOK&&result!==fp.returnReplace)return false;
      const path=fp.file;
      if(!/\.json$/i.test(path))throw Error("请使用 .json 扩展名");
      await writeTemplateFile(path,text,result===fp.returnReplace);
      return true;
    },
    async copy(text){
      Components.classes["@mozilla.org/widget/clipboardhelper;1"].getService(Components.interfaces.nsIClipboardHelper).copyString(text);
    }
  };
}
async function readTemplateFile(path){
  const stat=await IOUtils.stat(path);
  if(stat.type!=="regular"||stat.size>MAX_BYTES)throw Error("请选择不超过 256 KB 的 JSON 文件");
  const bytes=await IOUtils.read(path,{maxBytes:MAX_BYTES+1});
  if(bytes.length>MAX_BYTES)throw Error("模板超过大小限制");
  return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
}
async function writeTemplateFile(path,text,replace=false){
  parseTemplate(text);
  await IOUtils.writeUTF8(path,text,{mode:replace?"overwrite":"create"});
}
