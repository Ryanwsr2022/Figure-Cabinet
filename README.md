# Figure Cabinet（数字手办柜）

A to-scale display cabinet for your figure collection, in the browser: automatic cutouts, a value estimate and a real-shelf planner. No server, no account.

浏览器里的等比例手办展柜：自动抠图、估算总价值、实体展柜尺寸建议。无需服务器，无需账号。

[中文说明](#中文说明)

Every figure is cut out of its photo automatically and stands on a shelf at its true relative height. There is nothing to install, no account and no server: the collection stays on your own device, and the page loads nothing from anywhere else.

## What it does

- **A cabinet drawn to scale.** Figures stand on lit glass shelves at their real relative height, worked out from the millimetres you record, so a 40 cm plush really is twice the size of a 20 cm prize figure. Shelves group by work or by brand. There is also a plain list, a search box and filters by height.
- **Automatic cutouts.** Choose, drop or paste a shop photo or one of your own. The figure is cut out of its background in the browser and stood on the shelf. Three brushes fix what the automatic step gets wrong.
- **Details for each figure.** Name, character, work, brand, scale, size, release date and list price, plus private notes on how and when you got it and what you paid. A list shows which figures still lack a picture, a height, a work, a character or a brand; press one to fill it in.
- **Value estimate.** The total in yuan, from the price paid or the list price, with other currencies converted. It lists the figures that have no price yet and the ones priced in another currency; press one to fill it in. The exchange rates, and what to count for a figure with no price, are set in the page.
- **Real-shelf planner.** One click recommends the shelf unit that would hold the whole collection: width, depth, height, number of shelves and the clear height of each. It comes with a to-scale drawing of every figure on its shelf, which can be saved as a picture.
- **Backup.** The whole collection (figures, pictures, private details and settings) saves as one file, and that file can be brought back in, in the same browser or another one.
- **Sample figures.** An empty cabinet can show six made-up figures, so you can look around before adding a photo.
- **Chinese and English.**

## Try it

The page is a folder of plain files. It needs a web server to hand them out, and any one will do.

1. Download this repository (Code, then Download ZIP) and unpack it, or clone it.
2. In that folder, start a web server. With Python, which most computers have:

   ```bash
   python3 -m http.server 8000
   ```

3. Open <http://localhost:8000/> in a current Chrome, Edge, Firefox or Safari.

The cabinet starts empty. Press **Show sample figures** to look around, or **Add figure** to start your own.

Opening `index.html` by double-clicking it is not enough: a page opened straight from a file may not read the cutout model, so cutouts would fall back to colour alone, which only works on a plain backdrop.

## Where your collection is kept

In your browser's own storage (IndexedDB), on your device. Nothing is uploaded. That also means:

- The collection belongs to one browser on one device, at one address. Another browser, or the same folder served at another address or port, starts empty.
- A private window keeps nothing after it closes, and clearing the site's data deletes the collection.
- So **save a backup now and then**: Settings and backup, at the foot of the page, then Save a backup. To move the collection, bring that file in on the other side with Bring in a backup.

The backup is a single JSON file, laid out like the storage itself (records under `figures`, `private` and `settings`, pictures under `pictures` as base64). It holds your private details too, so keep it somewhere safe.

Photos of figures belong to their makers, so this repository contains none. The sample figures are drawings made by `scripts/make_samples.py`.

## Running it as a Claude artifact

The same page also runs as an artifact on claude.ai, where it keeps the collection in that artifact's own database and picture store instead of the browser's, and can be shared read-only. `tools/storage.js` picks the place, and no other tool can tell the difference. A backup saved in one place can be brought in at the other.

claude.ai wraps a published page in a small document of its own, so the form it publishes is made from `index.html`:

```bash
python3 scripts/make_claude_page.py
```

This writes `dev/claude/index.html`, to be published with `main.js`, `tools/`, `vendor/` and `samples/` beside it. It also writes `preview.html`, which runs that form on your computer against a stand-in for Claude's storage. For that one, use the project's own server, which also keeps the pictures the stand-in stores:

```bash
python3 scripts/dev_server.py 8765
```

## How it is built

Plain HTML, CSS and JavaScript, with no framework and no build step.

- `tools/` holds small tools that each do one job, such as reading the records, cutting out a figure, estimating the value, planning the shelves, drawing the plan or packing a backup. Each one adds itself to a tool list.
- `main.js` is the only controller. It keeps the page's state and does all real work by calling tools from that list.
- `tools/storage.js` is the one place that knows where things are kept, and `tools/shared-contract.js` the one place that knows what a record looks like.
- `tests.html` runs 159 checks on the tools in the browser. Serve the folder and open it; the first line says how many passed.
- `vendor/` holds the three things the page did not write itself: the cutout model, the runtime that runs it, and the Latin letters of its fonts.

The cutout uses two methods together. On a plain shop backdrop, the backdrop's colour gives a sharp outline, and the U²-Net-P model, run in the browser by ONNX Runtime Web, fills in what colour alone cannot tell apart, such as white cloth on a white backdrop. On a busy background the model works alone. The model and its runtime are about 17 MB together and load the first time a photo is added.

## Licence

Figure Cabinet is under the [MIT License](LICENSE). The bundled model, runtime and fonts keep their own licences, listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

---

## 中文说明

**数字手办柜**是一个在浏览器里运行的手办展柜。每件手办都会从照片里自动抠出来，按真实的高度比例站在层板上。不用安装，不用注册，也不需要服务器：收藏只保存在你自己的设备上，页面也不会从别处加载任何东西。

### 功能

- **等比例展柜。** 按你记录的毫米数，让手办以真实的相对高度站在带灯光的玻璃层板上：40 cm 的毛绒玩偶就是 20 cm 景品的两倍大。可以按作品或品牌分层，也有列表视图、搜索和按高度筛选。
- **自动抠图。** 选择、拖入或粘贴一张商品图或自己拍的照片，浏览器会把手办从背景里抠出来摆上展柜。抠得不好的地方，可以用三种画笔修整。
- **每件手办的资料。** 名称、角色、作品、品牌、比例、尺寸、发售时间和定价，以及只属于你的记录：怎么入手、什么时候、花了多少钱、备注。页面会列出还缺图片、全高、作品、角色或品牌的手办，点一下就能补上。
- **估算总价值。** 按实付价格或定价算出人民币总额，外币自动折算。还会列出没填价格的和按外币计价的手办，点一下就能补上。汇率，以及没有价格的手办按多少计，都可以在页面里设置。
- **实体展柜建议。** 一键算出放下全部收藏需要多大的柜子：宽、深、高、层数和每层净高，并画出每件手办站在哪一层的等比例示意图，可以保存成图片。
- **备份。** 全部收藏（手办、图片、私人记录和设置）可以保存成一个文件，也可以把这个文件再导入，在同一个浏览器或另一个浏览器都行。
- **示例手办。** 空展柜可以先摆上六件虚构的示例手办，不用添加照片就能先看看效果。
- **中文和英文界面。**

### 试用

页面就是一个装着普通文件的文件夹，需要一个网页服务器把它们提供出来，任何服务器都可以。

1. 下载本仓库（Code → Download ZIP）并解压，或者直接克隆。
2. 在这个文件夹里启动一个网页服务器。大多数电脑都自带 Python：

   ```bash
   python3 -m http.server 8000
   ```

3. 用较新的 Chrome、Edge、Firefox 或 Safari 打开 <http://localhost:8000/>。

展柜一开始是空的。点“先看看示例手办”随便逛逛，或者点“添加手办”开始摆自己的收藏。

直接双击打开 `index.html` 是不够的：从文件直接打开的页面可能读不到抠图模型，抠图就只能单靠颜色，而那只对纯色背景有效。

### 收藏保存在哪里

保存在浏览器自带的存储（IndexedDB）里，只在你的设备上，不会上传。这也意味着：

- 收藏属于某一台设备上的某一个浏览器、某一个地址。换一个浏览器，或者把同一个文件夹放在另一个地址或端口上，看到的都是空展柜。
- 无痕窗口关闭后什么都不会留下；清除网站数据也会把收藏删掉。
- 所以**请不时保存一份备份**：页面底部的“设置与备份”→“保存备份”。要搬家，就在另一边用“导入备份”把这个文件导进去。

备份是一个 JSON 文件，结构和存储本身一样（记录放在 `figures`、`private`、`settings` 下，图片以 base64 放在 `pictures` 下）。里面也有你的私人记录，请妥善保存。

手办图片的版权属于厂商，所以本仓库不包含任何手办图片。示例手办是 `scripts/make_samples.py` 画出来的。

### 作为 Claude artifact 运行

同一个页面也可以作为 claude.ai 上的 artifact 运行。那时收藏保存在该 artifact 自己的数据库和图片存储里，而不是浏览器里，并且可以只读分享。由 `tools/storage.js` 决定用哪一边，其他工具完全不用关心。在一边保存的备份，可以在另一边导入。

claude.ai 会把发布的页面包在它自己的一个小文档里，所以发布用的版本要从 `index.html` 生成：

```bash
python3 scripts/make_claude_page.py
```

它会生成 `dev/claude/index.html`，发布时要带上旁边的 `main.js`、`tools/`、`vendor/` 和 `samples/`。同时还会生成 `preview.html`，可以在自己的电脑上用一个模拟的 Claude 存储来运行这个版本。运行它请用项目自带的服务器，它会替模拟存储保管图片：

```bash
python3 scripts/dev_server.py 8765
```

### 实现方式

纯 HTML、CSS 和 JavaScript，没有框架，也没有构建步骤。

- `tools/` 里是一个个只做一件事的小工具，例如读取记录、抠图、估算价值、规划层板、绘制示意图、打包备份。每个工具都会把自己登记到工具列表里。
- `main.js` 是唯一的主控，负责保存页面状态，所有实际工作都通过调用列表里的工具完成。
- `tools/storage.js` 是唯一知道数据存在哪里的地方，`tools/shared-contract.js` 是唯一知道一条记录长什么样的地方。
- `tests.html` 在浏览器里对这些工具做 159 项检查。把文件夹用服务器提供出来再打开它，第一行会写通过了多少项。
- `vendor/` 里是页面没有自己写的三样东西：抠图模型、运行模型的运行时，以及字体的拉丁字母部分。

抠图同时用两种方法。在纯色的商品图背景上，背景的颜色能给出清晰的轮廓，再由 U²-Net-P 模型（通过 ONNX Runtime Web 在浏览器里运行）补上单靠颜色分不清的部分，比如白色背景上的白色衣服。背景杂乱时则只用模型。模型和运行时加起来约 17 MB，第一次添加照片时才会加载。

### 许可

数字手办柜采用 [MIT 许可](LICENSE)。随附的模型、运行时和字体沿用各自的许可，见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
