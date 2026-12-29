<p align="center"><img src="src/icons/shuzhai-96.png" width="78" alt="书斋"></p>
<h1 align="center">书斋 · Shuzhai</h1>
<p align="center">整理微信和本地文件夹里的书与论文。先核对，再归档，原件留在原处。</p>
<h3 align="center"><a href="https://github.com/Mondwacht/zotero-shuzhai/raw/refs/heads/main/downloads/v1.5.2/Shuzhai-1.5.2-Windows-x64.exe">↓ Windows 版下载（EXE）</a>　·　<a href="https://github.com/Mondwacht/zotero-shuzhai/raw/refs/heads/main/downloads/v1.5.2/Shuzhai-1.5.2-macOS.dmg">↓ Mac 版下载（DMG）</a></h3>
<p align="center"><a href="https://shuzhai.victoriousauk33.chatgpt.site/">产品官网</a>　·　<a href="downloads/v1.5.2/">安装指南</a>　·　<a href="PRIVACY.md">数据和隐私</a>　·　<a href="CHANGELOG.md">更新记录</a>　·　<a href="README.en.md">English</a></p>

## 桌面独立版 1.5.2

不用安装 Zotero。选择本地目录后，书斋会标出完全相同的文件，给出分类建议，并把你选中的文献复制到指定文件夹。

| 平台 | 直接下载 | 使用前请留意 |
| --- | --- | --- |
| macOS 13+ · Apple 芯片和 Intel | [DMG · 438 KiB](https://github.com/Mondwacht/zotero-shuzhai/raw/refs/heads/main/downloads/v1.5.2/Shuzhai-1.5.2-macOS.dmg) | 已在 Apple 芯片上启动测试。仅临时签名，未公证。 |
| Windows 10 / 11 · x64 | [EXE · 6.2 MiB](https://github.com/Mondwacht/zotero-shuzhai/raw/refs/heads/main/downloads/v1.5.2/Shuzhai-1.5.2-Windows-x64.exe) | 单文件试用版，需 WebView2。未签名，尚未在 Windows 真机启动验证。 |

[获取 SHA-256 校验清单](downloads/v1.5.2/SHA256SUMS.txt) · [官网下载页](https://shuzhai.victoriousauk33.chatgpt.site/#download)

## 第一次整理

1. 打开「目录与关键词」。从五个模板中选一个，按课题调整三级主题、关键词和匹配优先级。可用 JSON 分享规则。
2. 选择微信已下载的文件目录或普通文件夹。默认扫描 PDF、EPUB，可在主界面增选至 21 种格式。
3. 查看「文献候选」「需要确认」「疑似非学术」的依据，纠正误判，勾选需要的文件。改名副本可以查重，译本和不同扫描件需自行辨别。
4. 打开「设置保存位置」。可按主题建目录、指定现有文件夹或全部放在一起。点击「保存所选文献」，核对去向后确认复制。也可导出 ZIP 或 CSV。

![Mac 独立版的保存位置设置，使用演示文件](docs/screenshots/desktop-1.5.2.png)

## 使用 Zotero 的读者

需要把附件加入个人文库并沿用 Zotero 同步设置时，见 [Zotero 插件 1.4.0 Beta 3](ZOTERO.md) 和[插件操作指南](docs/guide.md)。本仓库的 src、构建脚本、测试与 demo.html 对应插件。独立版在这里提供成品和文档，不直接写入 Zotero。

[开发路线](ROADMAP.md) · [反馈指南](CONTRIBUTING.md) · Mondwacht
