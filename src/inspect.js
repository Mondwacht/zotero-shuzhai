// Zotero 10.0.x, read-only before import. Bounded, sequential sampling.
const XML_LIMIT=4*1024*1024;
function zipText(zip,key){
  if(!zip.hasEntry(key))throw Error("没有所需的文档内容");
  const entry=zip.getEntry(key);
  if(entry.realSize>XML_LIMIT)throw Error("内容超出抽样上限");
  const stream=Components.classes["@mozilla.org/binaryinputstream;1"].createInstance(Components.interfaces.nsIBinaryInputStream);
  stream.setInputStream(zip.getInputStream(key));
  try{
    const bytes=stream.readByteArray(entry.realSize);
    return new TextDecoder().decode(Uint8Array.from(bytes));
  }finally{stream.close()}
}
function structuredSample(path,ext){
  const zip=Components.classes["@mozilla.org/libjar/zip-reader;1"].createInstance(Components.interfaces.nsIZipReader);
  zip.open(Zotero.File.pathToFile(path));
  try {
    let file=ext==="DOCX"?"word/document.xml":"content.xml";
    if(ext==="EPUB"){
      const m=zipText(zip,"META-INF/container.xml").match(/full-path\s*=\s*["']([^"']+)["']/i);
      if(!m)throw Error("无法读取 EPUB 目录");
      file=m[1];
    }
    const xml=zipText(zip,file);
    const table=/<(?:w:tbl|table:table)[\s>]/.test(xml);
    const text=xml.replace(/<\/(?:w:p|text:p|dc:[^>]+)>/g,"\n").replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").trim();
    return signals(text,0,ext==="EPUB"?"EPUB 书目信息":ext+" 正文开头",table,text?"":"未提取到可用文字");
  }finally{zip.close()}
}
async function inspectLocal(r){
  const ext=extension(r.name);
  try{
    if(ext==="PDF"){
      if(r.size>60000000)return signals("",0,"仅文件名",false, "PDF 超过 60 MB，未抽取正文");
      const worker=Zotero.PDFWorker;
      if(typeof worker?._enqueue!=="function"||typeof worker?._query!=="function")throw Error("无法读取");
      const data=await worker._enqueue(async()=>{
        const buf=new Uint8Array(await IOUtils.read(r.path,{maxBytes:60000001})).buffer;
        return worker._query("pdf.getFulltext",{buf,maxPages:3},[buf]);
      });
      const text=data.text||"";
      return signals(text,data.totalPages||0,"PDF 起始 "+Math.min(data.totalPages||3,3)+" 页",false,
        text.replace(/\s/g,"").length<10?"文字过少，可能为扫描件":"");
    }
    if(["EPUB","DOCX","ODT"].includes(ext))return structuredSample(r.path,ext);
    if(["TXT","MD"].includes(ext)){
      const text=new TextDecoder().decode(await IOUtils.read(r.path,{maxBytes:32768}));
      return signals(text,0,ext+" 正文开头",false,text.includes("�")?"部分文字未能解码":"");
    }
    return signals("",0,"仅文件名与格式",false,"此格式未解析正文");
  }catch{return signals("",0,"仅文件名与格式",false,"正文不可读或超出抽样上限")}
}
