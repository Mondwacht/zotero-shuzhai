<p align="center"><img src="src/icons/shuzhai-96.png" alt="Shuzhai" width="84"></p>
<h1 align="center">Shuzhai for Zotero · 书斋</h1>
<p align="center">Review a folder of research files before adding them to your library.</p>
<p align="center"><b>Mondwacht</b> · 1.4.0 Beta 3 · macOS · Zotero 10.0.x · <a href="README.md">中文</a></p>

Shuzhai helps researchers sort books, papers and working documents mixed with everyday files. Scan a local folder or downloaded WeChat files on macOS. Review the evidence for each suggestion, skip byte-identical attachments, and decide which files belong in your personal library. The interface and bundled templates are in Chinese.

![Inbox with fictional documents and screening reasons](docs/screenshots/inbox.png)

## Try it

1. Download [demo.html](demo.html) using **Download raw file**. Open it locally to explore 15 fictional examples. The demo can exchange real rule templates but has no access to your Zotero library.
2. Get the XPI from [Releases](https://github.com/Mondwacht/zotero-shuzhai/releases) when available, or build it locally.
3. Drag the XPI into Zotero's **Tools → Plugins** window. Confirm installation. Open **Tools → 书斋 · 文献收件箱…**.
4. Choose a template, save it and select a small test folder with **选择文件夹**. Review suggestions before choosing **批量入库**. Imported items appear under **书斋 · Shuzhai**. Original files stay in place.

## How it works

- Choose from 21 extensions. PDF and EPUB are selected initially. Only some formats support text or metadata sampling.
- The three screening groups are likely literature, needs review and likely non-academic. Select-all includes only eligible literature candidates in the current view.
- Exact duplicates are checked against the batch and locally readable attachments. Different scans, translations and annotated copies may be distinct.
- Organize files with three levels of topics. Set priorities or assign several topics to one attachment. Share selected branches via JSON and review conflicts before merging. [Example](samples/art-reading-group.json)
- The plugin uses local rules. There is no OCR or external AI service. Online metadata recognition is optional. Zotero sync is controlled separately. WeChat scanning can cover multiple local accounts, so use a specific folder if you need a narrower scope. See [Privacy](PRIVACY.md#english).

## Build

From the repository root, using Python 3.9+ and its standard library:

```sh
python3 -B tools/build.py
python3 -B tools/demo.py
```

Look in `dist/` for the installer and its SHA-256 checksum. See [development notes](CONTRIBUTING.md), [release history](CHANGELOG.md) and [roadmap](ROADMAP.md). Use synthetic examples when [reporting issues](https://github.com/Mondwacht/zotero-shuzhai/issues).

An independent third-party project by [Mondwacht](https://github.com/Mondwacht). No affiliation with Zotero or WeChat. Private testing edition. No open-source license has been granted.
