function setupEditor(win,onSaved){
  const doc=win.document,$=id=>doc.getElementById(id);
  const node=(tag,text)=>{const el=doc.createElementNS("http://www.w3.org/1999/xhtml",tag);if(text!==undefined)el.textContent=text;return el};
  let draft,topic,mode=null,working,chosen;
  const message=(s,error=false)=>{$("settingsMsg").textContent=s;$("settingsMsg").classList.toggle("error",error)};
  const hint=()=>message("只更新书斋的分类规则。已入库的文件和目录保持原样。");
  const safe=fn=>{try{return fn()}catch(e){message(e.message||String(e),true);return false}};
  const sharing=setupSharing(win,()=>{
    if(topic){
      if(!draft.formats.length){tab(false);message("至少勾选一种扫描格式。",true);return null}
      if(mode&&$("newName").value.trim()){message("请先完成主题命名。",true);return null}
      appendWord();working[chosen]=draft;cancelAction();
    }
    for(const id of ["templatePane","formatsPane","rulesPane"])$(id).hidden=true;
    for(const id of ["templateTab","formatsTab","rulesTab"])$(id).setAttribute("aria-pressed","false");
    return {draft:chosen?draft:null,store:working,stage:model=>{
      working[model.template]=model;chooseTemplate(model.template);
      message("已加入「"+profileName(model.template,working)+"」草稿，点「保存设置」完成导入。");
    }};
  });
  $("shareTab").onclick=()=>{if($("sharePane").hidden)sharing.open()};
  $("backToEditor").onclick=()=>{if(chosen)tab(true);else showTemplates()};
  function tab(terms) {
    sharing.reset();
    $("templatePane").hidden=true;
    $("templateTab").setAttribute("aria-pressed","false");
    $("rulesPane").hidden=!terms;
    $("apply").disabled=false;
    $("rulesTab").disabled=false;
    $("formatsTab").disabled=false;
    $("formatsPane").hidden=terms;
    $("rulesTab").setAttribute("aria-pressed",String(terms));
    $("formatsTab").setAttribute("aria-pressed",String(!terms));
  }
  function chooseTemplate(id){
    safe(()=>{
      const next=working[id]||newProfile(id);
      if(!configured&&!working[id]&&readPref(ns+"standaloneFormats"))next.formats=enabled.slice();
      working[id]=next;chosen=id;draft=next;topic=null;
      $("word").value="";$("sample").value="";
      $("activeName").textContent=profileName(id,working);
      buildFormats();
      tab(true);
      const cfg=compile(draft);
      selectGroup(cfg.order[0]);
      if(cfg.order.length===1){begin("root");message("可以先创建主题，也可以直接保存空白模板。")}
    });
  }
  function showTemplates(){
    sharing.reset();
    if(topic){
      if(!draft.formats.length){tab(false);message("切换前请至少勾选一种扫描格式。",true);return}
      appendWord();working[chosen]=draft;cancelAction();
    }
    $("rulesPane").hidden=true;$("formatsPane").hidden=true;$("templatePane").hidden=false;
    $("rulesTab").setAttribute("aria-pressed","false");$("formatsTab").setAttribute("aria-pressed","false");
    $("templateTab").setAttribute("aria-pressed","true");
    $("rulesTab").disabled=$("formatsTab").disabled=!chosen;
    $("apply").disabled=true;
    $("templateList").replaceChildren();
    const imports=Object.values(working).filter(m=>isImported(m.template)).map(m=>({
      id:m.template,label:m.label,summary:"导入的模板 · 可独立编辑和分享",groups:[]
    }));
    for(const t of [...imports,...templates]){
      const card=node("button");card.dataset.template=t.id;
      card.setAttribute("aria-pressed",String(t.id===chosen));
      const entries=working[t.id]?.nodes.filter(n=>n.parent===null&&n.id!==REJECT).map(n=>n.name)||t.groups.map(g=>g[0]);
      const examples=entries.slice(0,3).join(" · ")+(entries.length>3?" 等":"");
      const badge=t.id===chosen?"当前选择":working[t.id]?(profiles[t.id]?"已保存":"草稿"):entries.length?entries.length+" 个一级主题":"";
      card.append(node("em",badge),node("strong",t.label),node("small",t.summary),node("span",examples||"＋ 从第一个主题开始"));
      card.onclick=()=>chooseTemplate(t.id);
      $("templateList").append(card);
    }
    $("templatePane").scrollTop=0;
    message("点击模板进入编辑。点「保存设置」生效，取消会放弃本轮修改。");
  }
  $("templateTab").onclick=showTemplates;
  function updateSample(){
    const text=$("sample").value.trim();
    $("wordCount").textContent=splitTerms($("terms").value).length+" 个关键词";
    if(!text){$("match").textContent="";return}
    const cfg=compile(draft);
    if(topic===REJECT){
      const result=assess(text,signals(),cfg,draft.allow||"");
      $("match").textContent="仅按文件名试分 · "+result.decision+" · "+result.why;
      return;
    }
    const res=classify(text,"",0,cfg);
    $("match").textContent=pathLabel(res.subject,cfg)+(res.ambiguous?"　同名分支同时命中，请手动指定":res.keyword?"　·　命中「"+res.keyword+"」":"");
  }
  function edit(){
    draft.nodes.find(n=>n.id===topic).terms=$("terms").value;
    hint();updateSample();
  }
  function appendWord(){
    if(!$("word").value.trim())return;
    $("terms").value=splitTerms($("terms").value+"、"+$("word").value).join("、");
    $("word").value="";edit();
  }
  function cancelAction(){
    mode=null;
    $("createPane").hidden=true;
    $("destinations").hidden=true;
    $("newName").value="";
    hint();
  }
  function selectGroup(id){
    if(topic)appendWord();
    topic=id;
    cancelAction();
    const cfg=compile(draft),cur=cfg.map.get(id),depth=cfg.chains.get(id).length;
    $("editing").textContent=id===REJECT?"筛选规则":pathLabel(id,cfg);
    $("editor").classList.toggle("screenEditor",id===REJECT);
    $("allowPanel").hidden=id!==REJECT;
    $("allowTerms").value=draft.allow||"";
    $("termLabel").textContent=id===REJECT?"文件名排除词（黑名单）":"匹配关键词";
    $("level").textContent=id===REJECT?"排除规则":("第 "+depth+" 级"+(cfg.live.has(id)?"":" · 已停用"));
    $("toggle").textContent=cur.on?(id===REJECT?"停用排除词":"停用"):(id===REJECT?"启用排除词":"启用");
    for(const key of ["newChild","rename","move"])$(key).hidden=id===REJECT;
    $("newChild").disabled=depth===3;
    $("newChild").title=depth===3?"目录最多支持三级":"在此主题下新建";
    $("reset").hidden=defaultKeywords(id,draft.template)===undefined;
    $("ranks").hidden=id===REJECT;
    $("rankInherit").hidden=!cur.parent;
    for(const [level,key] of [[null,"rankInherit"],[0,"rank0"],[1,"rank1"],[2,"rank2"]]){
      const selected=cur.priority??(cur.parent?null:0);
      $(key).setAttribute("aria-pressed",String(level===selected));
      $(key).onclick=()=>safe(()=>{
        appendWord();draft=revise(draft,id,{priority:level});selectGroup(id);
      });
    }
    $("terms").value=cur.terms;
    $("priority").textContent=id===REJECT&&!cur.on?"排除词已停用，保留词和文件内容判断仍有效。":!cfg.live.has(id)?(cur.on?"上级已停用。请先启用对应的上级。":"此分支及下级暂停参与分类。"):
      id===REJECT?"命中排除词时会检查是否也有文献线索。有冲突的文件进入「需要确认」。":"当前为「"+priorityNames[cfg.rank(id)]+"」。多个主题命中时，先比较优先级，再比较关键词。手动选择优先。";
    const branch=doc.createDocumentFragment();
    for(const key of cfg.order){
      const n=cfg.map.get(key),depth=cfg.chains.get(key).length;
      const b=node("button");b.dataset.id=key;b.title=pathLabel(key,cfg);
      b.setAttribute("aria-pressed",String(key===id));
      b.style.paddingLeft=(10+(depth-1)*16)+"px";
      if(cfg.rank(key)>0&&key!==REJECT)b.append(node("span",cfg.rank(key)===2?"★★":"★"));
      if(b.firstChild)b.firstChild.className="star";
      if(depth>1)b.append(node("span","└ "));
      b.append(doc.createTextNode(key===REJECT?"筛选规则":n.name));
      if(!cfg.live.has(key))b.append(node("small"," 已停用"));
      b.onclick=()=>selectGroup(key);
      branch.append(b);
    }
    $("topics").replaceChildren(branch);
    $("topics").querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest"});
    $("editor").scrollTop=0;updateSample();
  }
  function perform(){
    return safe(()=>{
      if(!mode)return true;
      if(mode==="move")throw Error("请先选定上级，或取消移动。");
      const name=cleanName($("newName").value);
      appendWord();
      let id=topic;
      if(mode==="rename")draft=revise(draft,id,{name});
      else {
        id="node-"+Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,"0")).join("");
        draft=createNode(draft,mode==="child"?topic:null,name,id);
      }
      selectGroup(id);$("terms").focus();return true;
    });
  }
  function begin(action){
    cancelAction();appendWord();mode=action;
    const cfg=compile(draft),cur=cfg.map.get(topic);
    $("editor").scrollTop=0;
    $("createPane").hidden=false;
    $("promptName").textContent=({root:"新建一级主题",child:"添加到「"+cur.name+"」下",rename:"修改主题名称",move:"选择新的上级 · 下级将一起移动"})[mode];
    $("nameField").hidden=action==="move";
    $("destinations").hidden=action!=="move";
    if(action!=="move"){
      $("createTopic").textContent=action==="rename"?"确定":"创建";
      $("newName").value=action==="rename"?cur.name:"";
      $("newName").focus();$("newName").select();return;
    }
    $("destinations").replaceChildren();
    for(const parent of [null,...cfg.order]){
      if(parent===REJECT||cfg.under(parent,topic)||parent===cur.parent)continue;
      try {revise(draft,topic,{parent})}catch{continue}
      const btn=node("button",parent?pathLabel(parent,cfg):"移到最外层（一级）");
      btn.dataset.parent=parent||"";
      btn.onclick=()=>safe(()=>{
        appendWord();draft=revise(draft,topic,{parent});selectGroup(topic);
      });
      $("destinations").append(btn);
    }
    if(!$("destinations").children.length)$("destinations").textContent="没有可用的上级。请检查重名或三级深度限制。";
  }
  function buildFormats(){
    $("extensions").replaceChildren();
    for(const [group,exts] of formats){
      const box=node("fieldset");box.append(node("legend",group));
      for(const ext of exts){
        const label=node("label"),c=node("input");c.type="checkbox";c.value=ext;
        c.checked=draft.formats.includes(ext);
        c.onchange=()=>{draft.formats=Array.from($("extensions").querySelectorAll("input:checked"),b=>b.value);hint()};
        label.append(c,doc.createTextNode(ext));box.append(label);
      }
      $("extensions").append(box);
    }
  }
  function openSettings(){
    working=clone(profiles);chosen=null;topic=null;mode=null;
    for(const id of ["word","newName","sample"])$(id).value="";
    $("config").hidden=false;
    for(const el of doc.body.children)if(el!==$("config"))el.inert=true;
    $("restore").disabled=!configured||!recoverable();
    if(configured)chooseTemplate(settings.template);
    else showTemplates();
  }
  function closeSettings(){
    $("config").hidden=true;
    for(const el of doc.body.children)el.inert=false;
    $("settings").focus();
  }
  $("settings").onclick=openSettings;
  $("reviewRules").onclick=()=>{
    openSettings();
    if(!configured){
      chooseTemplate("general");
      selectGroup(REJECT);
      message("当前未选模板。保存会使用人文社科通用模板，或先选择其他模板。");
    }else selectGroup(REJECT);
  };
  $("allowTerms").oninput=()=>{draft.allow=$("allowTerms").value;hint();updateSample()};
  $("rulesTab").onclick=()=>tab(true);$("formatsTab").onclick=()=>tab(false);
  $("cancelSettings").onclick=closeSettings;
  $("terms").oninput=edit;$("sample").oninput=updateSample;
  $("addWord").onclick=()=>{appendWord();$("word").focus()};
  $("newTopic").onclick=()=>begin("root");$("newChild").onclick=()=>begin("child");
  $("rename").onclick=()=>begin("rename");$("move").onclick=()=>begin("move");
  $("cancelAction").onclick=cancelAction;$("createTopic").onclick=perform;
  $("toggle").onclick=()=>safe(()=>{
    appendWord();
    draft=revise(draft,topic,{on:!draft.nodes.find(n=>n.id===topic).on});
    selectGroup(topic);
  });
  $("reset").onclick=()=>{
    $("terms").value=defaultKeywords(topic,draft.template);$("word").value="";edit();
  };
  for(const id of ["word","newName"])$(id).onkeydown=e=>{
    if(e.key!=="Enter"||e.isComposing||e.keyCode===229)return;
    e.preventDefault();if(id==="word")appendWord();else perform();
  };
  $("restore").onclick=()=>safe(()=>{
    if(!win.confirm("恢复上次保存前的目录、关键词和格式？本次未保存的修改会丢弃。"))return;
    restorePrevious();closeSettings();onSaved(true);
  });
  $("apply").onclick=()=>safe(()=>{
    if(!draft.formats.length){tab(false);message("至少勾选一种格式",true);return}
    if(mode==="root"&&!$("newName").value.trim()&&draft.nodes.length===1)cancelAction();
    if(mode){tab(true);if(!perform())return}
    edit();appendWord();
    const change=enabled.join()!==draft.formats.join();
    saveTree(draft,working);reload();closeSettings();onSaved(change);
  });
}
