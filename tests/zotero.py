"""macOS 10.0.x isolated integration test. Uses only temporary preferences and fixtures."""
from pathlib import Path
import json,ctypes as c,struct,os,sys,zipfile,time,tempfile,subprocess
root=Path(__file__).resolve().parents[1]
def pack(data):
 lib=c.CDLL('/usr/lib/libcompression.dylib')
 src=json.dumps(data,separators=(',',':')).encode()
 n=len(src)
 out=c.create_string_buffer(n*2+4096)
 l=lib.compression_encode_buffer(out,len(out),src,n,None,0x101)
 assert l>0
 return b'mozLz40\0'+struct.pack('<I',n)+out.raw[:l]
def run(d,receiver=False):
 p=d/'profile'
 e=p/'extensions'
 staged=e/'staged'
 staged.mkdir(parents=True)
 for name in ('data','sample'): (d/name).mkdir()
 legacy=json.dumps({'formats':['TXT','DOCX'],'terms':[['旧专题','旧分类词'],['博论相关','博论关键字'],['文学与语言',''],['疑似非文献','测试简历']]},ensure_ascii=False)
 prefs={'extensions.zotero.useDataDir':True,'extensions.zotero.dataDir':str(d/'data'),'extensions.zotero.firstRun2':False,'extensions.zotero.sync.autoSync':False,'extensions.zotero.automaticUpdates':False,'extensions.zotero.httpServer.enabled':False,'extensions.zotero.integration.enabled':False,'extensions.update.enabled':False,'app.update.auto':False,'extensions.zotero.autoRecognizeFiles':False,'extensions.shuzhai.settingsV2':legacy}
 prefs["extensions.mondwacht.shuzhai.templatesV4"]=json.dumps({"current":"previous","profiles":{"previous":{"template":"previous","name":"saved old settings"}}})
 if receiver:
  prefs.pop('extensions.shuzhai.settingsV2')
  prefs.pop('extensions.mondwacht.shuzhai.templatesV4')
 (p/'user.js').write_text(''.join('user_pref('+json.dumps(k)+', '+json.dumps(v,ensure_ascii=False)+');\n' for k,v in prefs.items()))
 state={'addons':{},'staged':{},'path':str(e)}
 manifest=json.loads((root/'src/manifest.json').read_text())
 addon=manifest['applications']['zotero']['id']
 state['staged'][addon]={}
 sys.path.insert(0,str(root/'tools'))
 from build import filename
 package=root/'dist'/filename()
 with zipfile.ZipFile(package) as z,zipfile.ZipFile(staged/(addon+'.xpi'),'w') as out:
  assert json.loads(z.read('manifest.json'))==manifest
  for n in z.namelist():
   content=z.read(n)
   if n=='bootstrap.js':
    suite='recipient.js' if receiver else 'integration.js'
    content+=('\nconst testRoot='+json.dumps(str(d))+';\n'+(root/'tests'/suite).read_text()).encode()
   out.writestr(n,content)
 (p/'addonStartup.json.lz4').write_bytes(pack({'app-profile':state}))
 for name,s in [('生产理论的马克思','first'),('改名生产理论的马克思','first'),('思想史中的马克思','second'),('手工调整','third')]:
  f=d/'sample'/(name+'.txt');f.write_text(s);os.utime(f,(time.time()-35,time.time()-35))
 from fixtures import fixtures
 fixtures(d/"records")
 with (d/'log').open('wb') as out:
  proc=subprocess.Popen(['/Applications/Zotero.app/Contents/MacOS/zotero','-no-remote','-profile',str(p),'-offline','-headless','-ZoteroDebugText'],stdout=out,stderr=out,env={**os.environ,'HOME':str(d),'MOZ_HEADLESS':'1','MOZ_NO_REMOTE':'1'})
  try:proc.wait(timeout=50)
  except subprocess.TimeoutExpired:proc.terminate();proc.wait(timeout=10)
 result=(d/'result').read_text() if (d/'result').exists() else 'no tests ran'
 print(result)
 if 'ALL PASSED' not in result:
  for line in (d/'log').read_text(errors='replace').splitlines():
   if any(term in line for term in ('shuzhai','bootstrap.js','panel.xhtml','TypeError','ReferenceError')):print(line[:260])
  sys.exit(1)
with tempfile.TemporaryDirectory(prefix='shuzhai-isolated-',dir='/private/tmp') as tmp:
 sender=Path(tmp)/'sender'
 receiver=Path(tmp)/'receiver'
 run(sender)
 receiver.mkdir()
 (receiver/'received.json').write_bytes((sender/'public.json').read_bytes())
 run(receiver,True)
