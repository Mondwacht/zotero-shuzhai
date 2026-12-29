const subjects = [
  ["艺术与美学","美学 艺术 藝術 绘画 雕塑 美术 戏剧 戏曲 音乐 摄影 影像 电影 影视 建筑 设计史 视觉 舞蹈 书法 文艺学 审美 塞尚 达·芬奇 绘图 戏剧理论 theatre drawing aesthetic aesthetics art arts cinema film"],
  ["哲学与宗教","哲学 哲學 伦理 形而上学 宗教 佛教 道教 神学 现象学 认识论 存在论 本体论 思想史 黑格尔 康德 马克思 尼采 福柯 海德格尔 德勒兹 奥古斯丁 辩证法 德里达 阿多尔诺 列维纳斯 齐泽克 韩炳哲 阿甘本 本雅明 朗西埃 自由意志 世俗信仰 现象学家 虚拟世界 查默斯 哲思 启蒙主义 realism metaphysics philosophy religion theology ethics"],
  ["文学与语言","文学 文學 小说 詩歌 诗歌 散文 诗学 文论 叙事 语言 语文 翻译 修辞 语义 文体学 卡尔维诺 莎士比亚 克里斯蒂娃 罗兰·巴特 詹姆逊 史蒂文斯 stevens literature literary poetry novel linguistics"],
  ["历史与考古","历史 歷史 史学 史料 档案 考古 古代史 近代史 现代史 中国史 世界史 口述史 断代史 history historical archaeology"],
  ["社会学与人类学","社会学 社會學 社会理论 社会研究 社会史 脆弱社会 城市空间 城市权利 田野 人类学 民族志 民俗 农村 城乡 阶层 性别 女性主义 家庭研究 劳动研究 sociology anthropology gender feminist"],
  ["文化与传播","文化 媒介 传播 新媒体 媒体 媒体研究 平台社会 数据殖民 传媒 新闻 数字人文 符号学 出版研究 平台研究 短视频 media communication cultural culture"],
  ["政治与法律","政治 法律 法学 国家治理 公共政策 公共管理 国际关系 宪法 著作权 版权 知识产权 politics political law copyright"],
  ["经济与管理","经济 资本论 经济学 金融 产业研究 管理学 企业管理 市场营销 商业史 economics economy management"],
  ["教育与心理","教育 教学 心理 精神分析 弗洛伊德 认知科学 大学史 pedagogy education psychology"],
  ["研究方法与写作","研究方法 方法论 质性研究 定量研究 文献综述 学术写作 论文写作 论文选题 学术规范 统计方法 methodology methods"]
];
// Only these five template IDs may appear in the editor.
const templates=[
  {id:"general",label:"人文社科通用",summary:"跨学科阅读与日常资料整理",groups:subjects.map(([name,keys])=>[name,keys.split(" ").join("、")])},
  {id:"art",label:"艺术学与美学",summary:"艺术理论、媒介与创作实践",groups:[
    ["艺术理论","艺术史、艺术理论、艺术哲学、艺术学",[
      ["美学","美学、审美、感性、aesthetics"],["艺术生产","艺术生产、艺术劳动、文化劳动、艺术创作"]]],
    ["视觉文化","视觉文化、图像、观看、视觉研究",[
      ["电影与摄影","电影、胶片、摄影、镜头、cinema、photography"],["绘画与雕塑","绘画、油画、雕塑、美术史、雕刻"]]],
    ["数字艺术","数字艺术、数字美学、新媒体艺术、媒介艺术",[
      ["生成艺术","生成艺术、人工智能、生成式影像、算法艺术、AI、AIGC、generative art"],
      ["互动艺术","互动艺术、沉浸式、装置艺术、虚拟现实"]]],
    ["表演艺术","表演、戏曲、戏剧、音乐、舞蹈、编舞、theatre"]
  ]},
  {id:"literature",label:"文学与语言学",summary:"从作家作品到语言研究",groups:[
    ["中国文学","中国文学、中文文学",[
      ["古代文学","古代文学、诗经、唐诗、宋词、明清小说、古典文学"],
      ["现当代文学","现代文学、现当代文学、当代文学、鲁迅、张爱玲"]]],
    ["外国与比较文学","外国文学、比较文学、世界文学、莎士比亚、卡夫卡、comparative literature"],
    ["文学理论","文学理论、文论、文学批评、小说、诗学、literary theory",[
      ["叙事学","叙事、叙述者、视角、narratology"],["文体学","文体、修辞、stylistics"]]],
    ["语言学","语言学、语言研究、linguistics",[
      ["语义与语用","语义、语用、话语分析、semantics"],["翻译研究","翻译、译介、译本、translation"]]]
  ]},
  {id:"philosophy",label:"哲学与思想史",summary:"思想传统、人物与理论问题",groups:[
    ["中国哲学","中国哲学、经学、先秦、道家、儒学、庄子、论语"],
    ["西方哲学","西方哲学、古希腊、柏拉图、亚里士多德",[
      ["德国古典哲学","德国古典哲学、康德、黑格尔、Kant、Hegel"],
      ["现象学","现象学、胡塞尔、海德格尔、phenomenology"]]],
    ["思想史","思想史、观念史、概念史、思想研究",[
      ["社会批判","马克思、资本论、法兰克福学派、批判理论、阿多尔诺"],
      ["当代法国思想","福柯、德勒兹、德里达、法国哲学"]]],
    ["哲学问题","哲学、philosophy",[
      ["认识论","认识论、知识论、真理、epistemology"],["伦理学","伦理、道德、正义、ethics"]]]
  ]},
  {id:"blank",label:"自定义空白",summary:"自行创建目录，只保留非文献排除规则",groups:[]}
];
const templateById=id=>templates.find(t=>t.id===id);
function templateNodes(id){
  const nodes=[];
  function add(groups,parent=null){
    for(const [name,terms,children] of groups){
      const key=id+"-"+nodes.length;
      nodes.push({id:key,parent,name,terms,on:true});
      if(children)add(children,key);
    }
  }
  add(templateById(id).groups);
  nodes.push({id:REJECT,name:nonlit,on:true,parent:null,terms:rejectTerms});
  return nodes;
}
