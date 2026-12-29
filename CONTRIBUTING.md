# 参与测试和开发

当前为私有测试阶段，暂无开源许可。请先使用模拟数据复现问题。提交反馈时注明 macOS、Zotero 和插件版本、初始模板、操作步骤、预期结果和实际结果。请不要附上私人文件、微信目录、密钥或未脱敏的日志。

## 目录

- `src/manifest.json` 定义插件 ID、版本、开发者和兼容范围。`src/plugin.js` 管理 Zotero 生命周期、扫描与入库。
- `src/inspect.js` 和 `src/screen.js` 提取线索和执行规则。`src/topics.js` 负责层级与偏好。`src/exchange.js` 负责模板文件的校验和比较。
- `src/panel.xhtml`、`src/view.js` 等负责界面。`src/icons/` 是安装用 PNG 图标，矢量源文件在 [docs/shuzhai.svg](docs/shuzhai.svg)。
- `samples/` 只放虚构示例。`tools/` 包含构建脚本及体验页适配代码。`tests/` 包含合成数据与测试。

## 本地检查

从仓库根目录执行，构建只需 Python 3.9+。测试使用 Node.js 22 或更新的版本。打包脚本按固定顺序写入，保持可复现性。

```sh
python3 -B tools/build.py
python3 -B tools/demo.py
node tests/legacy.cjs
node tests/tree.cjs
node tests/screen.cjs
node tests/exchange.cjs
(cd dist && shasum -a 256 -c SHA256SUMS.txt)
```

浏览器测试需要本机 Google Chrome 和 Playwright。安装的测试依赖不会进入 XPI。以下测试在 Node.js 24 和 Playwright 1.62.1 环境运行过。若使用其他 Chromium 兼容浏览器，可通过 CHROME 环境变量指定可执行文件。

```sh
npm install --no-save --package-lock=false playwright@1.62.1
node tests/browser.cjs
node tests/format-browser.cjs
node tests/screen-browser.cjs
node tests/transfer-browser.cjs
```

需要重新生成说明图片时，在上述浏览器命令前设置 `export SHOT=docs/screenshots/templates.png`。只使用虚构样本。浏览器测试模拟剪贴板并检查文件交接。

### macOS 上的 Zotero 集成测试

先构建 XPI。测试使用安装于 /Applications 的 Zotero 10.0.x，在两个独立的临时配置和数据目录中依次运行。脚本只给临时 XPI 追加测试代码。运行前请阅读 [tests/zotero.py](tests/zotero.py)，不要将测试脚本用于个人配置。

```sh
python3 -B tests/zotero.py
```

## 提交前

- 扫描、预览与取消不应写入文库。原件不应被移动或删除。
- 规则、纠正历史及敏感词不能随模板隐式导出。新功能应继续支持离线使用或提供明确的联网选择。
- 检查非文献与未知文件不会被全选。对同名不同版、批注文件和译本保留人工判断。
- 变更实际行为时同步更新 README、隐私说明及测试。提交前检查 diff，避免引入真实资料。

## 构建新版本

保留固定插件 ID。修改 manifest 版本、更新说明和文档，重新生成体验页与 XPI。上传对应版本的 XPI 和 SHA256SUMS.txt 到 Release。私有测试期保持 updates.json 的更新列表为空，不在仓库中保存任何令牌。将来配置公开更新前，请验证 HTTPS 下载地址、SHA-256、兼容版本与升级行为。
