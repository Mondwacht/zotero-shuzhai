function templateTransport(win){
  return {
    async read(){
      const input=win.document.createElement("input");input.type="file";input.accept=".json,application/json";
      const file=await new Promise(resolve=>{
        input.onchange=()=>resolve(input.files[0]);input.oncancel=()=>resolve(null);
        input.click();
      });
      if(!file)return null;
      if(file.size>MAX_BYTES)throw Error("请选择不超过 256 KB 的 JSON 文件");
      return new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
    },
    async save(text,name){
      const a=win.document.createElement("a");
      const url=URL.createObjectURL(new Blob([text],{type:"application/json;charset=utf-8"}));
      a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
      return true;
    },
    async copy(text){await win.navigator.clipboard.writeText(text)}
  };
}
