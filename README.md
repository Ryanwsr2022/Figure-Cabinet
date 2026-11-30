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

New to this, or no Python on your computer yet? Follow the [step-by-step setup](#step-by-step-setup) below instead. It starts from the very beginning.

1. Download this repository (Code, then Download ZIP) and unpack it, or clone it.
2. In that folder, start a web server. With Python (on Windows the command is `python`, not `python3`):

   ```bash
   python3 -m http.server 8000
   ```

3. Open <http://localhost:8000/> in a current Chrome, Edge, Firefox or Safari.

On Windows with Python installed, double-clicking `start-windows.bat` does steps 2 and 3 for you.

The cabinet starts empty. Press **Show sample figures** to look around, or **Add figure** to start your own.

Opening `index.html` by double-clicking it is not enough: a page opened straight from a file may not read the cutout model, so cutouts would fall back to colour alone, which only works on a plain backdrop.

## Step-by-step setup

Never used a terminal before? Follow these steps in order. The first time takes about ten minutes. After that, starting the page takes a few seconds.

The page itself needs no installing. The one thing to put on your computer is Python, a free program that hands the page's files to your browser. Nothing goes onto the internet: the page runs on your own computer only.

### Step 1. Download Figure Cabinet

1. At the top of this page, press the green **Code** button, then **Download ZIP**.
2. Open your Downloads folder and find `Figure-Cabinet-main.zip`.
3. Unpack it. On Windows, right-click the file, choose **Extract All**, then press **Extract**. On a Mac, double-click the file.
4. Open the new `Figure-Cabinet-main` folder. If all you see inside is another folder with the same name, open that one too. You are in the right place when you can see a file called `index.html` (Windows may show it as just `index`).

The folder with `index.html` in it is what the next steps call **the cabinet folder**. You can move it somewhere easier to find, such as Documents, before going on.

### Step 2. Install Python

You only do this once.

**On Windows 10 or 11**

1. Open the Start menu, type `Store` and open **Microsoft Store**.
2. In the Store, search for `Python Install Manager`. Choose the one from the Python Software Foundation and press **Get** or **Install**.
3. When it has finished, close the Store.

If your computer has no Microsoft Store, download the same installer from <https://www.python.org/downloads/> instead, double-click the downloaded file and press **Install**.

**On a Mac**

1. Go to <https://www.python.org/downloads/> and press the download button near the top of the page. The file you get has a name ending in `.pkg`.
2. Double-click that file. Keep pressing **Continue**, press **Agree** when it asks about the licence, then press **Install** and type your Mac password when asked.
3. When it says the installation was successful, press **Close**. If a folder window has opened as well, close it too.

### Step 3. Start the page

**On Windows**

The quick way is to open the cabinet folder and double-click `start-windows.bat` (Windows may show it as just `start-windows`). It starts the page and opens it in your default browser, so you can skip the rest of this step and Step 4. Windows may warn you first, because the file came from the internet: press **Run**, or **More info** and then **Run anyway**. If the black window says that Python is not ready, do Step 2 and try again.

To start the page by hand instead:

1. Open the cabinet folder, so that you can see `index.html`.
2. Click the address bar at the top of the folder window, the bar that shows where the folder is. The text in it becomes highlighted. Type `cmd` and press Enter. A black window opens. This is the terminal, where commands are typed.
3. Copy the line below, click inside the black window, press Ctrl + V to paste it, then press Enter.

   ```
   python -m http.server 8000
   ```

4. The first time only, Python downloads the rest of itself. This needs the internet and takes a minute or two. If it asks a question, press Enter to accept what it suggests. If Windows asks whether to let Python through the firewall, press **Cancel**: the page works on your own computer either way.
5. Wait for a line that begins `Serving HTTP on`. The page is now running. If the window is waiting for you to type and no such line has appeared, paste the line again and press Enter.

**On a Mac**

1. Press Command + Space, type `Terminal` and press Return. A window opens. This is the terminal, where commands are typed.
2. Type `cd` and then a space. Do not press Return yet.
3. Drag the cabinet folder from Finder onto the Terminal window and let go. The folder's location appears after `cd`. Now press Return.
4. Copy the line below, press Command + V to paste it into Terminal, then press Return.

   ```
   python3 -m http.server 8000
   ```

5. Wait for a line that begins `Serving HTTP on`. The page is now running. If the Mac asks whether Terminal may access files in a folder, press **Allow**.

On both, **leave the terminal window open**. The page only works while that window is open. It will look as if it is doing nothing, and that is normal.

### Step 4. Open the cabinet

1. Open Chrome, Edge, Firefox or Safari.
2. Click the address bar at the top, type `localhost:8000` and press Enter.
3. The cabinet appears, empty. Press **Show sample figures** to look around, or **Add figure** to start your own.

Save the page as a bookmark, so you need not type the address again.

### Closing it and coming back

- **To stop**, close the terminal window. Your collection is not lost: the browser keeps it, not that window.
- **Next time**, Python and the folder are already in place, so only Step 3 and Step 4 are needed.
- **Always come back in the same browser, at the same address**, `localhost:8000`. The browser keeps the collection under that address, so another browser or another address shows an empty cabinet. [Where your collection is kept](#where-your-collection-is-kept) says more, and tells you how to save a backup.

### If something goes wrong

- **Windows says `Python was not found`, or the Microsoft Store opens by itself.** Python is not installed yet. Do Step 2, close the black window, and do Step 3 again. If Python is installed and it still happens, open the Start menu, type `Manage app execution aliases`, open it, and switch on the entries named **Python (default)**.
- **Windows says `'python' is not recognized`.** Close the black window and do Step 3 again, so that a new window can find the Python you just installed. If it still says so, use `py -m http.server 8000` instead.
- **The Mac says `command not found: python`.** On a Mac the command is `python3`, with a 3.
- **The Mac offers to install "command line developer tools".** Python is not installed yet. Press **Cancel**, do Step 2, then do Step 3 again.
- **The browser shows a plain list of files under the heading `Directory listing for /`.** The terminal was started in the wrong folder. Close it, and do Step 3 again from the folder that has `index.html` in it.
- **The browser says the site cannot be reached, or that it refused to connect.** The page is not running. Check that the terminal window is still open and shows `Serving HTTP on`, and that the address is exactly `localhost:8000`.
- **The terminal shows a long error that mentions `Address already in use` or `Only one usage of each socket address`.** The page is already running in another terminal window, so go straight to Step 4. If it is not, restart the computer and do Step 3 again.
- **Photos are cut out badly, and the browser's address begins with `file:///`.** The page was opened by double-clicking `index.html`. Close that tab and open `localhost:8000` instead.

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

第一次接触这些，或者电脑上还没有 Python？请直接看下面的[新手安装步骤](#新手安装步骤)，那里从头讲起。

1. 下载本仓库（Code → Download ZIP）并解压，或者直接克隆。
2. 在这个文件夹里启动一个网页服务器。用 Python 的话（在 Windows 上命令是 `python`，不是 `python3`）：

   ```bash
   python3 -m http.server 8000
   ```

3. 用较新的 Chrome、Edge、Firefox 或 Safari 打开 <http://localhost:8000/>。

在装好 Python 的 Windows 上，双击 `start-windows.bat` 就能替你完成第 2、3 步。

展柜一开始是空的。点“先看看示例手办”随便逛逛，或者点“添加手办”开始摆自己的收藏。

直接双击打开 `index.html` 是不够的：从文件直接打开的页面可能读不到抠图模型，抠图就只能单靠颜色，而那只对纯色背景有效。

### 新手安装步骤

没用过终端也没关系，照着下面的步骤一步一步做就行。第一次大约需要十分钟，以后每次启动只要几秒钟。

页面本身不用安装。唯一要装到电脑上的是 Python，一个免费的程序，由它把页面的文件交给浏览器。这些文件不会被放到网上，页面只在你自己的电脑上运行。

#### 第 1 步：下载数字手办柜

1. 在本页面顶部点绿色的 **Code** 按钮，再点 **Download ZIP**。
2. 打开“下载”文件夹，找到 `Figure-Cabinet-main.zip`。
3. 解压。Windows：右键点这个文件，选“全部解压缩”，再点“提取”。Mac：双击这个文件。
4. 打开解压出来的 `Figure-Cabinet-main` 文件夹。如果里面只有一个同名的文件夹，就再点进去。能看到名叫 `index.html` 的文件（Windows 上可能只显示成 `index`），就是找对地方了。

有 `index.html` 的这个文件夹，下面统一叫它**手办柜文件夹**。继续之前，可以先把它挪到一个好找的地方，比如“文档”。

#### 第 2 步：安装 Python

只需要做一次。

**Windows 10 或 11**

1. 打开开始菜单，输入 `Store`，打开 **Microsoft Store**（微软应用商店）。
2. 在商店里搜索 `Python Install Manager`，选择由 Python Software Foundation 发布的那一个，点“获取”或“安装”。
3. 装好以后关掉商店。

如果电脑上没有 Microsoft Store，可以到 <https://www.python.org/downloads/> 下载同一个安装程序，双击下载好的文件，再点“安装”。

**Mac**

1. 打开 <https://www.python.org/downloads/>，点页面上方的下载按钮。下载到的文件名以 `.pkg` 结尾。
2. 双击这个文件。一路点“继续”，问到许可协议时点“同意”，然后点“安装”，按提示输入 Mac 的开机密码。
3. 看到安装成功的提示后点“关闭”。如果同时弹出了一个文件夹窗口，把它也关掉。

#### 第 3 步：启动页面

**Windows**

最省事的办法：打开手办柜文件夹，双击 `start-windows.bat`（Windows 上可能只显示成 `start-windows`）。它会启动页面，并用默认浏览器打开，这一步剩下的内容和第 4 步都可以跳过。因为这个文件是从网上下载的，Windows 可能会先弹出警告：点“运行”，或者点“更多信息”再点“仍要运行”。如果黑色窗口提示 Python 还没准备好，先做第 2 步，再试一次。

也可以自己动手启动：

1. 打开手办柜文件夹，要能看到 `index.html`。
2. 点一下文件夹窗口顶部的地址栏，也就是显示文件夹位置的那一栏，里面的文字会被选中。输入 `cmd`，按回车。这时会弹出一个黑色窗口，它就是“终端”，用来输入命令。
3. 复制下面这一行，在黑色窗口里点一下，按 Ctrl + V 粘贴，再按回车。

   ```
   python -m http.server 8000
   ```

4. 只有第一次，Python 会先把自己剩下的部分下载完，需要联网，要等一两分钟。如果它问问题，直接按回车接受它的建议。如果 Windows 问是否允许 Python 通过防火墙，点“取消”就行：页面在你自己的电脑上照样能用。
5. 等窗口里出现以 `Serving HTTP on` 开头的一行，页面就启动好了。如果窗口已经在等你输入，却一直没有出现这一行，就把上面那行再粘贴一次，按回车。

**Mac**

1. 按 Command + 空格，输入 `Terminal`，按回车。打开的窗口就是“终端”，用来输入命令。
2. 输入 `cd`，再输入一个空格。先不要按回车。
3. 把手办柜文件夹从“访达”拖到终端窗口里再松手，`cd` 后面会出现这个文件夹的位置。这时再按回车。
4. 复制下面这一行，在终端里按 Command + V 粘贴，再按回车。

   ```
   python3 -m http.server 8000
   ```

5. 等窗口里出现以 `Serving HTTP on` 开头的一行，页面就启动好了。如果 Mac 询问是否允许“终端”访问某个文件夹里的文件，点“允许”。

不管是哪种电脑，**终端窗口都要一直开着**。只有它开着，页面才能用。它看起来像是什么都没在做，这是正常的。

#### 第 4 步：打开展柜

1. 打开 Chrome、Edge、Firefox 或 Safari。
2. 点一下顶部的地址栏，输入 `localhost:8000`，按回车。
3. 展柜出现了，一开始是空的。点“先看看示例手办”随便逛逛，或者点“添加手办”开始摆自己的收藏。

把这个页面加入书签，以后就不用再输入地址了。

#### 关闭和下次再打开

- **关闭：** 把终端窗口关掉就行。收藏不会丢：它保存在浏览器里，不在那个窗口里。
- **下次再用：** Python 和文件夹都已经在了，只需要再做第 3 步和第 4 步。
- **每次都用同一个浏览器、同一个地址** `localhost:8000`。收藏是由这个浏览器按这个地址保存的，换一个浏览器或换一个地址，看到的都是空展柜。详见[收藏保存在哪里](#收藏保存在哪里)，那里也讲了怎么保存备份。

#### 遇到问题怎么办

- **Windows 提示 `Python was not found`（找不到 Python），或者自动弹出了 Microsoft Store。** 还没有装 Python。先做第 2 步，关掉黑色窗口，再重做第 3 步。如果已经装了还是这样，打开开始菜单，输入“管理应用执行别名”并打开，把名为 **Python (default)** 的几项都打开。
- **Windows 提示 `'python' 不是内部或外部命令`（`'python' is not recognized`）。** 关掉黑色窗口，重做第 3 步，让新窗口找到刚装好的 Python。如果还是这样，改用 `py -m http.server 8000`。
- **Mac 提示 `command not found: python`。** Mac 上的命令是 `python3`，后面带一个 3。
- **Mac 弹出窗口，问是否安装“命令行开发者工具”。** 还没有装 Python。点“取消”，先做第 2 步，再重做第 3 步。
- **浏览器里只有一个文件列表，标题是 `Directory listing for /`。** 终端是在错误的文件夹里启动的。把它关掉，在有 `index.html` 的那个文件夹里重做第 3 步。
- **浏览器提示无法访问此网站，或者拒绝连接。** 页面没有在运行。看看终端窗口是不是还开着、里面有没有 `Serving HTTP on`，再看看地址是不是 `localhost:8000`，一个字符都不能差。
- **终端里出现一长串错误，其中有 `Address already in use` 或 `Only one usage of each socket address`。** 页面已经在另一个终端窗口里运行了，直接做第 4 步。如果并没有，就重启电脑，再重做第 3 步。
- **照片抠得很差，而且浏览器地址以 `file:///` 开头。** 页面是双击 `index.html` 打开的。关掉这个标签页，改为打开 `localhost:8000`。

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
