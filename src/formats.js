// Scan scope and the result filter refer to different moments in time.
function mountScanScope(win,notify){
  const doc=win.document,$=id=>doc.getElementById(id);
  const make=(tag,text)=>{
    const el=doc.createElementNS("http://www.w3.org/1999/xhtml",tag);
    if(text)el.textContent=text;
    return el;
  };
  const boxes=new Map(), groups=[];
  let lastScan=null;
  function fold(closed){
    $("formatOptions").hidden=closed;
    $("formatToggle").setAttribute("aria-expanded",String(!closed));
    $("formatToggle").textContent=closed?"展开格式":"收起";
    $("scopeTools").hidden=closed;
    $("shortScope").hidden=!closed;
  }
  function sync(){
    for(const [ext,box] of boxes)box.checked=enabled.includes(ext);
    for(const [box,exts] of groups){
      const n=exts.filter(ext=>enabled.includes(ext)).length;
      box.checked=n===exts.length;
      box.indeterminate=n>0&&!box.checked;
    }
    $("scopeCount").textContent="已选 "+enabled.length+" / "+supported.length+" 种";
    $("shortScope").textContent=enabled.join("、");
    $("shortScope").title=enabled.join("、");
    const stale=lastScan!==null&&(lastScan.length!==enabled.length||lastScan.some(k=>!enabled.includes(k)));
    $("scopeTip").textContent=stale?"格式已更改，请重新扫描":configured?"勾选即保存到当前模板":"勾选即保存";
    $("scopeTip").classList.toggle("pending",stale);
  }
  function change(next){
    const selected=supported.filter(ext=>next.has(ext));
    if(!selected.length){
      sync();notify("请至少保留一种格式。可以先勾选需要的格式，再取消其他格式。",true);return;
    }
    try{
      if(configured)saveTree({...settings,formats:selected});
      else writeDev(ns+"standaloneFormats",JSON.stringify(selected));
      reload();sync();notify("扫描范围已保存，下一次扫描使用。当前列表和勾选保持不变。");
    }catch(e){
      sync();notify("保存格式失败。"+String(e.message||e),true);
    }
  }
  function checkbox(title,text){
    const label=make("label"),box=make("input");
    box.type="checkbox";
    box.setAttribute("aria-label",title);
    label.append(box,doc.createTextNode(text));
    return [label,box];
  }
  for(const [group,exts] of formats){
    const line=make("div");line.className="formatLine";
    const [header,groupBox]=checkbox("选择整组"+group,group);
    header.className="groupHeading";groupBox.dataset.group=group;
    header.title="勾选或取消这一组";
    groups.push([groupBox,exts]);
    groupBox.onchange=()=>{
      const next=new Set(enabled);
      for(const ext of exts)groupBox.checked?next.add(ext):next.delete(ext);
      change(next);
    };
    const options=make("div");options.className="formatChoices";
    for(const ext of exts){
      const [label,box]=checkbox(ext,ext);box.value=ext;
      boxes.set(ext,box);
      box.onchange=()=>{
        const next=new Set(enabled);
        box.checked?next.add(ext):next.delete(ext);
        change(next);
      };
      options.append(label);
    }
    line.append(header,options);
    $("formatOptions").append(line);
  }
  $("scopeAll").onclick=()=>change(new Set(supported));
  $("scopeDefault").onclick=()=>change(new Set(["PDF","EPUB"]));
  $("formatToggle").onclick=()=>fold(!$("formatOptions").hidden);
  fold(false);sync();
  return {sync, scanned(){
    lastScan=enabled.slice();
    fold(true);sync();
  }};
}
