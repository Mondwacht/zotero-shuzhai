// Both the offline demo and Zotero use this controller. Only file/clipboard I/O differs.
function setupSharing(win,context){
  const doc=win.document,$=id=>doc.getElementById(id);
  const transport=templateTransport(win);
  const node=(tag,text,cls)=>{
    const el=doc.createElementNS("http://www.w3.org/1999/xhtml",tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  let current,parsed,plan,selection,epoch=0;
  const status=(msg,err=false)=>{
    $("exchangeNote").textContent=msg;$("exchangeNote").classList.toggle("bad",err);
  };
  function reset(){
    epoch++;
    current=parsed=plan=selection=null;
    for(const id of ["incoming","exportName","newLabel"])$(id).value="";
    for(const id of ["reviewList","exportList"])$(id).replaceChildren();
    $("review").hidden=$("manualCopy").hidden=true;
    $("manualCopy").value="";
    $("sharePane").hidden=true;
    $("shareTab").setAttribute("aria-pressed","false");
    $("normalFooter").hidden=false;
  }
  function switchMode(exporting){
    epoch++;
    $("sendPane").hidden=!exporting;$("receivePane").hidden=exporting;
    $("sendTab").setAttribute("aria-pressed",String(exporting));
    $("receiveTab").setAttribute("aria-pressed",String(!exporting));
    status("");
    if(exporting)updateExport();
    else if(parsed)preview();
  }
  function open(){
    reset();
    current=context();
    if(!current)return;
    $("normalFooter").hidden=true;
    $("sharePane").hidden=false;$("shareTab").setAttribute("aria-pressed","true");
    $("sendTab").disabled=!current.draft;
    $("mergeMode").disabled=!current.draft;
    $("mergeMode").textContent=current.draft?"合并到「"+profileName(current.draft.template,current.store)+"」":"合并到当前模板";
    $("mergeMode").title=current.draft?"仅对同一路径比较差异":"先选择一个本地模板才能合并";
    if(current.draft){
      $("exportName").value=profileName(current.draft.template,current.store);
      const cfg=compile(current.draft);
      selection=new Set(cfg.rows);
      drawExport(cfg);
    }
    switchMode(!!current.draft);
  }
  function drawExport(cfg){
    const list=$("exportList"),controls=new Map();
    list.replaceChildren();
    for(const id of cfg.order){
      if(id===REJECT)continue;
      const n=cfg.map.get(id);
      const label=node("label"),box=node("input"),info=node("div");
      box.type="checkbox";box.value=id;box.checked=selection.has(id);
      box.setAttribute("aria-label",pathLabel(id,cfg));
      label.style.paddingLeft=(10+16*(cfg.chains.get(id).length-1))+"px";
      info.append(node("b",n.name),node("span"," · "+rankText(n)+(n.on?"":" · 停用")),node("small",cfg.tokens.get(id).join("、")||"无关键词"));
      controls.set(id,box);
      box.onchange=()=>{
        if(box.checked)for(const n of cfg.chains.get(id))selection.add(n.id);
        for(const key of controls.keys())if(cfg.under(key,id)){
          if(box.checked)selection.add(key);else selection.delete(key);
        }
        for(const [key,ck] of controls)ck.checked=selection.has(key);
        updateExport();
      };
      label.append(box,info);list.append(label);
    }
    if(!controls.size)list.append(node("p","当前模板暂无主题。请在「多级目录」中创建后再导出。"));
  }
  function updateExport(){
    $("manualCopy").hidden=true;$("manualCopy").value="";
    $("saveJson").disabled=$("copyJson").disabled=true;
    $("outCount").textContent="已选 "+selection.size+" 个主题";
    if(!selection.size){status("请至少勾选一个主题。");return}
    try{
      const data=parseTemplate(outText());
      const count=data.rows.reduce((sum,n)=>sum+data.cfg.tokens.get(n.id).length,0);
      $("outCount").textContent+=" · "+count+" 个关键词";
      $("saveJson").disabled=$("copyJson").disabled=false;
      status("分享前请检查名称和关键词。勾选子主题也会带上它的上级规则。");
    }catch(e){status(e.message,true)}
  }
  const outText=()=>shareJSON(current.draft,$("exportName").value,selection);
  $("exportName").oninput=updateExport;
  function selectAll(all){
    const cfg=compile(current.draft);
    selection=new Set(all?cfg.order.filter(k=>k!==REJECT):[]);
    drawExport(cfg);updateExport();
  }
  $("allTopics").onclick=()=>selectAll(true);
  $("noneTopics").onclick=()=>selectAll(false);
  $("saveJson").onclick=async()=>{
    const token=epoch;
    try{
      const text=outText(),name=shareName($("exportName").value).replace(/[\\/:*?"<>|\x00-\x1f]/g,"-");
      const saved=await transport.save(text,"书斋-"+name+".json");
      if(token===epoch)status(saved?"已导出 JSON。可把文件发给同学，对方在「导入模板」中打开即可。":"已取消导出。");
    }catch(e){if(token===epoch)status("导出未完成。"+e.message,true)}
  };
  $("copyJson").onclick=async()=>{
    const token=epoch,text=outText();
    try{
      await transport.copy(text);
      if(token===epoch)status("模板文本已复制。对方粘贴到「导入模板」后即可预览。");
    }catch{
      if(token!==epoch)return;
      const box=$("manualCopy");box.hidden=false;box.value=text;box.focus();box.select();
      status("当前环境不允许直接复制。已为你选中文本，请用 ⌘C 或 Ctrl+C 复制。");
    }
  };
  $("sendTab").onclick=()=>switchMode(true);
  $("receiveTab").onclick=()=>switchMode(false);
  function resetPreview(){
    plan=parsed=null;$("review").hidden=true;$("acceptTemplate").disabled=true;
    $("reviewList").replaceChildren();status("");
  }
  function load(text){
    resetPreview();
    try{
      parsed=parseTemplate(text);
      $("incoming").value=text;
      $("newLabel").value=suggestName(parsed.name,current.store);
      $("extend").checked=false;
      setMerge(false);
    }catch(e){status(e.message,true)}
  }
  $("openJson").onclick=async()=>{
    const token=++epoch;
    try{
      const text=await transport.read();
      if(token===epoch&&text!==null){$("incoming").value="";load(text)}
    }catch(e){if(token===epoch){resetPreview();status("读取失败。"+e.message,true)}}
  };
  $("sampleJson").onclick=()=>{epoch++;load(exampleJSON)};
  $("incoming").oninput=()=>{epoch++;resetPreview()};
  $("parseText").onclick=()=>{epoch++;load($("incoming").value)};
  function setMerge(merge){
    $("newMode").setAttribute("aria-pressed",String(!merge));
    $("mergeMode").setAttribute("aria-pressed",String(merge));
    $("extraRules").hidden=!merge;
    $("labelLine").hidden=merge;
    preview();
  }
  function preview(){
    if(!parsed)return;
    $("review").hidden=false;
    const merge=$("newMode").getAttribute("aria-pressed")==="false";
    $("acceptTemplate").disabled=true;
    $("reviewList").replaceChildren();
    $("stats").textContent="";plan=null;
    try{
      const next=planImport(parsed,current.store,merge?current.draft:null,$("extend").checked);
      const labels={added:"新增",conflict:"保留本地",skipped:"已相同",extended:"补词"};
      const c=next.counts;
      $("stats").textContent=parsed.name+"　·　新增 "+c.added+"　冲突 "+c.conflict+"　跳过 "+c.skipped+"　补词 "+c.extended;
      for(const line of next.lines){
        const item=node("div"),info=node("div");
        info.append(node("b",line.path),node("small","传入 · "+line.rank+" · "+(line.enabled?"启用":"停用")+" · "+(line.keywords||"无关键词")));
        if(line.detail)info.append(node("small",line.detail,"difference"));
        item.append(node("span",labels[line.action],line.action),info);
        $("reviewList").append(item);
      }
      if(merge&&!c.added&&!c.extended){status("没有需要写入的变更。相同路径的本地规则已保留。");return}
      if(!merge){
        if(next.duplicate){status("已存在相同模板「"+next.duplicate+"」，无需重复导入。");return}
        const label=shareName($("newLabel").value);
        if(suggestName(label,current.store)!==label)throw Error("名称已被使用，请换一个名字。");
        next.model.label=label;
      }
      $("acceptTemplate").disabled=false;
      status("先加入草稿，核对后点「保存设置」。取消设置可放弃修改。");
      plan=next;
    }catch(e){status(e.message,true)}
  }
  $("mergeMode").onclick=()=>setMerge(true);
  $("newMode").onclick=()=>setMerge(false);
  $("extend").onchange=preview;$("newLabel").oninput=preview;
  $("acceptTemplate").onclick=()=>{
    if(!plan)return;
    const model=plan.model,commit=current.stage;
    reset();commit(model);
  };
  return {open,reset};
}
