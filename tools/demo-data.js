// Fictional excerpts are evaluated by the same classifier used by the XPI.
mount(window,[
  ["生成艺术与机器绘画.pdf","摘要 本文探讨机器绘画。关键词 生成艺术 参考文献",18],
  ["电子发票制度研究.pdf","摘要 数字制度研究。关键词 发票管理 参考文献",12],
  ["差旅报销单.docx","申请人签字 审批意见 单位盖章",0,true],
  ["艺术生产中的文化劳动.epub","读书会出版社 ISBN 978-7-000-00000-1 目录",0],
  ["电影中的视觉文化.pdf","Journal of Cinema · Abstract · Keywords · References",21],
  ["读书会报名表.docx","填表日期 报名信息",0,true],
  ["001扫描件.pdf","",155,false,"文字过少，可能为扫描件"],
  ["古代小说叙事.pdf","摘要 叙事理论 关键词 小说 参考文献",28],
  ["语言学与翻译研究.epub","文学出版社 目录",0],
  ["人工智能美学_未发表初稿.docx","摘要 新媒介与美学。关键词 视觉文化",0],
  ["课程讲义.pptx","",0,false,"此格式未解析正文"],
  ["个人简历_AI产品实习生.pdf","求职意向 期望薪资",1],
  ["马克思与社会批判.pdf","摘要 社会理论 关键词 社会批判",8],
  ["康德的美学与伦理学.pdf","哲学出版社 目录",298],
  ["毕业论文通知书.pdf","",1,false,"文字过少，可能为扫描件"]
].map(([name,text,pages,table,warning],i)=>({
  name,hash:"fictional-"+i,signals:signals(text,pages,"模拟抽样",!!table,warning)
})));
