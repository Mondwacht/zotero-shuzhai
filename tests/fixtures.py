"""Small synthetic fixtures only. No external packages, network, or user documents."""
import os,time,zipfile
def pdf(text):
 stream=('BT /F1 14 Tf 20 600 Td ('+text+') Tj ET').encode()
 objects=[b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Count 1 /Kids [3 0 R] >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',b'<< /Length %d >>\nstream\n'%len(stream)+stream+b'\nendstream']
 result=b'%PDF-1.4\n';offsets=[]
 for i,s in enumerate(objects):
  offsets.append(len(result));result+=b'%d 0 obj\n'%(i+1)+s+b'\nendobj\n'
 pos=len(result);result+=b'xref\n0 6\n0000000000 65535 f \n'
 for n in offsets:result+=b'%010d 00000 n \n'%n
 return result+b'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n'%pos
def fixtures(d):
 d.mkdir()
 (d/'001.pdf').write_bytes(pdf('Abstract - synthetic case. Keywords - Art. References.'))
 (d/'电子发票制度研究.pdf').write_bytes(pdf('Abstract - test case. Keywords - history. DOI 10.1234/test.'))
 (d/'无文字.pdf').write_bytes(pdf(''))
 (d/'坏文件.pdf').write_bytes(b'bad')
 (d/'普通.txt').write_text('文件里只有一般的说明。')
 (d/'无标题.txt').write_text('摘要：这是临时虚构文本。关键词：测试 参考文献')
 (d/'未发表初稿.docx').touch()
 for name,body in [('未发表初稿','<w:p>摘要 研究 关键词 参考文献</w:p>'),('记录','<w:tbl><w:tr><w:tc>填表日期 申请人签字 审批意见</w:tc></w:tr></w:tbl>'),('文档','<w:p>摘要 资料 关键词 参考文献</w:p>')]:
  with zipfile.ZipFile(d/(name+'.docx'),'w',zipfile.ZIP_DEFLATED) as z:
   z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'</w:body></w:document>')
 with zipfile.ZipFile(d/'书.epub','w',zipfile.ZIP_DEFLATED) as z:
  z.writestr('META-INF/container.xml','<container><rootfiles><rootfile full-path="OPS/book.opf"/></rootfiles></container>')
  z.writestr('OPS/book.opf','<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier>urn:isbn:9781234567897</dc:identifier><dc:publisher>示例出版社</dc:publisher></metadata>')
 with zipfile.ZipFile(d/'文章.odt','w',zipfile.ZIP_DEFLATED) as z:z.writestr('content.xml','<body>摘要 关键词 学术测试</body>')
 for f in d.iterdir():os.utime(f,(time.time()-30,time.time()-30))
