function mount(win,demo=null) {
  const doc=win.document, $=id=>doc.getElementById(id);
  const node=(tag,txt)=>{const n=doc.createElementNS("http://www.w3.org/1999/xhtml",tag); if(txt!==undefined)n.textContent=txt; return n};
  const status=s=>{if (!win.closed) $("status").textContent=s};
  // One shared, in-window chooser. Native HTML select popups overlap in
  // Zotero's macOS chrome windows and can stop receiving mouse events.
  let trigger=null;
  const shade=$("shade"), options=$("options");
  function closePicker() {
    if (!trigger) return;
    const prev=trigger;
    trigger=null;
    prev.setAttribute("aria-expanded","false");
    shade.hidden=true;
    options.replaceChildren();
    if (prev.isConnected) prev.focus({preventScroll:true});
  }
  function pickerButton(btn,title,values,emptyLabel,changed,context="") {
    btn.classList.add("pick");
    btn.setAttribute("aria-haspopup","dialog");
    btn.setAttribute("aria-controls","picker");
    btn.setAttribute("aria-expanded","false");
    const label=v=>!v?emptyLabel:values===choices?pathLabel(v):v;
    function sync(v) {
      btn.value=v;
      btn.textContent=label(v);
      btn.classList.toggle("filtered",!!v);
      btn.setAttribute("aria-label",title+"，"+label(v)+(context?"，"+context:""));
    }
    sync("");
    btn.onclick=()=>{
      if (busy) return;
      closePicker();
      trigger=btn;
      btn.setAttribute("aria-expanded","true");
      $("pickTitle").textContent=title;
      $("context").textContent=context;
      $("context").hidden=!context;
      let current;
      options.classList.toggle("paths",values===choices);
      for (const value of ["",...values]) {
        if (title==="添加并列主题"&&(!value||[UNKNOWN,REJECT].includes(value)))continue;
        const option=node("button",title==="指定主题"&&!value?"恢复推荐 · "+emptyLabel:label(value));
        option.type="button";
        option.value=value;
        option.setAttribute("aria-pressed",String(value===btn.value));
        if (value===btn.value) current=option;
        option.onclick=()=>{
          closePicker();
          sync(value);
          changed(value);
        };
        options.append(option);
      }
      shade.hidden=false;
      (current||options.firstElementChild).focus();
    };
    return sync;
  }
  $("cancelPick").onclick=closePicker;
  shade.onclick=e=>{if (e.target===shade) closePicker()};
  win.addEventListener("keydown",e=>{
    if (!trigger) return;
    const items=Array.from(options.children);
    const i=items.indexOf(doc.activeElement);
    const step=options.classList.contains("paths")?1:2;
    const moves={ArrowRight:1,ArrowLeft:-1,ArrowDown:step,ArrowUp:-step};
    if (e.key==="Escape") closePicker();
    else if (e.key==="Tab") {
      const all=[$("cancelPick"),...items];
      all[(all.indexOf(doc.activeElement)+(e.shiftKey?-1:1)+all.length)%all.length].focus();
    } else if (e.key==="Home") items[0].focus();
    else if (e.key==="End") items.at(-1).focus();
    else if (Object.hasOwn(moves,e.key)) {
      items[Math.max(0,Math.min(items.length-1,i+moves[e.key]))].focus();
    } else return;
    e.preventDefault();e.stopPropagation();
  },true);
  const refresh=()=>{render();doc.querySelector("main").scrollTop=0};
  const resultFormats=[];
  function syncResultFormats(){
    const list=scanned?supported.filter(ext=>rows.some(r=>extension(r.name)===ext)):[...enabled];
    resultFormats.splice(0,resultFormats.length,...list);
    if(!list.includes($("format").value))filters.format("");
  }
  const filters={
    subject:pickerButton($("subject"),"筛选主题",choices,"全部主题",refresh),
    format:pickerButton($("format"),"筛选当前结果",resultFormats,"筛选格式",refresh),
    state:pickerButton($("state"),"筛选状态",["可入库","重复","已有附件","需检查","已入库","待整理"],"全部状态",refresh)
  };
  function resetFilters() {
    bucket="";$("query").value="";
    for (const set of Object.values(filters)) set("");
    doc.querySelector("main").scrollTop=0;
  }
  const date=t=>{const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};

  let rows=[],visible=[],busy=false,source="",scanned=false;
  const scope=mountScanScope(win,(message,error)=>{
    if(!scanned)syncResultFormats();
    status(error||scanned?message:"扫描范围已保存，点击「扫描微信文件」或「选择文件夹」开始。");
  });
  let bucket="",cancelScan=false;
  const tabs=new Map();
  for(const key of ["",...buckets]){
    const b=node("button",key||"全部");
    if(key)b.dataset.kind=key;
    const count=node("span");b.append(count);b.dataset.filter=key;
    b.onclick=()=>{bucket=key;refresh()};
    $("bucketBar").insertBefore(b,$("reviewRules"));
    tabs.set(key,{b,count});
  }
  const showReason=reviewPanel(win,r=>{
    const memory=readMemory();
    for(const item of rows)if(item===r||r.hash&&item.hash===r.hash){
      if(item!==r)item.verdict=null;
      recheck(item,memory);
    }
    render();
    status("已调整为「"+r.bucket+"」。"+(bucket&&bucket!==r.bucket?"切换到相应分组即可查看。":"")+"原件和已入库文献保持不变。");
  });
  const visibleFor=(r,filter)=>[r.override||r.subject,...(r.extra||[])].some(id=>matchesFilter(id,filter,$("nested").checked));
  $("nested").onchange=refresh;
  function tally() {
    const selected=rows.filter(r=>r.selected), eligible=visible.filter(selectable);
    $("chosen").textContent="已选 "+selected.length+" 份"+(selected.length?" · "+sizeText(selected.reduce((a,r)=>a+r.size,0)):"");
    $("all").checked=!!eligible.length&&eligible.every(r=>r.selected);
    $("all").indeterminate=!$("all").checked&&eligible.some(r=>r.selected);
    $("all").disabled=busy||!eligible.length;
    $("clear").disabled=busy||!selected.length;
    $("save").disabled=busy||!selected.length;
  }
  function render() {
    const q=norm($("query").value.trim());
    const {value:s}=$("subject"),{value:f}=$("format"),{value:t}=$("state");
    const filtered=rows.filter(r=>(!q||norm(r.name+" "+date(r.time)+" "+(r.aliases||[]).join(" ")).includes(q)) &&
      visibleFor(r,s) && (!f||r.name.toUpperCase().endsWith("."+f)) && (!t||t===r.state));
    for(const [key,{b,count}] of tabs){
      b.setAttribute("aria-pressed",String(bucket===key));
      count.textContent=key?filtered.filter(r=>r.bucket===key).length:filtered.length;
    }
    visible=filtered.filter(r=>!bucket||r.bucket===bucket);
    if (scanned) {
      const count=state=>rows.filter(r=>r.state===state).length;
      $("summary").textContent=source+"　共 "+rows.length+" 份　可入库 "+count("可入库")+"　重复 "+count("重复")+"　已有附件 "+count("已有附件")+"　显示 "+visible.length;
      $("empty").textContent=rows.length?"当前条件下没有文件，请调整筛选。":"没有匹配的文件。请检查上方「扫描格式」或改选文件夹。";
    }
    $("empty").hidden=!!visible.length;
    $("table").hidden=!visible.length;
    const frag=doc.createDocumentFragment();
    for (const r of visible) {
      const tr=node("tr"), eligible=r.state==="可入库";
      const box=node("input");box.type="checkbox";box.checked=!!r.selected;box.disabled=busy||!eligible;
      box.setAttribute("aria-label","选择 "+r.name);
      tr.classList.toggle("chosen",box.checked);
      box.onchange=()=>{r.selected=box.checked;tr.classList.toggle("chosen",box.checked);tally()};
      const name=node("button",r.name);
// ZOTERO_ONLY_BEGIN
      name.title="在访达中定位原文件";
      name.onclick=()=>{try {Zotero.File.pathToFile(r.path).reveal()}catch(e){status("无法定位原文件，请重新扫描。")}};
// ZOTERO_ONLY_END
      if(demo){name.title="示例文件";name.onclick=()=>status("这是虚构的文件名，没有关联真实文献。")}
      const col=node("td");col.append(name,node("small",extension(r.name)+"　"+date(r.time)+"　"+sizeText(r.size)+"　"+r.type));
      if (r.aliases?.length) {
        const aliases=node("small","另有 "+r.aliases.length+" 个相同副本，悬停查看文件名");
        aliases.title=r.aliases.join("\n");col.append(aliases);
      }
      const cell=node("td");
      if (eligible) {
        const sel=node("button");
        const paint=()=>sel.classList.toggle("manual",!!r.override);
        const sync=pickerButton(sel,"指定主题",choices,pathLabel(r.subject),value=>{
          r.override=value;
          r.extra=(r.extra||[]).filter(id=>id!==(r.override||r.subject));
          paint();
          if (!visibleFor(r,$("subject").value)) {
            status("已修改主题。该文件已移出当前筛选，可在「全部主题」中查看。");
            render();
            $("subject").focus();
          } else render();
        },r.name);
        sync(r.override||"");
        paint();
        sel.title=r.override?"已手动指定，点此可恢复推荐":r.keyword?"命中「"+r.keyword+"」":"可手动指定主题";
        cell.append(sel);
        if(!r.override&&r.ambiguous)cell.append(node("small","同名分支命中，请指定路径"));
        for(const id of r.extra||[]){
          const remove=node("button","× "+pathLabel(id));
          remove.className="extra drop";remove.title="移除此并列主题";
          remove.onclick=()=>{r.extra=r.extra.filter(x=>x!==id);render()};
          cell.append(remove);
        }
        const plus=node("button");
        pickerButton(plus,"添加并列主题",choices,"＋ 并列主题",value=>{
          if(value && value!==(r.override||r.subject) && ![UNKNOWN,REJECT].includes(value))
            r.extra=Array.from(new Set([...(r.extra||[]),value]));
          render();
        },r.name);
        plus.className="extra";
        if(rules.rows.length)cell.append(plus);
      } else cell.textContent=r.savedPath||[r.subject,...(r.extra||[])].map(id=>pathLabel(id)).join("、");
      const state=node("td");
      if (r.item) {
        const btn=node("button",r.state+" ↗");
        btn.title="在 Zotero 中定位";
// ZOTERO_ONLY_BEGIN
        btn.onclick=async()=>{try{const w=Zotero.getMainWindow();const item=await Zotero.Items.getAsync(r.item);await w.ZoteroPane.selectItem(item.parentID||item.id);w.focus()}catch(e){status("请重新扫描后定位。")}};
// ZOTERO_ONLY_END
        state.append(btn);
      } else state.textContent=r.state;
      if (r.note) {state.title=r.note;state.append(node("small",r.note.length>24?r.note.slice(0,23)+"…":r.note))}
      state.className=eligible?"ok":r.state==="需检查"?"focus":"muted";
      const reason=node("td"),tag=node("button",r.bucket,"verdict"),basis=node("button",r.reason);
      tag.className="verdict";tag.dataset.kind=r.bucket;basis.className="basis";
      tag.title="查看判断依据并纠正";tag.setAttribute("aria-label",r.bucket+"，查看 "+r.name+" 的判断依据");
      tag.onclick=basis.onclick=()=>showReason(r,tag);
      reason.append(tag,basis);
      const ck=node("td");ck.append(box);tr.append(ck,col,reason,cell,state);frag.append(tr);
    }
    $("list").replaceChildren(frag);tally();
  }
// ZOTERO_ONLY_BEGIN
  async function locked(task) {
    if(busy || processing) return status("正在处理上一批，请稍后重试。");
    processing=busy=true;cancelScan=false;
    for (const el of doc.querySelectorAll("button,input,textarea")) el.disabled=true;
    try {await task()}
    catch(e){status(cancelScan?"扫描已取消，保留上次结果。":"处理未完成。"+readable(e)+"　可尝试「选择文件夹」并检查访问权限。")}
    finally {
      processing=busy=false;
      if (!win.closed) {
        for (const el of doc.querySelectorAll("button,input,textarea")) el.disabled=false;
        render();
      }
    }
  }
  async function scan(dirs,title) {
    if (!dirs.length) throw Error("未找到微信文件目录。");
    cancelScan=false;$("stopScan").hidden=false;$("stopScan").disabled=false;
    $("stopScan").onclick=()=>{cancelScan=true;$("stopScan").disabled=true;status("正在取消扫描…")};
    let res;
    try{res=await preview(dirs,status,()=>cancelScan||win.closed)}
    finally{if(!win.closed)$("stopScan").hidden=true}
    if (win.closed) return;
    rows=res.files.sort((a,b)=>buckets.indexOf(a.bucket)-buckets.indexOf(b.bucket)||b.time-a.time);scanned=true;source=title;
    syncResultFormats();scope.scanned();resetFilters();
    $("online").checked=false;
    const notice=(res.errors?"有 "+res.errors+" 个文件或目录不可读。":"")+
      (res.missing?"有 "+res.missing+" 个本地文库附件无法比对。":"");
    status(notice+"全选只勾选文献候选。点彩色标签可查看依据、改判或恢复。");
  }
  const discard=()=>!rows.some(r=>r.selected)||win.confirm("重新扫描会清空勾选，继续吗？");
  $("scan").onclick=()=>{if(discard())locked(async()=>{
    status("正在查找微信下载文件…");
    let dirs;
    try {dirs=await wechatDirs()}catch(e){throw Error("无法读取微信目录。请在微信里把文献另存到一个文件夹，再手动选择该文件夹。")}
    await scan(dirs,"微信");
  })};
  $("folder").onclick=()=>{if(discard())locked(async()=>{
    const {FilePicker}=ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
    const fp=new FilePicker();fp.init(win,"选择存放文献的文件夹",fp.modeGetFolder);
    if (await fp.show()===fp.returnOK) await scan([fp.file],"文件夹");
  })};
// ZOTERO_ONLY_END
  $("all").onchange=()=>{for(const r of visible)if(selectable(r))r.selected=$("all").checked;render()};
  $("clear").onclick=()=>{for(const r of rows)r.selected=false;render()};
  $("query").oninput=refresh;

  setupEditor(win,change=>{
    let invalid=0;
    const memory=readMemory();
    $("currentTemplate").textContent=configured?profileName(settings.template):"未选模板";
    for(const r of rows)if(!r.item){
      const extras=(r.extra||[]).filter(id=>choices.includes(id));
      if((r.override&&!choices.includes(r.override)) || extras.length!==(r.extra||[]).length){
        if(r.override&&!choices.includes(r.override))r.override="";
        r.selected=false;invalid++;
      }
      Object.assign(r,classify(r.name));
      for(const alias of r.aliases||[]){
        const alt=classify(alias);
        if(combine(r.subject,alt.subject)===alt.subject)Object.assign(r,alt);
      }
      r.extra=extras.filter(id=>id!==(r.override||r.subject));
    }
    for(const r of rows)recheck(r,memory);
    const prev=$("subject").value;
    filters.subject(choices.includes(prev)?prev:"");
    scope.sync();syncResultFormats();
    if(!demo)rows.sort((a,b)=>buckets.indexOf(a.bucket)-buckets.indexOf(b.bucket)||b.time-a.time);
    if(!scanned)$("summary").textContent="勾选上方格式后，扫描微信或选择文件夹。";
    refresh();
    status("设置已保存。全选仅勾选文献候选。"+(invalid?invalid+" 份文件的手动路径已停用，已取消勾选。":"")+(change?"新格式将在下次扫描时启用。":"已刷新建议。"));
  });
  $("save").onclick=()=>{
    const pick=rows.filter(r=>r.selected&&r.state==="可入库");
    if(!pick.length) return;
    const review=pick.filter(requiresReview);
    if(review.length){
      const list=review.slice(0,6).map(r=>"「"+r.name+"」 · "+r.report.why).join("\n");
      if(!win.confirm("其中 "+review.length+" 份需要复核或可能含有私人信息。\n"+list+
        (review.length>6?"\n还有 "+(review.length-6)+" 份。":"")+
        "\n这些文件会跳过联网识别。入库后仍可能随 Zotero 同步上传。确认已核对并继续吗？"))return;
    }
    if(demo){status("离线体验不会写入 Zotero。所选路径有 "+new Set(pick.flatMap(r=>[r.override||r.subject,...(r.extra||[])])).size+" 个，共 "+pick.length+" 份附件。");return}
// ZOTERO_ONLY_BEGIN
    const hide=pick.filter(r=>!visible.includes(r)).length, online=$("online").checked;
    const message="将 "+pick.length+" 份文件复制到个人文库「书斋 · Shuzhai」。原件会保留。"+
      (hide?"\n其中 "+hide+" 份已勾选，但被当前筛选条件隐藏。":"")+
      "\nZotero 会沿用你的同步设置，可能上传附件。"+
      (online?"\n已开启联网识别，可能向 Zotero 发送文档前几页的文字或标识符。":"")+"\n\n确认入库吗？";
    if (!win.confirm(message)) return;
    locked(async()=>{
      const s=await saveRows(pick,online,status);
      if (win.closed) return;
      $("online").checked=false;
      resetFilters();
      const todo=pick.filter(r=>r.state==="已入库"&&!Zotero.Items.get(r.item)?.parentID).length;
      status("已归类 "+s.saved+" 份，已有 "+s.skipped+" 份，待整理 "+s.partial+" 份，失败 "+s.failed+" 份。"+
        (s.recognitionError?"联网识别未完成。":"")+(todo?todo+" 份仍缺题录，引用前请右键附件创建父条目。":"请在引用前核对题录。"));
    });
// ZOTERO_ONLY_END
  };
  $("summary").textContent="勾选上方格式后，扫描微信或选择文件夹。";
  if(demo){
    $("folder").hidden=true;
    $("scan").textContent="按格式预演";
    $("scan").onclick=()=>{
      if(rows.some(r=>r.selected)&&!win.confirm("重新预演将清空当前文件勾选，继续吗？"))return;
      showDemo(demo.filter(item=>enabled.includes(extension(item.name))));
      scope.scanned();syncResultFormats();resetFilters();refresh();
      status("这次预演只展示勾选格式的示例。样本不包含全部 21 种格式。");
    };
    $("online").closest("div").textContent="模拟书目 · 设置只保存在本浏览器，不会访问文件或 Zotero。";
    $("save").textContent="预演归档";
    function showDemo(list){
    rows=list.map(item=>({...item,aliases:[],time:Date.now(),size:1000000,state:"可入库",...classify(item.name)}));
    const memory=readMemory();for(const r of rows)recheck(r,memory);
    }
    showDemo(demo);
    status("示例按模拟的文件名、页数与正文片段判断。点彩色标签查看原因或纠正。");
    source="示例";scanned=true;
  }
  syncResultFormats();render();
  $("currentTemplate").textContent=configured?profileName(settings.template):"未选模板";
  if(!demo&&!configured)$("settings").click();
}
let processing=false;
