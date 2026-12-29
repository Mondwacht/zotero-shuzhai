# 书斋独立版 1.5.2

[Mac 安装包](Shuzhai-1.5.2-macOS.dmg) · [Windows 单文件](Shuzhai-1.5.2-Windows-x64.exe) · [SHA-256](SHA256SUMS.txt) · [官网](https://shuzhai.victoriousauk33.chatgpt.site/#download)

### Mac

macOS 13 及以上，支持 Apple 芯片与 Intel。在 DMG 中把「书斋」拖入「应用程序」，弹出磁盘映像后从「应用程序」打开。仅在 Apple 芯片上完成启动测试。未使用 Developer ID 签名，未公证。系统可能阻止打开，参阅 [Apple 说明](https://support.apple.com/zh-cn/102445)。

### Windows

面向 Windows 10 / 11 x64。下载到本地后双击 EXE。需要 Microsoft Edge WebView2，缺少时可从[微软官网](https://developer.microsoft.com/microsoft-edge/webview2/)获取 Evergreen Runtime。未签名，已交叉编译并检查文件结构，尚未在 Windows 真机上启动验证。

### 核对文件

在下载目录里按系统执行对应命令，与上方清单比对。校验值不一致时请勿运行。校验一致仅说明下载内容与发布文件相符。

macOS 终端

    shasum -a 256 Shuzhai-1.5.2-macOS.dmg

Windows PowerShell

    Get-FileHash .\Shuzhai-1.5.2-Windows-x64.exe -Algorithm SHA256

### 用三个文件试一次

准备一篇论文、它的改名副本和一份模拟票据。选择这个文件夹，查看重复提示和筛选依据。为论文主题指定一个空文件夹，点击「保存所选文献」核对路径，再确认复制。检查目标副本和原件。相同内容会跳过，同名但内容不同会另加序号。原件始终保留，复制会占用额外空间。

遇到问题时请记录系统、架构、版本、操作步骤与提示文字。请用模拟文件复现，并隐去姓名、微信账号、路径和未发表材料。
