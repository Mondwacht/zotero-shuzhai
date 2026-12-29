# 数据和隐私

## 桌面独立版 1.5.2

书斋在本机读取你选择的文件和目录，使用文件名、部分正文与文件内容进行筛选和查重。不会上传文献或读取聊天数据库。模板、记住的纠正和保存位置保存在本机。关闭窗口前请按需保存本次结果。导出的清单可能含文件名与相对路径，分享模板前请检查个人关键词。若选择系统同步目录，副本可能由相应的同步服务上传。

Desktop 1.5.2 processes selected files locally. Settings remain on this computer. Review exported names, paths and keywords before sharing. A sync service can upload copies placed in a synced folder.

## Zotero 插件 1.4.0 Beta 3

以下说明适用于插件。开发者为 Mondwacht。[English](#english)

## 哪些数据会被读取

- 只有主动选择扫描入口后才查找文件。微信入口查找 macOS 微信本地下载目录，可能遍历多个账号的文件。程序不解析聊天记录数据库，也不会代你登录微信。
- 文件名、扩展名、位置、大小、修改时间用于列出文件。SHA-256 查重会读取候选文件，以及个人文库中大小相同、能在本机读取的受支持附件。文件打开和内容抽样不等于写入文库。
- 文献筛选会在本机抽取部分 PDF、EPUB、DOCX、ODT、TXT 和 MD 信息。规则检查有限的文字片段或结构特征，具体范围见[格式表](docs/guide.md)。其余格式以文件名和格式为主。插件没有额外的分析服务器、遥测或云端 AI 服务。

## 哪些数据会被保存

| 操作 | 影响 |
| --- | --- |
| 扫描和预览 | 文件列表和依据在当前窗口中使用。不会因此创建文献或删除原文件。 |
| 保存设置 | 当前模板、分级目录、关键词、扫描格式、保留词与排除词、本地分类映射和回退配置保存在本机 Zotero 配置中。 |
| 记住纠正 | 选择启用后，用本机内容指纹和类别记录最多 500 条纠正。相同内容可跨模板匹配。可在判断窗口逐条清除。 |
| 导出与复制 | JSON 或剪贴板内容含分享名、所选目录和上级名称、关键词、优先级、启用状态和临时编号。不附带原文件、账号、文件路径、文库标识或纠正记录。手写在名称和关键词中的个人内容不会被过滤。 |
| 批量入库 | 经确认后在个人文库创建受管理副本与相关分类。可能触发 Zotero 自身的索引和同步。手动移除插件不会清理这些文件。 |
| 浏览器体验页 | 默认使用虚构书目。设置和模拟纠正尝试保存在浏览器本地存储中。你选择打开或粘贴的模板仍属于真实数据。 |

## 哪些操作可能联网

1. **联网题录识别默认关闭。** 开启后，书斋可调用 Zotero 的识别服务处理符合条件的 PDF、EPUB。文档开头的文字或标识符可能发往外部。存在已知风险线索的文件会跳过插件发起的识别，但规则可能漏判。
2. **文库同步独立生效。** 即使关闭题录识别，已导入的题录、文件、批注或全文索引仍可能按照 Zotero 设置同步。请先检查[同步设置](https://www.zotero.org/support/sync)。
3. **插件更新检查。** Zotero 可以根据插件清单请求 GitHub 上的 updates.json。GitHub 可能收到普通网络请求信息。私有仓库在未认证时可能不可达。本版不包含访问令牌，默认更新清单为空。插件不把文献或筛选结果发给该地址。

请在反馈前遮住真实姓名、文件名、路径、账号和私密关键词，尽量提供可复现的虚构样本。

## English

Shuzhai scans user-selected local folders or downloaded WeChat files on macOS. The WeChat shortcut can cover more than one account. It does not read chat databases. Exact deduplication reads file bytes locally. Screening processes limited text and metadata locally without external AI or analytics.

Rules and optional file-hash decisions are stored in the local Zotero profile. Shared JSON contains selected names, keywords, priorities, enabled states and temporary identifiers. Review user-entered text before sharing. The standalone demo uses fictional samples and browser storage.

Optional Zotero metadata recognition may transmit text or document identifiers. Zotero sync is independent and may upload imported data. Zotero can also request the update manifest from GitHub. The private beta ships with an empty update list and no credentials. Removing the add-on does not remove imported files or necessarily erase local preferences.
