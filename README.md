<p align="center"><img src="src/icons/shuzhai-96.png" alt="书斋，一扇窗下摊开的书" width="84"></p>
<h1 align="center">书斋 · Shuzhai for Zotero</h1>
<p align="center">把微信和本地文件夹里的书与论文整理到 Zotero，先核对，再入库。</p>
<p align="center"><b>Mondwacht</b>　·　1.4.0 Beta 3　·　macOS　·　Zotero 10.0.x</p>
<p align="center"><a href="README.en.md">English</a>　·　<a href="docs/guide.md">使用指南</a>　·　<a href="PRIVACY.md">隐私说明</a>　·　<a href="CHANGELOG.md">更新记录</a></p>

同一本书被转发了三次，文件名各不相同。下载目录里还混着报销单、会议通知和未发表的初稿。书斋会比对文件内容，在入库前列出文献候选、需要确认的资料和疑似非学术文件。你可以点开每条建议，查看依据并纠正。

![虚构书目演示，显示筛选依据、主题建议和入库状态](docs/screenshots/inbox.png)

## 先试用，再决定是否安装

- **浏览器体验**　下载本仓库的 [demo.html](demo.html)，用浏览器打开。页面包含 15 个虚构样本，可以试分和交换模板，不会连接真实文库。在 GitHub 文件页点 **Download raw file** 可保存 HTML。
- **桌面安装**　从 [Releases](https://github.com/Mondwacht/zotero-shuzhai/releases) 选择测试版的 `zotero-shuzhai-1.4.0-beta.3.xpi`。如果仓库尚未发布安装包，可按下方步骤构建。
- 打开 Zotero 的 **工具 → 插件**，将 XPI 拖入插件窗口并确认安装。然后从 **工具 → 书斋 · 文献收件箱…** 打开。界面为中文。

建议首次使用时新建测试文件夹，放入一篇论文、一个改名副本和一份模拟表格。点「选择文件夹」，核对结果后只勾选想保存的文件。原件会保留，入库会增加磁盘占用。

## 阅读之前，先整理好资料

| 你想做什么 | 书斋提供的操作 |
| --- | --- |
| 从微信里找回书籍和论文 | 扫描本机已下载的文件，或手动选择文件夹。默认只查 PDF、EPUB，主界面可选 21 种格式。 |
| 跳过相同文件 | 对比本批和个人文库中本机可读的受支持附件。字节完全相同的文件会被标出。 |
| 避免把发票和简历混进文库 | 查看判定依据，设置文件名保留词和排除词。表头全选只勾选可见的文献候选。 |
| 按课程或课题归档 | 五种起始模板、三级主题、匹配优先级和并列主题。多个分类可指向同一个附件。 |
| 和同学分享规则 | 导出选中的目录与关键词。接收方可预览差异，另存或合并。[示例模板](samples/art-reading-group.json) |

### 为什么这篇论文会被标记？

例如《电子发票制度研究》既命中「发票」，正文又有摘要、关键词和参考文献。书斋会让你确认。点击标签可以查看线索，再决定是否将它保留为文献。

![查看相互冲突的线索并进行人工纠正](docs/screenshots/reasons.png)

## 使用边界

- 当前测试目标为 macOS 和 Zotero 10.0.x。在其他系统上尚未验证微信目录识别。微信文件位置变化或访问受限时，可以手动选择文件夹。
- 使用本机规则，不调用外部 AI，不做 OCR。不能判断不同译本或不同扫描件是否应该合并。支持保存某格式，不代表能识别该格式的正文或题录。
- 选择「扫描微信文件」可能遍历本机多个账号的已下载文件目录。筛选和查重不读取聊天数据库。选择文件夹可以缩小范围。
- 联网题录识别默认关闭。即使不开启，确认入库后仍沿用 Zotero 的同步设置。处理敏感资料前请先阅读[数据处理说明](PRIVACY.md)。

## 从源码构建

在项目根目录运行，使用 Python 3.9 或以上版本，无需安装 Python 第三方包。

```sh
python3 -B tools/build.py
python3 -B tools/demo.py
```

安装包和校验值写入 `dist/`，体验页为根目录的 `demo.html`。测试与打包细节见[开发指南](CONTRIBUTING.md)。

## 反馈与计划

可在 [Issues](https://github.com/Mondwacht/zotero-shuzhai/issues) 中提供虚构文件名、应用版本、复现步骤和预期结果。请先遮住个人资料。后续计划见[路线图](ROADMAP.md)。

由 [Mondwacht](https://github.com/Mondwacht) 开发。书斋是独立的第三方插件，与 Zotero 官方及微信无隶属关系。本仓库当前用于私有测试，尚未授予开源许可。
