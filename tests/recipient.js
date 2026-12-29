// Executed only in the clean receiving profile built by tests/zotero.py.
(async()=>{
 if(Zotero.DataDirectory.dir!==testRoot+"/data")return;
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const record=s=>IOUtils.writeUTF8(testRoot+"/result",s+"\n",{mode:"appendOrCreate"});
 try{
   await Zotero.uiReadyPromise;
   check(!configured&&!Object.keys(profiles).length,"recipient was not clean");
   const received=await readTemplateFile(join(testRoot,"received.json"));
   check(!received.includes("课程")&&!received.includes("测试简历"),"private topic included");
   const data=parseTemplate(received);
   const plan=planImport(data,profiles);
   check(!readPref(treeKey)&&plan.counts.added===3,"preview modified preferences");
   saveTree(plan.model);reload();
   check(profileName(settings.template)==="生产理论研读","lost label");
   check(pathLabel(classify("生产理论的马克思.pdf").subject)==="个人研究 › 生产理论 › 马克思","recipient classification");
   check(planImport(data,profiles).duplicate,"repeated new import");
   check(planImport(data,profiles,settings).counts.skipped===3,"merge duplicate");
   check(enabled.join()==="PDF,EPUB","sender scan settings leaked");
   check(!Zotero.Collections.getByLibrary(lib(),true).length,"library modified");
   restorePrevious();
   check(!configured&&!Object.keys(profiles).length,"first import undo");
   await record("PASS · second fresh Zotero profile received the selected subtree, same classification and no leaked settings");
   await record("ALL PASSED");
 } catch(e){await record(e+" "+e.stack)}
 finally{Services.startup.quit(Components.interfaces.nsIAppStartup.eAttemptQuit)}
})();
