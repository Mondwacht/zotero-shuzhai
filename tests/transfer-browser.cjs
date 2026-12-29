const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking','--no-first-run']});
 const errors=[];
 try{
  async function create(){
    const p=await b.newPage({viewport:{width:1040,height:770}});
    p.setDefaultTimeout(3500);p.on('pageerror',e=>errors.push(String(e)));
    await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,"../demo.html")).href);
    await p.click("#settings");return p;
  }
  const p=await create();
  const click=s=>p.click(s);
  await click('[data-template="art"]');await click('#shareTab');
  await click('[value="art-9"]');
  assert.match(await p.innerText('#outCount'),/9 个主题/);
  await p.fill('#exportName','读书会分享');
  if(process.env.SHOT)await p.screenshot({path:"docs/screenshots/export.png"});
  const [file]=await Promise.all([p.waitForEvent('download'),click('#saveJson')]);
  const json=fs.readFileSync(await file.path(),'utf8');
  assert.equal(JSON.parse(json).topics.length,9);
  assert(!json.includes("表演艺术"));
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>{window.simulated=s}}}));
  await click('#copyJson');await p.waitForFunction(()=>window.simulated&&document.querySelector('#exchangeNote').textContent.includes('复制'));
  assert.equal(await p.evaluate(()=>window.simulated),json);
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:null}));
  await click('#copyJson');await p.waitForSelector('#manualCopy');
  if(await p.isVisible('#manualCopy'))assert.equal(await p.inputValue('#manualCopy'),json);
  else assert.match(await p.innerText('#exchangeNote'),/复制/);
  await click('#receiveTab');await click('#sampleJson');await click('#mergeMode');
  assert.match(await p.innerText('#stats'),/新增 3.*冲突 2.*跳过 1/);
  if(process.env.SHOT)await p.screenshot({path:"docs/screenshots/import.png"});
  await click('#extend');await click('#acceptTemplate');await click('#apply');
  await p.reload();await p.click("#settings");assert.match(await p.innerText('#topics'),/机器绘画/);
  await click('#shareTab');await click('#receiveTab');await click('#sampleJson');await click('#mergeMode');
  assert(await p.isDisabled('#acceptTemplate'));
  await click('#backToEditor');p.once('dialog',d=>d.accept());await click('#restore');await click('#settings');
  assert.equal(await p.locator('[data-template]').count(),5);
  const q=await create();
  await q.click('#shareTab');
  const [chooser]=await Promise.all([q.waitForEvent('filechooser'),q.click('#openJson')]);
  await chooser.setFiles(await file.path());
  await q.waitForSelector('#review',{state:'visible'});
  assert.equal(await q.inputValue('#newLabel'),'读书会分享');
  await q.click('#acceptTemplate');await q.click('#cancelSettings');await q.reload();await q.click("#settings");
  assert.equal(await q.locator('[data-template]').count(),5);
  await q.click('#shareTab');await q.fill('#incoming',json);await q.click('#parseText');await q.click('#acceptTemplate');await q.click('#apply');
  await q.reload();await q.click("#settings");assert.equal(await q.innerText('#activeName'),'读书会分享');
  await q.click('#templateTab');assert.equal(await q.locator('[data-template]').count(),6);
  await q.click('#shareTab');await q.click('#receiveTab');await q.fill('#incoming',json);await q.click('#parseText');
  assert(await q.isDisabled('#acceptTemplate'));assert.match(await q.innerText('#exchangeNote'),/已存在/);
  await q.fill('#incoming','{bad');await q.click('#parseText');assert.match(await q.innerText('#exchangeNote'),/无法读取/);
  await q.setViewportSize({width:740,height:510});await q.click('#sampleJson');await q.click('#acceptTemplate');await q.click('#apply');
  assert.deepEqual(errors,[]);
  console.log('PASS: export, clipboard, browser file handoff, preview, optional merge, paste, undo, duplicate, malformed data and compact mode');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
