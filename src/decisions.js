function reviewPanel(win,after){
  const doc=win.document,$=key=>doc.getElementById(key);
  const modal=$("explain");
  let row,origin;
  function close(){
    modal.hidden=true;
    for(const el of doc.body.children)el.inert=false;
    origin?.focus({preventScroll:true});
  }
  function decide(value){
    const persist=$("remember").checked;
    try{
      rememberDecision(row.hash,persist?value:null);
    }catch{$("memoryHint").textContent="保存失败，请取消记忆选项后再试。";return}
    row.verdict=persist?null:value;
    close();
    after(row);
  }
  $("dismiss").onclick=close;
  $("restoreVerdict").onclick=()=>decide(null);
  modal.onclick=e=>{if(e.target===modal)close()};
  win.addEventListener("keydown",e=>{
    if(modal.hidden)return;
    if(e.key==="Escape"){e.preventDefault();close()}
    if(e.key==="Tab"){
      const list=Array.from(modal.querySelectorAll("button:not(:disabled),input:not(:disabled)"));
      const i=list.indexOf(doc.activeElement);
      if(list.length){e.preventDefault();list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus()}
    }
  });
  return function showReason(r,button){
    row=r;origin=button;
    const d=r.report;
    $("reasonName").textContent=r.name;
    $("reasonSummary").textContent=r.bucket+"　·　"+r.reason;
    $("reasonSummary").dataset.kind=r.bucket;
    $("baseVerdict").hidden=r.reason===d.why;
    $("baseVerdict").textContent="规则建议　"+d.decision+"　·　"+d.why;
    $("pos").textContent=d.positive.join(" · ")||"未发现明确的学术标记";
    $("neg").textContent=d.negative.join(" · ")||"未发现排除线索";
    $("scope").textContent=[extension(r.name),...d.notes].join(" · ");
    $("subjectInfo").textContent=(r.override?"手动指定　":"主题建议　")+pathLabel(r.override||r.subject)+
      (!r.override&&r.keyword?"　·　命中「"+r.keyword+"」":"");
    $("remember").disabled=!r.hash||r.state==="需检查";
    $("remember").checked=!!r.hash&&readMemory().has(r.hash);
    $("memoryHint").textContent="仅在本机记录内容指纹和选择。相同内容改名后也能识别，不影响其他文件。";
    $("restoreVerdict").disabled=!(r.verdict||$("remember").checked);
    $("decisionButtons").replaceChildren();
    for(const category of buckets){
      const b=doc.createElementNS("http://www.w3.org/1999/xhtml","button");
      b.textContent=category;b.dataset.kind=category;b.setAttribute("aria-pressed",String(r.bucket===category));
      b.disabled=r.state==="需检查";
      b.onclick=()=>decide(category);
      $("decisionButtons").append(b);
    }
    modal.hidden=false;
    for(const el of doc.body.children)if(el!==modal)el.inert=true;
    $("reasonCard").scrollTop=0;$("dismiss").focus();
  };
}
