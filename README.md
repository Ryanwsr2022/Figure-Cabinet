# Figure Cabinet（数字手办柜）

A to-scale display cabinet for your figure collection, in the browser: automatic cutouts, a value estimate and a real-shelf planner. No server, no account.

浏览器里的等比例手办展柜：自动抠图、估算总价值、实体展柜尺寸建议。无需服务器，无需账号。

[中文说明](#中文说明)

Every figure is cut out of its photo automatically and stands on a shelf at its true relative height. There is nothing to install, no account and no server: the collection stays on your own device.

## What it does

- **A cabinet drawn to scale.** Figures stand on lit glass shelves at their real relative height, worked out from the millimetres you record, so a 40 cm plush really is twice the size of a 20 cm prize figure. Shelves group by work or by brand. There is also a plain list, a search box and filters by height.
- **Automatic cutouts.** Choose, drop or paste a shop photo or one of your own. The figure is cut out of its background in the browser and stood on the shelf. Three brushes fix what the automatic step gets wrong.
- **Details for each figure.** Name, character, work, brand, scale, size, release date and list price, plus private notes on how and when you got it and what you paid.
- **Value estimate.** The total in yuan, from the price paid or the list price, with other currencies converted. It lists the figures that have no price yet and the ones priced in another currency; press one to fill it in.
- **Real-shelf planner.** One click recommends the shelf unit that would hold the whole collection: width, depth, height, number of shelves and the clear height of each. It comes with a to-scale drawing of every figure on its shelf, which can be saved as a picture.
- **Chinese and English.**

## Where your collection is kept

In your browser's own storage, on your device. Nothing is uploaded. Photos of figures belong to their makers, so this repository contains none.

The same page can also run as a Claude artifact, where it uses that page's own storage instead.

## How it is built

Plain HTML, CSS and JavaScript, with no framework and no build step.

- `tools/` holds small tools that each do one job, such as reading the records, cutting out a figure, estimating the value, planning the shelves or drawing the plan. Each one adds itself to a tool list.
- `main.js` is the only controller. It keeps the page's state and does all real work by calling tools from that list.
- `tools/storage.js` is the one place that knows where things are kept.
- `tests.html` runs 138 checks on the tools in the browser.

The cutout uses the U²-Net-P model (Apache-2.0), in the ONNX conversion from the rembg project, run by ONNX Runtime Web (MIT).

## Status

Everything above works. Still to come: a backup file (export and import), settings for exchange rates in the page, and bundling the last outside files so the page also runs from a downloaded copy.

---

## 中文说明

**数字手办柜**是一个在浏览器里运行的手办展柜。每件手办都会从照片里自动抠出来，按真实的高度比例站在层板上。不用安装，不用注册，也不需要服务器，收藏只保存在你自己的设备上。

### 功能

- **等比例展柜。** 按你记录的毫米数，让手办以真实的相对高度站在带灯光的玻璃层板上：40 cm 的毛绒玩偶就是 20 cm 景品的两倍大。可以按作品或品牌分层，也有列表视图、搜索和按高度筛选。
- **自动抠图。** 选择、拖入或粘贴一张商品图或自己拍的照片，浏览器会把手办从背景里抠出来摆上展柜。抠得不好的地方，可以用三种画笔修整。
- **每件手办的资料。** 名称、角色、作品、品牌、比例、尺寸、发售时间和定价，以及只属于你的记录：怎么入手、什么时候、花了多少钱、备注。
- **估算总价值。** 按实付价格或定价算出人民币总额，外币自动折算。还会列出没填价格的和按外币计价的手办，点一下就能补上。
- **实体展柜建议。** 一键算出放下全部收藏需要多大的柜子：宽、深、高、层数和每层净高，并画出每件手办站在哪一层的等比例示意图，可以保存成图片。
- **中文和英文界面。**

### 收藏保存在哪里

保存在浏览器自带的存储里，只在你的设备上，不会上传。手办图片的版权属于厂商，所以本仓库不包含任何手办图片。

同一个页面也可以作为 Claude artifact 运行，那时使用的是该页面自己的存储。

### 实现方式

纯 HTML、CSS 和 JavaScript，没有框架，也没有构建步骤。

- `tools/` 里是一个个只做一件事的小工具，例如读取记录、抠图、估算价值、规划层板、绘制示意图。每个工具都会把自己登记到工具列表里。
- `main.js` 是唯一的主控，负责保存页面状态，所有实际工作都通过调用列表里的工具完成。
- `tools/storage.js` 是唯一知道数据存在哪里的地方。
- `tests.html` 在浏览器里对这些工具做 138 项检查。

抠图使用 U²-Net-P 模型（Apache-2.0，采用 rembg 项目转换的 ONNX 版本），由 ONNX Runtime Web（MIT）运行。

### 进度

以上功能均已可用。接下来要做：备份文件（导出与导入）、在页面里设置汇率，以及把剩下的外部文件一并打包，让页面下载后也能直接使用。
