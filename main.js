/* Main control. It keeps the page's state, listens to the controls, and does
   every piece of real work by running a tool from the tool list. */
(function () {
  "use strict";

  const tools = window.FigureTools;
  const contract = window.FigureContract;
  const storage = window.FigureStorage; // where the records and pictures are kept
  const PREFS_KEY = "figure-cabinet-prefs";
  const CURRENCIES = ["JPY", "CNY", "USD", "EUR", "GBP", "HKD", "TWD", "KRW"];
  // The value estimate is given in yuan. These rates (yuan for one unit) are
  // only a fallback: the page's own settings carry newer ones and their date.
  const VALUE_CURRENCY = "CNY";
  const FALLBACK_RATES = { JPY: 0.042, USD: 6.68, EUR: 7.3, GBP: 8.72, HKD: 0.852, TWD: 0.2026, KRW: 0.00497 };
  const FALLBACK_RATES_DATE = "2026-11-24";
  const DEFAULT_MM = 180; // drawn height for a figure whose height is not recorded
  const MIN_SCALE_MM = 150; // keeps a shelf of only small figures from looking giant

  const TEXT = {
    en: {
      title: "Digital Figures",
      sub: "My collection, standing at true relative height.",
      langButton: "中文",
      langLabel: "Switch to Chinese",
      search: "Search",
      searchHint: "Name, character, work or brand",
      groupBy: "Shelves by",
      groupWork: "Work",
      groupBrand: "Brand",
      groupNone: "One long shelf",
      sortBy: "Order",
      sortTall: "Tallest first",
      sortShort: "Shortest first",
      sortName: "Name",
      sortNew: "Newest first",
      view: "View",
      viewCabinet: "Cabinet",
      viewList: "List",
      summary(count, tallest, shown) {
        const all = count === 1 ? "1 figure" : count + " figures";
        const head = shown === count ? all : "Showing " + shown + " of " + all;
        return tallest ? head + " · tallest " + tallest : head;
      },
      worth: (amount) => "Estimated value ≈ " + amount,
      worthOwned: (count, amount) => "Owned: " + count + ", ≈ " + amount,
      worthPreordered: (count, amount) => "Pre-ordered: " + count + ", ≈ " + amount,
      worthWishlist: (count, amount) => "Wish list, not counted: " + count + ", ≈ " + amount,
      worthPriced: (count, paid) =>
        paid
          ? count + " counted from a price: " + paid + " at the price paid, the rest at the list price"
          : count + " counted at the list price",
      worthAssumed: (count, each, sum) =>
        count +
        (count === 1 ? " has no price and is" : " have no price and are") +
        " counted at " +
        each +
        " each (" +
        sum +
        ")",
      worthUnpriced: (count) =>
        count + (count === 1 ? " has no price and is" : " have no price and are") + " not counted",
      worthFill: (count) =>
        count === 1 ? ". Press it to fill in its price:" : ". Press one to fill in its price:",
      worthNoRateNote: "Has a price, but no exchange rate",
      worthForeign: (count, codes) =>
        count +
        (count === 1 ? " has a price in " : " have a price in ") +
        codes +
        ", converted to yuan. Press " +
        (count === 1 ? "it" : "one") +
        " to change its price:",
      worthRates: (rates, date) => "Converted at " + rates + (date ? " (rates of " + date + ")" : ""),
      worthNoRate: (codes) => "No exchange rate for " + codes + ", so those prices are not counted",
      worthHint: "Add or correct a price in a figure's details and this follows.",
      worthChange: "Change the exchange rates",
      gaps: (count) => "Details to fill in: " + count + (count === 1 ? " figure" : " figures"),
      gapsLead:
        "These records still lack something the page uses. Press one to fill it in. A figure with no height is drawn at a guessed size.",
      gapsNote: (list) => "Missing: " + list,
      gapsWhat: { picture: "picture", heightMm: "height", work: "work", character: "character", brand: "brand" },
      listJoin: ", ",
      keepTitle: "Settings and backup",
      keepValueHead: "Value estimate",
      keepRate: (per, code) => per + " " + code + " in yuan",
      keepAssumed: "A figure with no price counts as (yuan)",
      keepSaveSettings: "Save settings",
      keepSaved: "Saved.",
      keepNumber: "Enter a number above zero, or leave the box empty.",
      keepFailed: "That didn't work. Try again.",
      keepRatesOwn: (date) => (date ? "These rates were set on " + date + "." : "These are your own rates."),
      keepRatesBuiltIn: (date) =>
        "These rates came with the page (" + date + "). Change any of them and save.",
      keepHint:
        "Prices in a currency whose box is empty are not counted. Leave the last box empty to leave figures without a price out of the total.",
      keepBackupHead: "Backup",
      keepBackupIntro:
        "A backup is one file holding every figure, its pictures and your private details. Use it to keep the collection safe, or to move it to another browser or device.",
      keepBackupBrowser: "This collection is kept only in this browser, so save a backup now and then.",
      keepExport: "Save a backup",
      keepImport: "Bring in a backup…",
      keepImportYes: "Bring it in",
      keepImportNo: "Cancel",
      keepNothing: "There is nothing to back up yet.",
      keepReading: (done, total) => "Reading the pictures… " + done + " of " + total,
      keepPacking: "Putting the file together…",
      keepExported: (figures, pictures, size) =>
        "Saved a backup of " + figures + (figures === 1 ? " figure" : " figures") + " and " +
        pictures + (pictures === 1 ? " picture" : " pictures") + " (" + size + ").",
      keepExportMissing: (count) =>
        count + (count === 1 ? " picture could not be read and is" : " pictures could not be read and are") +
        " not in the file.",
      keepExportFailed: "The backup couldn't be saved from this view.",
      keepNotBackup: "This file is not a Figure Cabinet backup.",
      keepNewer: "This backup was made by a newer version of the page. Update the page, then bring it in again.",
      keepEmptyFile: "This backup holds no figures.",
      keepAsk: (figures, pictures, date, replaced, lost) =>
        "This backup" + (date ? " of " + date : "") + " holds " + figures +
        (figures === 1 ? " figure" : " figures") + " and " + pictures +
        (pictures === 1 ? " picture" : " pictures") + "." +
        (lost ? " " + lost + (lost === 1 ? " picture is" : " pictures are") + " missing from the file." : "") +
        (replaced
          ? " " + replaced + (replaced === 1 ? " figure that is" : " figures that are") +
            " already here will be replaced by the one" + (replaced === 1 ? "" : "s") + " in the file."
          : "") +
        " Bring it in?",
      keepImporting: (done, total) => "Bringing in the figures… " + done + " of " + total,
      keepPausing: "The picture store asked for a pause. Carrying on in a moment…",
      keepImported: (count) => "Brought in " + count + (count === 1 ? " figure." : " figures."),
      keepStopped: (done, total, why) =>
        "Stopped after " + done + " of " + total + ". " + why + " Bring the same file in again to finish.",
      planTitle: "Shelf plan",
      planMaxHeight: "Tallest it may be (cm)",
      planWidth: "Width (cm)",
      planWidthAuto: "Auto",
      planSpacing: "Spacing",
      planSpacingOptions: { snug: "Snug", comfortable: "Comfortable", roomy: "Roomy" },
      planSeries: "Keep each work together",
      planPreorders: "Include pre-orders",
      planPlush: "Include plush toys",
      planMeasuring: (done, total) => "Measuring the figures… " + done + " of " + total,
      planEmpty: "There is nothing to place yet.",
      planOne: (wide, deep, tall, shelves) =>
        "One unit " + wide + " cm wide, " + deep + " cm deep and " + tall + " cm tall, with " +
        shelves + (shelves === 1 ? " shelf" : " shelves"),
      planMany: (units, wide, deep, tall, shelves) =>
        units + " units, each " + wide + " cm wide and " + deep + " cm deep, the tallest " + tall +
        " cm, with " + shelves + " shelves in all",
      planInside: (thick) =>
        "Width and depth are the clear space inside. The height counts the shelf boards, " + thick + " cm each.",
      planClear: (list) => "Clear height of each shelf, from the bottom: " + list + " cm",
      planClearUnit: (unit, tall, list) =>
        "Unit " + unit + " is " + tall + " cm tall. Clear heights from the bottom: " + list + " cm",
      planRow: (count, gap, head) =>
        count + (count === 1 ? " figure" : " figures") + " in one row per shelf, " + gap +
        " cm apart, with " + head + " cm above the tallest on each shelf",
      planSpare: (free) => "About " + free + " cm of shelf front is left free",
      planAuto: (limit) => "This is the narrowest width that fits in one unit under " + limit + " cm.",
      planNoFit: (limit) => "No width up to 3 m holds everything in one unit under " + limit + " cm.",
      planSplit: (limit) => "At this width one unit would be taller than " + limit + " cm, so it is split.",
      planTooTall: (limit) => "A figure here needs more than " + limit + " cm, so a unit is taller than allowed.",
      planTooWide: (names) => "Wider than this shelf: " + names,
      planDepthBy: (name, deep, next) =>
        "The depth is set by " + name + " (" + deep + " cm deep). Without it, " + next + " cm would do.",
      planCaption:
        "Drawn to scale from your cutouts. The numbers beside each unit are the clear heights in cm. The outline at the right is a person 170 cm tall.",
      planSavePicture: "Save picture",
      planSaved: "Saved.",
      planSaveFailed: "The picture couldn't be saved from this view.",
      planCheck: (count) =>
        "Depth is estimated for " + count + (count === 1 ? " figure" : " figures") +
        ", from the base in the picture or from the height. These are the deepest of them. Measure one and press it to enter its real depth:",
      planDeep: (deep) => "about " + deep + " cm deep, estimated",
      planDrawing: {
        width: (wide) => "inside " + wide + " cm",
        height: (tall) => tall + " cm tall",
        depth: (deep) => deep + " cm deep",
        unit: (unit) => "Unit " + unit,
        side: "From the side",
        person: "170 cm",
      },
      planAlt: "Drawing of the shelf plan",
      bandsLabel: "Filter by height",
      band: {
        mini: "Up to 120 mm",
        small: "121–200 mm",
        medium: "201–300 mm",
        large: "Over 300 mm",
        unknown: "No height yet",
      },
      heightUnknown: "height ?",
      noWork: "Work not recorded",
      noBrand: "Brand not recorded",
      example: "Example",
      status: { owned: "Owned", preordered: "Pre-ordered", wishlist: "Wishlist" },
      name: "Name",
      work: "Work",
      character: "Character",
      brand: "Brand",
      line: "Line",
      scale: "Scale",
      height: "Height",
      width: "Width",
      depth: "Depth",
      material: "Material",
      sculptor: "Sculptor",
      release: "Released",
      listPrice: "List price",
      jan: "JAN code",
      statusLabel: "Status",
      myDetails: "My details",
      privateHint: "Viewers of a shared page can't see this part.",
      how: "How I got it",
      bought: "Bought",
      gift: "Gift",
      date: "When",
      from: "From",
      pricePaid: "Price paid",
      notes: "Notes",
      sellingPage: "Open the selling page",
      close: "Close",
      noPhoto: "No photo yet",
      photo: "Photo",
      loadingTitle: "Opening the cabinet…",
      loadingBody: "Your figures will stand here on shelves, grouped by the work they come from.",
      slowTitle: "Your collection can't be reached yet",
      slowBody: "It will appear here as soon as the connection returns.",
      unavailableTitle: "This view can't load the collection",
      unavailableBody: "Open the page in Claude while signed in.",
      unavailableBodyBrowser:
        "This browser isn't letting the page keep anything. Leave private browsing or allow site data for this page, then reload.",
      problemUnavailableBrowser:
        "This browser isn't letting the page keep your collection. Leave private browsing or allow site data, then save again.",
      errorTitle: "The collection stopped loading",
      errorBody: "The collection stopped updating. Reload the page to try again.",
      emptyTitle: "The cabinet is empty",
      emptyOwner:
        "Press Add figure and choose a photo. The figure is cut out of the picture and stood on the shelf. To bring in a collection saved from another browser, use Settings and backup below.",
      sampleShow: "Show sample figures",
      sampleRemove: "Remove the samples",
      emptyOther: "Nothing is on display yet.",
      noMatchTitle: "No figures match",
      noMatchBody: "Try a different search, or clear the filters.",
      clear: "Clear filters",
      staleNote: "This may be out of date. The latest data hasn't arrived yet.",
      exampleNote:
        "The figures marked Example are placeholders that show how the page works. They are removed when you add your first figure.",
      foot: "Heights are drawn to scale from the recorded measurements. A cut-out figure stands at exactly its height. A whole photo keeps its margins, so its size is approximate.",
      addFigure: "Add figure",
      addFirst: "Add your first figure",
      edit: "Edit",
      addTitle: "Add a figure",
      editTitle: "Edit figure",
      photoChoose: "Choose a photo",
      photoReplace: "Choose another photo",
      photoHint:
        "Use a shop photo or one of your own. The figure is cut out of the picture and stands on the shelf as you see it here. You can also drop a picture on the case, or paste one.",
      noStore: "Pictures can't be stored from this view.",
      photoReading: "Opening the photo…",
      photoModel: "Getting the cutout tool ready…",
      photoCutting: "Cutting out the figure…",
      photoDone: "Cut out. This is how it will stand on the shelf.",
      photoOwn: "This picture already has a clear background, so it is used as it is.",
      photoBusy:
        "The background is too busy to tell the figure apart, so the whole photo is used. A photo on a plain backdrop cuts out best.",
      photoNoFigure: "No figure stood out in this photo, so the whole photo is used.",
      photoFailed: "This picture couldn't be opened. Try a JPEG, PNG or WebP file.",
      coverLabel: "On the shelf",
      coverCutout: "Cutout",
      coverPhoto: "Whole photo",
      recut: "Cut out the figure",
      touchUp: "Touch up",
      touchTitle: "Touch up the cutout",
      touchTools: "Brushes",
      touchMatch: "Clear background",
      touchErase: "Erase",
      touchRestore: "Restore",
      touchSize: "Brush size",
      touchReach: "Colour range",
      touchHintMatch:
        "Drag over leftover background. Only what has the colour of the spot where you start is removed, so parts of the figure in other colours are spared. Start a new stroke on each patch of a different colour.",
      touchHintErase: "Drag over anything that should go. Everything under the brush is removed.",
      touchHintRestore:
        "Drag over a part of the figure that went missing to bring it back. The faint picture shows what is there.",
      touchDone: "Touched up. Save the figure to keep it.",
      touchEmpty: "Nothing is left of the cutout, so the whole photo is used.",
      undo: "Undo",
      startOver: "Start over",
      done: "Done",
      fields: {
        name: "Name",
        character: "Character",
        work: "Work",
        brand: "Brand",
        scale: "Scale",
        status: "Status",
        heightMm: "Height (mm)",
        widthMm: "Width (mm)",
        depthMm: "Depth (mm)",
        sourceUrl: "Selling page link",
        nameOriginal: "Original name",
        line: "Line",
        material: "Material",
        sculptor: "Sculptor",
        releaseDate: "Released",
        listAmount: "List price",
        listCurrency: "Currency of the list price",
        jan: "JAN code",
        how: "How I got it",
        date: "When",
        from: "From",
        paidAmount: "Price paid",
        paidCurrency: "Currency of the price paid",
        notes: "Notes",
      },
      placeholders: {
        name: "The product name",
        scale: "1/7",
        heightMm: "240",
        sourceUrl: "https://",
        releaseDate: "2026-03",
      },
      moreDetails: "More details",
      privateFormHint: "Only you can see these, even when the page is shared.",
      howNone: "Not recorded",
      save: "Save figure",
      saving: "Saving…",
      saveUploading: "Storing the pictures…",
      cancel: "Cancel",
      remove: "Delete figure",
      removeAsk: "Delete this figure and its pictures for good?",
      removeYes: "Yes, delete",
      removeNo: "Keep it",
      removing: "Deleting…",
      errors: {
        nameRequired: "Give the figure a name.",
        number: "Enter a number above zero, like 240.",
        link: "A link starts with https://",
      },
      saveFailed: "The figure wasn't saved. Check your connection, then save again.",
      problem: {
        unavailable: "This view can't change your collection. Open the page in Claude while signed in.",
        full: "The page's storage is full. Delete a figure you no longer need, then save again.",
        too_large: "This picture is too large to store. Choose a smaller one.",
        busy: "Too many pictures were stored in a short time. Wait a minute, then save again.",
      },
    },
    zh: {
      title: "数字手办",
      sub: "我的收藏，按真实高度比例陈列。",
      langButton: "EN",
      langLabel: "切换到英文",
      search: "搜索",
      searchHint: "名称、角色、作品或品牌",
      groupBy: "分层方式",
      groupWork: "按作品",
      groupBrand: "按品牌",
      groupNone: "不分组",
      sortBy: "排序",
      sortTall: "从高到矮",
      sortShort: "从矮到高",
      sortName: "按名称",
      sortNew: "最新添加",
      view: "视图",
      viewCabinet: "展柜",
      viewList: "列表",
      summary(count, tallest, shown) {
        const head =
          shown === count
            ? "共 " + count + " 件手办"
            : "显示 " + shown + " / " + count + " 件";
        return tallest ? head + " · 最高 " + tallest : head;
      },
      worth: (amount) => "估算总价值 ≈ " + amount,
      worthOwned: (count, amount) => "已拥有 " + count + " 件，约 " + amount,
      worthPreordered: (count, amount) => "已预订 " + count + " 件，约 " + amount,
      worthWishlist: (count, amount) => "心愿单 " + count + " 件（未计入），约 " + amount,
      worthPriced: (count, paid) =>
        paid
          ? count + " 件有价格：" + paid + " 件按实付价格，其余按定价"
          : count + " 件按定价计算",
      worthAssumed: (count, each, sum) =>
        count + " 件没有价格，按每件 " + each + " 估算（共 " + sum + "）",
      worthUnpriced: (count) => count + " 件没有价格，未计入",
      worthFill: (count) => (count === 1 ? "。点击它即可填写价格：" : "。点击其中一件即可填写价格："),
      worthNoRateNote: "已有价格，但缺少汇率",
      worthForeign: (count, codes) =>
        count +
        " 件按 " +
        codes +
        " 计价，已折算成人民币。点击" +
        (count === 1 ? "它" : "其中一件") +
        "即可修改价格：",
      worthRates: (rates, date) => "外币折算：" + rates + (date ? "（" + date + " 的汇率）" : ""),
      worthNoRate: (codes) => "缺少 " + codes + " 的汇率，这些价格未计入",
      worthHint: "在手办详情里补上或修改价格，这里会随之更新。",
      worthChange: "修改汇率",
      gaps: (count) => "资料待补全：" + count + " 件",
      gapsLead: "这些手办还缺少页面会用到的资料，点击即可补填。没有全高的手办会按估计的大小显示。",
      gapsNote: (list) => "缺少：" + list,
      gapsWhat: { picture: "图片", heightMm: "全高", work: "作品", character: "角色", brand: "品牌" },
      listJoin: "、",
      keepTitle: "设置与备份",
      keepValueHead: "估算总价值",
      keepRate: (per, code) => per + " " + code + " 兑人民币（元）",
      keepAssumed: "没有价格的手办，每件按多少元计",
      keepSaveSettings: "保存设置",
      keepSaved: "已保存。",
      keepNumber: "请填写大于零的数字，或留空。",
      keepFailed: "操作没有成功，请再试一次。",
      keepRatesOwn: (date) => (date ? "这些汇率设置于 " + date + "。" : "这些是你自己设置的汇率。"),
      keepRatesBuiltIn: (date) => "这些是页面自带的汇率（" + date + "），可以改成你自己的再保存。",
      keepHint: "汇率留空的币种，其价格不计入总价值。最后一项留空，则没有价格的手办不计入。",
      keepBackupHead: "备份",
      keepBackupIntro:
        "备份是一个文件，包含全部手办、图片和你的私人记录。可以用来保存收藏，也可以把收藏搬到另一个浏览器或设备。",
      keepBackupBrowser: "收藏只保存在这个浏览器里，建议不时备份一次。",
      keepExport: "保存备份",
      keepImport: "导入备份…",
      keepImportYes: "确定导入",
      keepImportNo: "取消",
      keepNothing: "还没有可以备份的手办。",
      keepReading: (done, total) => "正在读取图片… " + done + " / " + total,
      keepPacking: "正在生成文件…",
      keepExported: (figures, pictures, size) =>
        "已保存备份：" + figures + " 件手办、" + pictures + " 张图片（" + size + "）。",
      keepExportMissing: (count) => "有 " + count + " 张图片读取失败，没有放进文件。",
      keepExportFailed: "当前页面无法保存备份。",
      keepNotBackup: "这个文件不是数字手办柜的备份。",
      keepNewer: "这份备份来自更新版本的页面。请先更新页面，再重新导入。",
      keepEmptyFile: "这份备份里没有手办。",
      keepAsk: (figures, pictures, date, replaced, lost) =>
        "这份备份" + (date ? "（" + date + "）" : "") + "包含 " + figures + " 件手办和 " + pictures + " 张图片。" +
        (lost ? "文件里缺少 " + lost + " 张图片。" : "") +
        (replaced ? "其中 " + replaced + " 件这里已经有了，会被文件里的替换。" : "") +
        "要导入吗？",
      keepImporting: (done, total) => "正在导入手办… " + done + " / " + total,
      keepPausing: "图片存储需要稍等一下，马上继续…",
      keepImported: (count) => "已导入 " + count + " 件手办。",
      keepStopped: (done, total, why) =>
        "导入了 " + done + " / " + total + " 件后中断。" + why + "再导入一次同一个文件即可继续。",
      planTitle: "实体展柜建议",
      planMaxHeight: "最高不超过 (cm)",
      planWidth: "宽度 (cm)",
      planWidthAuto: "自动",
      planSpacing: "间距",
      planSpacingOptions: { snug: "紧凑", comfortable: "适中", roomy: "宽松" },
      planSeries: "同一作品放在一起",
      planPreorders: "包含已预订",
      planPlush: "包含毛绒玩偶",
      planMeasuring: (done, total) => "正在测量手办… " + done + " / " + total,
      planEmpty: "还没有可以摆放的手办。",
      planOne: (wide, deep, tall, shelves) =>
        "建议 1 个展柜：宽 " + wide + " cm、深 " + deep + " cm、高 " + tall + " cm，共 " + shelves + " 层",
      planMany: (units, wide, deep, tall, shelves) =>
        "建议 " + units + " 个展柜：每个宽 " + wide + " cm、深 " + deep + " cm，最高的 " + tall +
        " cm，共 " + shelves + " 层",
      planInside: (thick) => "宽和深是内部净尺寸；高度已包含层板，每块厚 " + thick + " cm。",
      planClear: (list) => "各层净高（自下而上）：" + list + " cm",
      planClearUnit: (unit, tall, list) =>
        "第 " + unit + " 个高 " + tall + " cm，各层净高（自下而上）：" + list + " cm",
      planRow: (count, gap, head) =>
        "共摆放 " + count + " 件，每层一排，间隔 " + gap + " cm，每层最高的一件上方留 " + head + " cm",
      planSpare: (free) => "还空出约 " + free + " cm 的位置",
      planAuto: (limit) => "这是在 " + limit + " cm 高度内、一个展柜能放下的最小宽度。",
      planNoFit: (limit) => "宽度到 3 米也无法在 " + limit + " cm 高度内用一个展柜放下。",
      planSplit: (limit) => "按这个宽度，一个展柜会超过 " + limit + " cm，所以分成了几个。",
      planTooTall: (limit) => "有手办需要的高度超过 " + limit + " cm，所以展柜比设定的更高。",
      planTooWide: (names) => "比这个宽度还宽：" + names,
      planDepthBy: (name, deep, next) =>
        "柜深由「" + name + "」决定（深 " + deep + " cm）。不放它的话，" + next + " cm 就够了。",
      planCaption: "按抠图等比例绘制。展柜旁的数字是各层净高（cm）。右边的人形高 170 cm。",
      planSavePicture: "保存图片",
      planSaved: "已保存。",
      planSaveFailed: "当前页面无法保存图片。",
      planCheck: (count) =>
        "有 " + count + " 件的深度是估算的（按图片里的底座或按高度）。下面是其中最深的几件，量一下后点击即可填写实际深度：",
      planDeep: (deep) => "估算深约 " + deep + " cm",
      planDrawing: {
        width: (wide) => "内宽 " + wide + " cm",
        height: (tall) => "高 " + tall + " cm",
        depth: (deep) => "内深 " + deep + " cm",
        unit: (unit) => "第 " + unit + " 个",
        side: "侧面",
        person: "170 cm",
      },
      planAlt: "展柜建议示意图",
      bandsLabel: "按高度筛选",
      band: {
        mini: "不超过 120 mm",
        small: "121–200 mm",
        medium: "201–300 mm",
        large: "超过 300 mm",
        unknown: "未记录全高",
      },
      heightUnknown: "全高 ?",
      noWork: "未记录作品",
      noBrand: "未记录品牌",
      example: "示例",
      status: {
        owned: "已拥有",
        preordered: "已预订",
        wishlist: "想要",
      },
      name: "名称",
      work: "作品",
      character: "角色",
      brand: "品牌",
      line: "系列",
      scale: "比例",
      height: "全高",
      width: "宽",
      depth: "深",
      material: "材质",
      sculptor: "原型师",
      release: "发售时间",
      listPrice: "定价",
      jan: "JAN 码",
      statusLabel: "状态",
      myDetails: "我的记录",
      privateHint: "分享页面后，访客看不到这一部分。",
      how: "获得方式",
      bought: "购买",
      gift: "赠送",
      date: "获得时间",
      from: "来自",
      pricePaid: "实付价格",
      notes: "备注",
      sellingPage: "打开销售页面",
      close: "关闭",
      noPhoto: "还没有照片",
      photo: "照片",
      loadingTitle: "正在打开展柜…",
      loadingBody: "你的手办会按出处作品分层陈列在这里。",
      slowTitle: "暂时无法读取收藏",
      slowBody: "连接恢复后会自动显示。",
      unavailableTitle: "当前页面无法读取收藏",
      unavailableBody: "请登录后在 Claude 中打开此页面。",
      unavailableBodyBrowser: "这个浏览器不允许本页面保存数据。请退出无痕模式，或允许本页面的网站数据，然后刷新。",
      problemUnavailableBrowser: "这个浏览器不允许本页面保存收藏。请退出无痕模式，或允许网站数据，然后再保存一次。",
      errorTitle: "收藏读取中断",
      errorBody: "收藏已停止更新，请刷新页面重试。",
      emptyTitle: "展柜还是空的",
      emptyOwner:
        "点击“添加手办”并选一张照片，系统会把手办从图里抠出来，摆上展柜。要导入在其他浏览器保存的备份，请用下方的“设置与备份”。",
      sampleShow: "先看看示例手办",
      sampleRemove: "移除示例",
      emptyOther: "还没有展出任何手办。",
      noMatchTitle: "没有符合条件的手办",
      noMatchBody: "换个关键词，或清除筛选条件。",
      clear: "清除筛选",
      staleNote:
        "当前内容可能不是最新的，最新数据尚未送达。",
      exampleNote:
        "标有“示例”的手办只是占位，用来展示页面效果。添加第一件手办后会被移除。",
      foot: "高度按记录的全高等比例绘制。抠出的手办按实际全高显示；整张照片带有留白，大小为近似值。",
      addFigure: "添加手办",
      addFirst: "添加第一件手办",
      edit: "编辑",
      addTitle: "添加手办",
      editTitle: "编辑手办",
      photoChoose: "选择照片",
      photoReplace: "换一张照片",
      photoHint:
        "可以用商品图，也可以用自己拍的照片。系统会把手办从图里抠出来，展柜里的样子就是这里看到的样子。也可以把图片拖到展柜上，或直接粘贴。",
      noStore: "当前页面无法保存图片。",
      photoReading: "正在读取照片…",
      photoModel: "正在准备抠图工具…",
      photoCutting: "正在抠出手办…",
      photoDone: "抠图完成，这就是它在展柜里的样子。",
      photoOwn: "这张图本身就是透明背景，直接使用。",
      photoBusy: "背景太杂，分不出手办，所以使用整张照片。纯色背景的照片抠图效果最好。",
      photoNoFigure: "没能在照片里找到手办，所以使用整张照片。",
      photoFailed: "无法打开这张图片，请换用 JPEG、PNG 或 WebP 格式。",
      coverLabel: "展柜里显示",
      coverCutout: "抠图",
      coverPhoto: "整张照片",
      recut: "抠出手办",
      touchUp: "修整抠图",
      touchTitle: "修整抠图",
      touchTools: "笔刷",
      touchMatch: "清除背景",
      touchErase: "橡皮擦",
      touchRestore: "恢复",
      touchSize: "笔刷大小",
      touchReach: "颜色范围",
      touchHintMatch:
        "在残留的背景上拖动涂抹。只会移除和起笔处颜色相近的部分，手办上颜色不同的部位不受影响。遇到另一种颜色的背景，就从那里重新起笔。",
      touchHintErase: "在要去掉的地方拖动涂抹，笔刷经过的地方都会被擦掉。",
      touchHintRestore: "在被误删的部位拖动涂抹，即可恢复。淡淡的底图显示原来的内容。",
      touchDone: "修整完成，保存后生效。",
      touchEmpty: "抠图已被全部擦除，所以使用整张照片。",
      undo: "撤销",
      startOver: "重来",
      done: "完成",
      fields: {
        name: "名称",
        character: "角色",
        work: "作品",
        brand: "品牌",
        scale: "比例",
        status: "状态",
        heightMm: "全高 (mm)",
        widthMm: "宽 (mm)",
        depthMm: "深 (mm)",
        sourceUrl: "销售页面链接",
        nameOriginal: "原名",
        line: "系列",
        material: "材质",
        sculptor: "原型师",
        releaseDate: "发售时间",
        listAmount: "定价",
        listCurrency: "定价的币种",
        jan: "JAN 码",
        how: "获得方式",
        date: "获得时间",
        from: "来自",
        paidAmount: "实付价格",
        paidCurrency: "实付价格的币种",
        notes: "备注",
      },
      placeholders: {
        name: "商品名称",
        scale: "1/7",
        heightMm: "240",
        sourceUrl: "https://",
        releaseDate: "2026-03",
      },
      moreDetails: "更多资料",
      privateFormHint: "这部分只有你能看到，分享页面后访客也看不到。",
      howNone: "未记录",
      save: "保存",
      saving: "正在保存…",
      saveUploading: "正在保存图片…",
      cancel: "取消",
      remove: "删除手办",
      removeAsk: "确定永久删除这件手办和它的图片吗？",
      removeYes: "确定删除",
      removeNo: "保留",
      removing: "正在删除…",
      errors: {
        nameRequired: "请填写名称。",
        number: "请填写大于零的数字，例如 240。",
        link: "链接需以 https:// 开头。",
      },
      saveFailed: "没有保存成功。请检查网络后再保存一次。",
      problem: {
        unavailable: "当前页面无法修改收藏，请登录后在 Claude 中打开。",
        full: "页面的存储空间已满。请删除不再需要的手办后再保存。",
        too_large: "这张图片太大，无法保存，请换一张小一些的。",
        busy: "短时间内保存的图片太多。请稍等一分钟再保存。",
      },
    },
  };

  const $ = (id) => document.getElementById(id);
  const dom = {
    app: $("app"),
    title: $("page-title"),
    sub: $("page-sub"),
    lang: $("lang-toggle"),
    add: $("add-figure"),
    summary: $("summary"),
    plan: $("plan"),
    search: $("search"),
    groupBy: $("group-by"),
    sortBy: $("sort-by"),
    viewCabinet: $("view-cabinet"),
    viewList: $("view-list"),
    notice: $("notice"),
    wall: $("wall"),
    keep: $("keep"),
    foot: $("foot"),
    viewer: $("viewer"),
    editor: $("editor"),
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Remembered choices are a convenience: the page works without them.
  function readPrefs() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(PREFS_KEY));
      return raw && typeof raw === "object" ? raw : {};
    } catch (error) {
      return {};
    }
  }
  function writePrefs() {
    try {
      window.localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          lang: state.lang,
          groupBy: state.groupBy,
          sortBy: state.sortBy,
          view: state.view,
          currency: state.currency,
          plan: plan.settings,
        })
      );
    } catch (error) {
      /* nothing to do */
    }
  }

  const saved = readPrefs();
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  const state = {
    lang: pick(saved.lang, ["en", "zh"], /^zh\b/i.test(navigator.language || "") ? "zh" : "en"),
    groupBy: pick(saved.groupBy, ["work", "brand", "none"], "work"),
    sortBy: pick(saved.sortBy, ["height-desc", "height-asc", "name", "newest"], "height-desc"),
    view: pick(saved.view, ["cabinet", "list"], "cabinet"),
    query: "",
    band: "",
    figures: [],
    details: new Map(),
    settings: null, // rates and the like for the value estimate, once read
    worthOpen: false, // the value estimate's working is shown
    gapsOpen: false, // the list of unfinished records is shown
    loaded: false,
    status: "loading",
    isOwner: false,
    canEdit: false, // may change the collection
    canStore: false, // may store pictures with the page
    currency: pick(saved.currency, CURRENCIES, ""), // the currency of the last price entered
    reveal: "", // a figure to bring into view once it is on the shelf
    sampling: false, // the sample figures are being put in or taken out
    trouble: "", // why the last of those did not work, in words
  };

  // The value estimate and the list of unfinished records as last drawn, and
  // what each was drawn from.
  const worthKept = { key: "", node: null };
  const gapsKept = { key: "", node: null };

  // The shelf plan: the choices that go into it, what has been read from the
  // pictures so far, and the plan now shown.
  const PLAN_SPACING = {
    snug: { gapMm: 10, headMm: 20 },
    comfortable: { gapMm: 20, headMm: 40 },
    roomy: { gapMm: 40, headMm: 60 },
  };
  const PLAN_PICTURE = 480; // longest side, in pixels, of a cutout as kept for the plan
  const PLAN_CHECK = 6; // how many estimated depths are put forward for measuring
  const savedPlan = saved.plan && typeof saved.plan === "object" ? saved.plan : {};
  const between = (value, least, most, fallback) =>
    Number.isFinite(value) && value >= least && value <= most ? Math.round(value) : fallback;
  const plan = {
    open: false,
    settings: {
      maxHeightCm: between(savedPlan.maxHeightCm, 60, 400, 200),
      widthCm: between(savedPlan.widthCm, 40, 600, 0), // 0 = find the narrowest
      spacing: pick(savedPlan.spacing, Object.keys(PLAN_SPACING), "comfortable"),
      series: savedPlan.series === true,
      preorders: savedPlan.preorders !== false,
      plush: savedPlan.plush !== false,
    },
    shots: new Map(), // picture address -> { canvas, shape }, or null when it would not open
    panel: null,
    last: null, // { result, sizes, pictures, figures } of the plan now shown
    turn: 0, // counts the refreshes, so that a slow one never overwrites a newer one
    drawn: 0, // how wide the drawing was last made
  };

  // Settings and backup: the panel, and a backup that has been opened and is
  // waiting for a yes.
  const keep = { open: false, panel: null, codes: "", busy: false, pending: null };
  let saver = null; // the way to hand the viewer a file, where there is one

  const locale = () => (state.lang === "zh" ? "zh-CN" : "en");
  const words = () => TEXT[state.lang];

  function mm(value) {
    return new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(value) + " mm";
  }

  function money(value) {
    if (!value) return "";
    if (value.currency) {
      try {
        return new Intl.NumberFormat(locale(), { style: "currency", currency: value.currency }).format(
          value.amount
        );
      } catch (error) {
        /* an unknown currency code falls through to plain text */
      }
    }
    const amount = new Intl.NumberFormat(locale()).format(value.amount);
    return value.currency ? amount + " " + value.currency : amount;
  }

  function yuan(value, digits) {
    return new Intl.NumberFormat(locale(), {
      style: "currency",
      currency: VALUE_CURRENCY,
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0,
    }).format(value);
  }

  function setOptions(select, pairs, value) {
    select.replaceChildren(
      ...pairs.map(([optionValue, label]) => {
        const option = el("option", "", label);
        option.value = optionValue;
        return option;
      })
    );
    select.value = value;
  }

  function applyLanguage() {
    const t = words();
    document.documentElement.lang = state.lang === "zh" ? "zh-Hans" : "en";
    dom.title.textContent = t.title;
    dom.sub.textContent = t.sub;
    dom.lang.textContent = t.langButton;
    dom.lang.setAttribute("aria-label", t.langLabel);
    dom.add.textContent = t.addFigure;
    $("label-search").textContent = t.search;
    dom.search.placeholder = t.searchHint;
    $("label-group").textContent = t.groupBy;
    $("label-sort").textContent = t.sortBy;
    $("label-view").textContent = t.view;
    setOptions(
      dom.groupBy,
      [
        ["work", t.groupWork],
        ["brand", t.groupBrand],
        ["none", t.groupNone],
      ],
      state.groupBy
    );
    setOptions(
      dom.sortBy,
      [
        ["height-desc", t.sortTall],
        ["height-asc", t.sortShort],
        ["name", t.sortName],
        ["newest", t.sortNew],
      ],
      state.sortBy
    );
    dom.viewCabinet.textContent = t.viewCabinet;
    dom.viewList.textContent = t.viewList;
    dom.foot.textContent = t.foot;
  }

  function syncViewButtons() {
    dom.viewCabinet.setAttribute("aria-pressed", state.view === "cabinet" ? "true" : "false");
    dom.viewList.setAttribute("aria-pressed", state.view === "list" ? "true" : "false");
  }

  function specFor(figure) {
    const t = words();
    const height = figure.heightMm === null ? t.heightUnknown : mm(figure.heightMm);
    return figure.scale ? height + " · " + figure.scale : height;
  }

  function flagFor(figure) {
    const t = words();
    if (figure.example) return t.example;
    return figure.status === "owned" ? "" : t.status[figure.status];
  }

  function specRows(figure) {
    const t = words();
    const rows = [];
    const add = (label, value, numeric) => {
      if (value) rows.push({ label, value, numeric: Boolean(numeric) });
    };
    add(t.work, figure.work);
    add(t.character, figure.character);
    add(t.brand, figure.brand);
    add(t.line, figure.line);
    add(t.scale, figure.scale, true);
    add(t.height, figure.heightMm === null ? "" : mm(figure.heightMm), true);
    add(t.width, figure.widthMm === null ? "" : mm(figure.widthMm), true);
    add(t.depth, figure.depthMm === null ? "" : mm(figure.depthMm), true);
    add(t.material, figure.material);
    add(t.sculptor, figure.sculptor);
    add(t.release, figure.releaseDate, true);
    add(t.listPrice, money(figure.listPrice), true);
    add(t.jan, figure.jan, true);
    return rows;
  }

  function detailRows(details) {
    if (!details) return [];
    const t = words();
    const rows = [];
    const add = (label, value, numeric) => {
      if (value) rows.push({ label, value, numeric: Boolean(numeric) });
    };
    add(t.how, details.how ? t[details.how] : "");
    add(t.date, details.date, true);
    add(t.from, details.from);
    add(t.pricePaid, money(details.pricePaid), true);
    add(t.notes, details.notes);
    return rows;
  }

  function openFigure(id) {
    const figure = state.figures.find((item) => item.id === id);
    if (!figure) return;
    const t = words();
    const chips = [{ label: t.status[figure.status], note: false }];
    if (figure.example) chips.unshift({ label: t.example, note: true });
    tools.run("figure-viewer", {
      dialog: dom.viewer,
      figure,
      chips,
      specs: specRows(figure),
      details: detailRows(state.details.get(id)),
      onEdit: state.canEdit ? openEditor : null,
      text: {
        edit: t.edit,
        close: t.close,
        noPhoto: t.noPhoto,
        photo: t.photo,
        myDetails: t.myDetails,
        privateHint: t.privateHint,
        sellingPage: figure.sourceName ? t.sellingPage + " · " + figure.sourceName : t.sellingPage,
      },
    });
  }

  function listColumns() {
    const t = words();
    return [
      { label: t.name, value: (figure) => figure.name },
      { label: t.work, value: (figure) => figure.work },
      { label: t.character, value: (figure) => figure.character },
      { label: t.brand, value: (figure) => figure.brand },
      { label: t.scale, value: (figure) => figure.scale, numeric: true },
      {
        label: t.height,
        value: (figure) => (figure.heightMm === null ? "" : mm(figure.heightMm)),
        numeric: true,
      },
      {
        label: t.statusLabel,
        value: (figure) =>
          figure.example ? t.example + " · " + t.status[figure.status] : t.status[figure.status],
      },
    ];
  }

  // What the wall shows in place of figures. Each action is [label, name];
  // the first is the one most people want.
  function statePanel(title, body, ...actions) {
    const panel = el("section", "state");
    panel.appendChild(el("h2", "", title));
    if (body) panel.appendChild(el("p", "", body));
    if (actions.length) {
      const row = el("div", "state-actions");
      actions.forEach(([label, name], index) => {
        const action = el("button", index ? "state-action state-action--quiet" : "state-action", label);
        action.type = "button";
        action.dataset[name] = "true";
        row.appendChild(action);
      });
      panel.appendChild(row);
    }
    return panel;
  }

  // A list of figures inside the value estimate, under a line that says what
  // they have in common. Each one is a button that opens its form at a price
  // field. The picture is there so that a figure is known at a glance, and
  // the note says what is on record for it.
  function worthSection(id, lead, entries) {
    const list = el("ul", "worth-figures");
    for (const entry of entries) {
      const figure = entry.figure;
      const open = el("button", "worth-figure");
      open.type = "button";
      open.dataset.price = figure.id;
      open.dataset.field = entry.field;
      const thumb = el("span", "worth-thumb");
      const cover = figure.images[0];
      if (cover) {
        const photo = el("img");
        photo.alt = "";
        photo.loading = "lazy";
        photo.decoding = "async";
        photo.addEventListener("error", () => photo.remove(), { once: true });
        photo.src = cover.url;
        thumb.appendChild(photo);
      }
      const name = el("span", "worth-name", figure.name);
      if (entry.note) {
        name.appendChild(el("span", entry.warn ? "worth-note worth-note--warn" : "worth-note", entry.note));
      }
      open.append(thumb, name);
      const item = el("li");
      item.appendChild(open);
      list.appendChild(item);
    }
    const head = el("p", "worth-lead", lead);
    head.id = id;
    list.setAttribute("aria-labelledby", id);
    const section = el("div", "worth-section");
    section.append(head, list);
    return section;
  }

  // The numbers the value estimate works with: the page's own once it has
  // rates of its own, else the ones it came with.
  function valueBasis() {
    const settings = state.settings;
    const own = settings !== null && Object.keys(settings.rates).length > 0;
    return {
      own,
      rates: own ? settings.rates : FALLBACK_RATES,
      ratesDate: own ? settings.ratesDate : FALLBACK_RATES_DATE,
      assumed: settings !== null && settings.assumed ? settings.assumed : 0,
    };
  }

  // What the collection is worth, with how that was worked out one click
  // away, and below that the figures whose price wants attention: those with
  // none, and those priced in another currency. Only for those who look
  // after the collection.
  function worthBlock() {
    const t = words();
    const basis = valueBasis();
    const worth = tools.run("value-estimator", {
      figures: state.figures,
      details: state.details,
      currency: VALUE_CURRENCY,
      rates: basis.rates,
      assumed: basis.assumed,
    });
    if (!worth.count || (!worth.priced && !worth.assumedEach)) return null;
    const ratesDate = basis.ratesDate;
    const byId = new Map(state.figures.map((figure) => [figure.id, figure]));
    const named = (entries) =>
      entries
        .map((entry) => Object.assign({ figure: byId.get(entry.id) }, entry))
        .filter((entry) => entry.figure)
        .sort((a, b) => a.figure.name.localeCompare(b.figure.name, locale()));
    const missing = named(worth.unpricedFigures);
    const foreign = named(worth.convertedFigures);

    // The page is drawn again on every keystroke in the search box. While
    // nothing here has changed the block is kept as it is, pictures and all.
    const drawn = (entries) =>
      entries.map((entry) => [entry.figure.name, entry.figure.images[0] ? entry.figure.images[0].url : ""]);
    const key = JSON.stringify([state.lang, ratesDate, worth, drawn(missing), drawn(foreign)]);
    if (worthKept.node && worthKept.key === key) return worthKept.node;

    const block = el("details", "worth");
    block.dataset.fold = "worth";
    block.open = state.worthOpen;
    block.addEventListener("toggle", () => {
      state.worthOpen = block.open;
    });
    const lines = el("ul", "worth-lines");
    const add = (line) => lines.appendChild(el("li", "", line));
    if (worth.preordered.count || worth.wishlist.count) {
      add(t.worthOwned(worth.owned.count, yuan(worth.owned.value)));
      if (worth.preordered.count) {
        add(t.worthPreordered(worth.preordered.count, yuan(worth.preordered.value)));
      }
      if (worth.wishlist.count) {
        add(t.worthWishlist(worth.wishlist.count, yuan(worth.wishlist.value)));
      }
    }
    if (worth.priced) add(t.worthPriced(worth.priced, worth.paid));
    if (worth.converted.length) {
      const rates = worth.converted.map((entry) => {
        const per = entry.rate < 0.1 ? 100 : 1; // small units read better by the hundred
        return per + " " + entry.currency + " ≈ " + yuan(entry.rate * per, 2);
      });
      add(t.worthRates(rates.join(t.listJoin), ratesDate));
    }
    if (worth.unconverted.length) add(t.worthNoRate(worth.unconverted.join(", ")));
    add(t.worthHint);
    const change = el("button", "worth-link", t.worthChange);
    change.type = "button";
    change.dataset.rates = "true";
    lines.appendChild(el("li")).appendChild(change);
    const body = el("div", "worth-body");
    body.appendChild(lines);
    if (missing.length) {
      body.appendChild(
        worthSection(
          "worth-lead-unpriced",
          (worth.assumedEach
            ? t.worthAssumed(worth.unpriced, yuan(worth.assumedEach), yuan(worth.assumedTotal))
            : t.worthUnpriced(worth.unpriced)) + t.worthFill(missing.length),
          missing.map((entry) => ({
            figure: entry.figure,
            field: "listAmount",
            note: entry.reason === "rate" ? t.worthNoRateNote : "",
            warn: true,
          }))
        )
      );
    }
    if (foreign.length) {
      const codes = Array.from(new Set(foreign.map((entry) => entry.currency))).sort();
      body.appendChild(
        worthSection(
          "worth-lead-foreign",
          t.worthForeign(foreign.length, codes.join(t.listJoin)),
          foreign.map((entry) => ({
            figure: entry.figure,
            field: entry.source === "paid" ? "paidAmount" : "listAmount",
            note: money({ amount: entry.amount, currency: entry.currency }) + " ≈ " + yuan(entry.value),
            warn: false,
          }))
        )
      );
    }
    if (missing.length || foreign.length) body.classList.add("worth-body--wide");
    block.append(el("summary", "", t.worth(yuan(worth.total))), body);
    worthKept.key = key;
    worthKept.node = block;
    return block;
  }

  // The figures whose record still lacks something the page uses, each one a
  // button that opens its form at the first thing missing. Like the value
  // estimate, only for those who look after the collection.
  function gapsBlock() {
    const t = words();
    const byId = new Map(state.figures.map((figure) => [figure.id, figure]));
    const found = tools
      .run("detail-checker", { figures: state.figures })
      .map((entry) => Object.assign({ figure: byId.get(entry.id) }, entry))
      .sort((a, b) => a.figure.name.localeCompare(b.figure.name, locale()));
    if (!found.length) return null;
    const key = JSON.stringify([
      state.lang,
      found.map((entry) => [
        entry.id,
        entry.figure.name,
        entry.missing,
        entry.figure.images[0] ? entry.figure.images[0].url : "",
      ]),
    ]);
    if (gapsKept.node && gapsKept.key === key) return gapsKept.node;

    const block = el("details", "worth");
    block.dataset.fold = "gaps";
    block.open = state.gapsOpen;
    block.addEventListener("toggle", () => {
      state.gapsOpen = block.open;
    });
    const body = el("div", "worth-body worth-body--wide");
    body.appendChild(
      worthSection(
        "gaps-lead",
        t.gapsLead,
        found.map((entry) => ({
          figure: entry.figure,
          field: entry.missing[0],
          note: t.gapsNote(entry.missing.map((what) => t.gapsWhat[what]).join(t.listJoin)),
          warn: true,
        }))
      )
    );
    block.append(el("summary", "", t.gaps(found.length)), body);
    gapsKept.key = key;
    gapsKept.node = block;
    return block;
  }

  const foldButtons = (fold) => Array.from(fold.querySelectorAll(".worth-figure"));

  // Where a control sits within the value estimate or the list of unfinished
  // records, so that the keyboard can be put back there once the block is
  // drawn again or a form has closed.
  function worthSpot(node) {
    if (!node || !node.matches || !dom.summary.contains(node)) return null;
    const fold = node.closest("details.worth");
    if (!fold) return null;
    const key = fold.dataset.fold;
    if (node.matches("details.worth > summary")) return { key, head: true };
    if (node.matches(".worth-figure")) {
      return { key, id: node.dataset.price, index: foldButtons(fold).indexOf(node) };
    }
    return null;
  }

  // The same figure if it is still listed, else the one that took its place,
  // else the line that opens the block; and when the block itself has gone,
  // the line that opens the one still there.
  function focusWorth(spot) {
    if (!spot) return;
    const fold =
      dom.summary.querySelector('details.worth[data-fold="' + spot.key + '"]') ||
      dom.summary.querySelector("details.worth");
    if (!fold) return;
    const buttons = fold.dataset.fold === spot.key && !spot.head ? foldButtons(fold) : [];
    const target =
      buttons.find((button) => button.dataset.price === spot.id) ||
      buttons[Math.min(spot.index, buttons.length - 1)] ||
      fold.querySelector("summary");
    if (target) target.focus({ preventScroll: true });
  }

  function renderSummary(stats, shown) {
    const t = words();
    const parts = [];
    if (state.loaded) {
      parts.push(
        el(
          "p",
          "summary-line",
          t.summary(stats.count, stats.tallest ? mm(stats.tallest.heightMm) : "", shown)
        )
      );
    }
    const bands = el("div", "bands");
    bands.setAttribute("role", "group");
    bands.setAttribute("aria-label", t.bandsLabel);
    for (const band of stats.bands) {
      if (!band.count && state.band !== band.key) continue;
      const button = el("button", "band");
      button.type = "button";
      button.dataset.band = band.key;
      button.setAttribute("aria-pressed", state.band === band.key ? "true" : "false");
      button.append(el("span", "", t.band[band.key]), el("span", "num", String(band.count)));
      bands.appendChild(button);
    }
    if (bands.childElementCount) parts.push(bands);
    if (state.view === "cabinet" && stats.count) {
      const bar = el("div", "scalebar");
      bar.append(el("span", "scalebar-rule"), el("span", "num", "100 mm"));
      parts.push(bar);
    }
    if (state.loaded && state.canEdit) {
      for (const block of [worthBlock(), gapsBlock()]) if (block) parts.push(block);
    }
    const spot = worthSpot(document.activeElement);
    dom.summary.replaceChildren(...parts);
    focusWorth(spot);
  }

  function renderNotice() {
    const t = words();
    const lines = [];
    if (state.trouble) lines.push(el("p", "", state.trouble));
    if (state.loaded && state.status === "stale") lines.push(el("p", "", t.staleNote));
    if (state.loaded && state.status === "error") lines.push(el("p", "", t.errorBody));
    if (state.figures.some((figure) => figure.example)) {
      const line = el("p", "", t.exampleNote + " ");
      if (state.canEdit) {
        const remove = el("button", "worth-link", t.sampleRemove);
        remove.type = "button";
        remove.dataset.unsample = "true";
        line.appendChild(remove);
      }
      lines.push(line);
    }
    // The line with the button is kept while the keyboard is on it.
    const held = dom.notice.contains(document.activeElement);
    dom.notice.hidden = lines.length === 0;
    dom.notice.replaceChildren(...lines);
    if (held) {
      const again = dom.notice.querySelector("button");
      if (again) again.focus({ preventScroll: true });
    }
  }

  function renderWall(stats, arranged) {
    const t = words();
    if (!state.loaded) {
      const waiting = {
        slow: [t.slowTitle, t.slowBody],
        unavailable: [
          t.unavailableTitle,
          storage.kind() === "claude" ? t.unavailableBody : t.unavailableBodyBrowser,
        ],
        error: [t.errorTitle, t.errorBody],
      }[state.status] || [t.loadingTitle, t.loadingBody];
      dom.wall.replaceChildren(statePanel(waiting[0], waiting[1]));
      return;
    }
    if (!state.figures.length) {
      dom.wall.replaceChildren(
        state.canEdit
          ? statePanel(t.emptyTitle, t.emptyOwner, [t.addFirst, "add"], [t.sampleShow, "samples"])
          : statePanel(t.emptyTitle, t.emptyOther)
      );
      return;
    }
    if (!arranged.total) {
      dom.wall.replaceChildren(statePanel(t.noMatchTitle, t.noMatchBody, [t.clear, "clear"]));
      return;
    }
    if (state.view === "list") {
      dom.wall.replaceChildren(
        tools.run("list-renderer", {
          figures: arranged.groups.flatMap((group) => group.figures),
          columns: listColumns(),
          onOpen: openFigure,
        })
      );
      return;
    }
    dom.wall.replaceChildren(
      tools.run("shelf-renderer", {
        groups: arranged.groups,
        showHeads: state.groupBy !== "none",
        unnamedLabel: state.groupBy === "brand" ? t.noBrand : t.noWork,
        fallbackMm: stats.medianMm === null ? DEFAULT_MM : stats.medianMm,
        specFor,
        flagFor,
        onOpen: openFigure,
      })
    );
  }

  function render() {
    const stats = tools.run("stats-engine", { figures: state.figures });
    const arranged = tools.run("gallery-wall", {
      figures: state.figures,
      query: state.query,
      band: state.band,
      groupBy: state.groupBy,
      sortBy: state.sortBy,
      locale: locale(),
    });
    // The tallest figure in the whole collection sets the scale, so sizes
    // stay put while searching or filtering.
    const tallestMm = stats.tallest ? stats.tallest.heightMm : DEFAULT_MM;
    dom.app.style.setProperty("--max-mm", String(Math.max(tallestMm, MIN_SCALE_MM)));
    dom.add.hidden = !(state.canEdit && state.loaded);
    dom.plan.hidden = !(state.loaded && planPool().some((figure) => figure.status !== "wishlist"));
    dom.keep.hidden = !(state.loaded && state.canEdit);
    renderSummary(stats, arranged.total);
    renderNotice();
    // The shelves are rebuilt whenever the collection changes, so the figure
    // the keyboard is on is found again afterwards.
    const active = document.activeElement;
    const held = active && dom.wall.contains(active) ? active.dataset.figure || "" : "";
    renderWall(stats, arranged);
    const again = held ? figureButton(held) : null;
    if (again) again.focus({ preventScroll: true });
    reveal();
  }

  function figureButton(id) {
    const safe = window.CSS && CSS.escape ? CSS.escape(id) : id;
    return dom.wall.querySelector('[data-figure="' + safe + '"]');
  }

  // Brings a figure that was just saved into view, once the form has closed.
  function reveal() {
    if (!state.reveal || dom.editor.open) return;
    const target = figureButton(state.reveal);
    if (!target) return;
    state.reveal = "";
    const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    target.focus({ preventScroll: true });
  }

  /* ---------- the shelf plan ---------- */

  // The figures a plan is made for: the real ones, or, while the cabinet
  // holds nothing but placeholders, those, so that the plan can be tried.
  function planPool() {
    const real = state.figures.filter((figure) => !figure.example);
    return real.length ? real : state.figures;
  }

  const centimetres = (mm) => Math.ceil(mm / 10); // a shelf must not come out too small
  const plain = (value) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(value);

  // The picture of the plan now shown, at a given width.
  function planDraw(width, ratio) {
    const look = window.getComputedStyle(dom.app);
    const tone = (name, fallback) => look.getPropertyValue(name).trim() || fallback;
    return tools.run("plan-drawing", {
      plan: plan.last.result,
      pictures: plan.last.pictures,
      width,
      ratio,
      text: words().planDrawing,
      colours: {
        ground: tone("--case", "#edf2f4"),
        back: tone("--case-lit", "#fbfdfd"),
        board: tone("--frame", "#c3ced4"),
        line: tone("--glass-deep", "#5fa792"),
        ink: tone("--case-ink", "#17232b"),
        muted: tone("--case-muted", "#556670"),
        ghost: tone("--ghost", "rgba(23, 35, 43, 0.1)"),
        ghostLine: tone("--ghost-line", "rgba(23, 35, 43, 0.36)"),
      },
      fonts: { body: tone("--font-body", "sans-serif"), data: tone("--font-data", "monospace") },
    });
  }

  // Puts the plan last worked out into words and hands it to the panel.
  function planShow() {
    const t = words();
    const last = plan.last;
    if (!last || !last.result.count) {
      plan.panel.show({ status: t.planEmpty });
      return;
    }
    const result = last.result;
    const units = result.units;
    const limit = centimetres(result.settings.maxHeightMm);
    const nameOf = (id) => (last.figures.get(id) || { name: id }).name;

    const facts = [t.planInside(plain(result.settings.boardMm / 10))];
    units.forEach((unit, index) => {
      const list = unit.shelves.map((shelf) => centimetres(shelf.clearMm)).join(t.listJoin);
      facts.push(
        units.length === 1 ? t.planClear(list) : t.planClearUnit(index + 1, centimetres(unit.heightMm), list)
      );
    });
    facts.push(
      t.planRow(result.count, plain(result.settings.gapMm / 10), plain(result.settings.headMm / 10))
    );
    if (result.spareMm >= 100) facts.push(t.planSpare(Math.floor(result.spareMm / 10)));
    if (result.tooWide.length) facts.push(t.planTooWide(result.tooWide.map(nameOf).join(t.listJoin)));
    if (result.tooTall) facts.push(t.planTooTall(limit));
    else if (units.length > 1) facts.push(result.auto ? t.planNoFit(limit) : t.planSplit(limit));
    else if (result.auto) facts.push(t.planAuto(limit));
    const deepest = last.sizes.find((size) => size.id === result.deepestId);
    if (deepest && result.nextDepthMm && result.nextDepthMm <= result.depthMm - 20) {
      facts.push(
        t.planDepthBy(nameOf(deepest.id), centimetres(deepest.depthMm), centimetres(result.nextDepthMm))
      );
    }

    // The estimated depths that matter most are put forward for measuring.
    const guessed = last.sizes.filter((size) => size.depthFrom !== "recorded");
    const check =
      state.canEdit && guessed.length
        ? {
            lead: t.planCheck(guessed.length),
            rows: guessed
              .slice()
              .sort((a, b) => b.depthMm - a.depthMm)
              .slice(0, PLAN_CHECK)
              .map((size) => {
                const figure = last.figures.get(size.id);
                return {
                  id: size.id,
                  name: figure.name,
                  note: t.planDeep(centimetres(size.depthMm)),
                  url: figure.images[0] ? figure.images[0].url : "",
                };
              }),
          }
        : null;

    plan.drawn = plan.panel.pictureWidth();
    plan.panel.show({
      headline:
        units.length === 1
          ? t.planOne(
              centimetres(result.widthMm),
              centimetres(result.depthMm),
              centimetres(result.heightMm),
              result.shelfCount
            )
          : t.planMany(
              units.length,
              centimetres(result.widthMm),
              centimetres(result.depthMm),
              centimetres(result.heightMm),
              result.shelfCount
            ),
      facts,
      picture: planDraw(plan.drawn, Math.min(2, window.devicePixelRatio || 1)),
      caption: t.planCaption,
      save: saver ? t.planSavePicture : "",
      check,
    });
  }

  // Works the plan out afresh. Each cutout is opened once, small, both to
  // read its outline and to draw it; after that a refresh is instant.
  async function planRefresh() {
    if (!plan.open || !plan.panel) return;
    const turn = ++plan.turn;
    const t = words();
    const choice = plan.settings;
    const figures = planPool().filter(
      (figure) => figure.status !== "wishlist" && (choice.preorders || figure.status !== "preordered")
    );
    const waiting = [];
    for (const figure of figures) {
      const cover = figure.images[0];
      if (cover && cover.cutout && !plan.shots.has(cover.url) && !waiting.includes(cover.url)) {
        waiting.push(cover.url);
      }
    }
    if (waiting.length) {
      let done = 0;
      plan.panel.status(t.planMeasuring(done, waiting.length));
      await Promise.all(
        waiting.map(async (url) => {
          let shot = null;
          try {
            const loaded = await tools.run("photo-processor", { action: "load", url, maxSide: PLAN_PICTURE });
            let shape = null;
            try {
              shape = tools.run("photo-processor", { action: "silhouette", canvas: loaded.canvas });
            } catch (error) {
              shape = null; // the picture can be drawn but not read; the sizes fall back to the record
            }
            shot = { canvas: loaded.canvas, shape };
          } catch (error) {
            shot = null;
          }
          plan.shots.set(url, shot);
          done += 1;
          if (turn === plan.turn) plan.panel.status(t.planMeasuring(done, waiting.length));
        })
      );
      if (turn !== plan.turn) return;
    }

    const shapes = new Map();
    const pictures = new Map();
    for (const figure of figures) {
      const cover = figure.images[0];
      const shot = cover && cover.cutout ? plan.shots.get(cover.url) : null;
      if (!shot) continue;
      pictures.set(figure.id, shot.canvas);
      if (shot.shape) shapes.set(figure.id, shot.shape);
    }
    const stats = tools.run("stats-engine", { figures: state.figures });
    const sizes = tools
      .run("figure-sizer", { figures, shapes, fallbackMm: stats.medianMm || DEFAULT_MM })
      .filter((size) => choice.plush || !size.plush);
    const byId = new Map(figures.map((figure) => [figure.id, figure]));
    const result = tools.run("shelf-planner", {
      items: sizes.map((size) => ({
        id: size.id,
        widthMm: size.widthMm,
        depthMm: size.depthMm,
        heightMm: size.heightMm,
        group: byId.get(size.id).work,
      })),
      settings: Object.assign(
        {
          widthMm: choice.widthCm * 10,
          maxHeightMm: choice.maxHeightCm * 10,
          order: choice.series ? "group" : "height",
        },
        PLAN_SPACING[choice.spacing]
      ),
    });
    plan.last = { result, sizes, pictures, figures: byId };
    planShow();
  }

  // Hands the viewer the drawing as a picture file, larger than on the page.
  async function planSave() {
    const t = words();
    if (!saver || !plan.last || !plan.last.result.count) return;
    plan.panel.saveNote("");
    try {
      const canvas = planDraw(1100, 2);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("The drawing could not be made into a file");
      await saver.save({ filename: "shelf-plan.png", data: blob });
      plan.panel.saveNote(t.planSaved);
    } catch (error) {
      if (error && error.code === "declined") return; // the viewer chose not to
      plan.panel.saveNote(t.planSaveFailed);
    }
  }

  // Builds the panel, in the language now chosen.
  function planPanel() {
    const t = words();
    plan.panel = tools.run("plan-panel", {
      host: dom.plan,
      text: {
        title: t.planTitle,
        maxHeight: t.planMaxHeight,
        width: t.planWidth,
        widthAuto: t.planWidthAuto,
        spacing: t.planSpacing,
        spacingOptions: t.planSpacingOptions,
        series: t.planSeries,
        preorders: t.planPreorders,
        plush: t.planPlush,
        alt: t.planAlt,
      },
      settings: plan.settings,
      open: plan.open,
      onToggle(open) {
        plan.open = open;
        if (open) planRefresh();
      },
      onChange(settings) {
        plan.settings = settings;
        writePrefs();
        planRefresh();
      },
      onFigure(id, place) {
        openEditor(id, { focus: "depthMm", back: () => plan.panel.focusRow(id, place) });
      },
      onSave: planSave,
    });
    if (plan.open && plan.last) planShow();
    else planRefresh();
  }

  /* ---------- adding and editing ---------- */

  // What went wrong with a save, in words for the viewer. Outside Claude,
  // "unavailable" means the browser itself is refusing to keep anything.
  function problemWords(error) {
    const t = words();
    const code = error && error.code;
    if (code === "unavailable" && storage.kind() !== "claude") return t.problemUnavailableBrowser;
    return (code && t.problem[code]) || t.saveFailed;
  }

  function userError(message) {
    const error = new Error(message);
    error.userMessage = message;
    return error;
  }

  function today() {
    const now = new Date();
    const two = (value) => String(value).padStart(2, "0");
    return now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate());
  }

  function hostOf(address) {
    try {
      return new URL(address).hostname.replace(/^www\./, "");
    } catch (error) {
      return "";
    }
  }

  // What is already in the collection, offered as suggestions while typing.
  function known(key) {
    const seen = new Set();
    for (const figure of state.figures) if (!figure.example && figure[key]) seen.add(figure[key]);
    return Array.from(seen).sort((a, b) => a.localeCompare(b, locale()));
  }

  function formValues(figure, details) {
    const number = (value) => (value === null || value === undefined ? "" : String(value));
    const base = figure || {};
    const mine = details || {};
    // A price not yet recorded starts in the currency used for the last one.
    const usual = state.currency || (state.lang === "zh" ? "CNY" : "JPY");
    return {
      name: figure ? figure.name : "",
      character: base.character || "",
      work: base.work || "",
      brand: base.brand || "",
      scale: base.scale || "",
      status: base.status || "owned",
      heightMm: number(base.heightMm),
      widthMm: number(base.widthMm),
      depthMm: number(base.depthMm),
      sourceUrl: base.sourceUrl || "",
      nameOriginal: base.nameOriginal || "",
      line: base.line || "",
      material: base.material || "",
      sculptor: base.sculptor || "",
      releaseDate: base.releaseDate || "",
      listAmount: base.listPrice ? String(base.listPrice.amount) : "",
      listCurrency: (base.listPrice && base.listPrice.currency) || usual,
      jan: base.jan || "",
      how: mine.how || "",
      date: mine.date || "",
      from: mine.from || "",
      paidAmount: mine.pricePaid ? String(mine.pricePaid.amount) : "",
      paidCurrency: (mine.pricePaid && mine.pricePaid.currency) || usual,
      notes: mine.notes || "",
    };
  }

  // A picture in; the figure cut out of it, plus a line saying how it went.
  async function cutPicture(source, say) {
    const t = words();
    say(t.photoReading);
    let loaded = null;
    try {
      loaded = await tools.run("photo-processor", Object.assign({ action: "load" }, source));
    } catch (error) {
      throw userError(t.photoFailed);
    }
    let cut = null;
    let mask = null;
    let note = t.photoNoFigure;
    try {
      const image = tools.run("photo-processor", { action: "pixels", canvas: loaded.canvas });
      say(t.photoCutting);
      const result = await tools.run("background-remover", {
        image,
        onStage: (stage) => say(stage === "model" ? t.photoModel : t.photoCutting),
      });
      if (result.ok) {
        cut = tools.run("photo-processor", {
          action: "compose",
          canvas: loaded.canvas,
          alpha: result.alpha,
        });
        mask = result.alpha;
      }
      if (cut) note = result.engine === "own" ? t.photoOwn : t.photoDone;
      else if (result.reason === "busy") note = t.photoBusy;
    } catch (error) {
      cut = null; // the whole photo is still usable
    }
    return {
      photo: loaded.canvas,
      cutout: cut ? cut.canvas : null,
      alpha: cut ? mask : null, // the mask, the size of the photo
      box: cut ? cut.box : null, // where the cutout sits in the photo
      note,
    };
  }

  // Lets the person fix the cutout by hand. It works on the picture chosen in
  // this form, or else on the figure's stored photo and cutout.
  async function touchUp(session, stored, host, say) {
    const t = words();
    let shot = session.shot;
    if (!shot) {
      say(t.photoReading);
      let loaded = null;
      try {
        loaded = await tools.run("photo-processor", { action: "load", url: stored.photo.url });
      } catch (error) {
        throw userError(t.photoFailed);
      }
      shot = { photo: loaded.canvas, cutout: null, alpha: null, box: null, fresh: false };
      const piece = stored.cutout;
      if (piece && piece.x !== null && piece.y !== null) {
        try {
          const cut = await tools.run("photo-processor", { action: "load", url: piece.url });
          shot.alpha = tools.run("photo-processor", {
            action: "place",
            canvas: cut.canvas,
            x: piece.x,
            y: piece.y,
            width: loaded.width,
            height: loaded.height,
          });
        } catch (error) {
          shot.alpha = null;
        }
      } else if (piece) {
        // An older cutout does not say where it sits in its photo: cut again.
        const again = await cutPicture({ url: stored.photo.url }, say);
        shot.photo = again.photo;
        shot.alpha = again.alpha;
      }
      say("");
    }

    const width = shot.photo.width;
    const height = shot.photo.height;
    // With no cutout yet, the person starts from the whole photo.
    const alpha = shot.alpha || new Uint8ClampedArray(width * height).fill(255);
    const area = tools.run("photo-processor", { action: "bounds", alpha, width, height, room: 0.12 }) || {
      x: 0,
      y: 0,
      width,
      height,
    };
    const part = tools.run("photo-processor", {
      action: "pixels",
      canvas: shot.photo,
      region: area,
      opaque: true,
    });
    const partAlpha = new Uint8ClampedArray(area.width * area.height);
    for (let y = 0; y < area.height; y += 1) {
      const from = (y + area.y) * width + area.x;
      partAlpha.set(alpha.subarray(from, from + area.width), y * area.width);
    }

    const fixed = await tools.run("cutout-editor", {
      host,
      photo: part,
      alpha: partAlpha,
      text: t,
      stroke: (request) =>
        tools.run(
          "photo-processor",
          Object.assign({ action: "stroke", width: area.width, height: area.height, photo: part }, request)
        ),
    });
    if (!fixed) return null;

    const full = new Uint8ClampedArray(alpha);
    for (let y = 0; y < area.height; y += 1) {
      full.set(fixed.subarray(y * area.width, (y + 1) * area.width), (y + area.y) * width + area.x);
    }
    const cut = tools.run("photo-processor", { action: "compose", canvas: shot.photo, alpha: full });
    return {
      photo: shot.photo,
      cutout: cut ? cut.canvas : null,
      alpha: cut ? full : null,
      box: cut ? cut.box : null,
      fresh: shot.fresh === true,
      note: cut ? t.touchDone : t.touchEmpty,
    };
  }

  async function storePicture(canvas, kind, at) {
    const encoded = await tools.run("photo-processor", { action: "encode", canvas, kind });
    const stored = await tools.run("media-store", { action: "upload", blob: encoded.blob });
    return {
      id: stored.id,
      w: encoded.width,
      h: encoded.height,
      role: kind,
      x: at ? at.x : null,
      y: at ? at.y : null,
    };
  }

  // Deletes stored pictures that no record points at any more.
  function discard(pictures) {
    for (const picture of pictures) {
      if (!picture || !picture.id) continue;
      tools.run("media-store", { action: "remove", id: picture.id }).catch(() => {});
    }
  }

  async function saveFigure(session, base, result) {
    const t = words();
    const v = result.values;
    let images = base ? base.images.slice() : [];
    let replaced = [];
    try {
      const shot = session.shot;
      if (shot) {
        session.say(t.saveUploading);
        const stored = session.stored || (session.stored = {});
        if (shot.fresh && !stored.photo) stored.photo = await storePicture(shot.photo, "photo");
        if (shot.cutout && !stored.cutout) {
          stored.cutout = await storePicture(shot.cutout, "cutout", shot.box);
        }
        // A new photo replaces the last photo and its cutout. A new cutout
        // of the stored photo replaces only the last cutout.
        const goes = (picture) => (shot.fresh ? picture.role !== "" : picture.role === "cutout");
        replaced = images.filter(goes);
        images = [stored.cutout, stored.photo]
          .filter(Boolean)
          .concat(images.filter((picture) => !goes(picture)));
      }
      // The picture chosen for the shelf goes first.
      const wantCutout = result.cover === "cutout";
      const first = images.findIndex((picture) => (picture.role === "cutout") === wantCutout);
      if (first > 0) images.unshift(images.splice(first, 1)[0]);

      const keptSource = base && base.sourceUrl === v.sourceUrl ? base.sourceName : "";
      const figure = Object.assign({}, base || {}, {
        name: v.name,
        nameOriginal: v.nameOriginal,
        character: v.character,
        work: v.work,
        brand: v.brand,
        line: v.line,
        scale: v.scale,
        heightMm: v.heightMm,
        widthMm: v.widthMm,
        depthMm: v.depthMm,
        material: v.material,
        sculptor: v.sculptor,
        releaseDate: v.releaseDate,
        listPrice: v.listAmount ? { amount: v.listAmount, currency: v.listCurrency } : null,
        jan: v.jan,
        status: v.status,
        images: images.slice(0, contract.MAX_IMAGES),
        sourceUrl: v.sourceUrl,
        sourceName: v.sourceUrl ? keptSource || hostOf(v.sourceUrl) : "",
        addedAt: (base && base.addedAt) || today(),
        updatedAt: new Date().toISOString(),
        example: false,
      });
      const details = {
        how: v.how,
        date: v.date,
        from: v.from,
        pricePaid: v.paidAmount ? { amount: v.paidAmount, currency: v.paidCurrency } : null,
        notes: v.notes,
      };
      session.say(t.saving);
      await tools.run("figure-writer", { action: "save", id: session.id, figure, details });
    } catch (error) {
      throw userError(problemWords(error));
    }

    session.saved = true;
    discard(replaced);
    // The currency of a price entered or changed here is offered first next time.
    const was = session.start || {};
    const entered = (amount, currency) =>
      Boolean(v[amount]) && (v[amount] !== was[amount] || v[currency] !== was[currency]);
    const used = entered("paidAmount", "paidCurrency")
      ? v.paidCurrency
      : entered("listAmount", "listCurrency")
        ? v.listCurrency
        : "";
    if (used && used !== state.currency) {
      state.currency = used;
      writePrefs();
    }
    if (!base) {
      // A new figure must not be hidden by a search or a filter.
      state.query = "";
      state.band = "";
      dom.search.value = "";
      // The placeholders have done their job.
      for (const example of state.figures.filter((figure) => figure.example)) {
        tools.run("figure-writer", { action: "remove", id: example.id }).catch(() => {});
      }
    }
    // Opened from the value estimate, the page stays there: the list of
    // figures without a price is worked through one after another.
    if (!session.back) state.reveal = session.id;
  }

  async function deleteFigure(figure) {
    try {
      await tools.run("figure-writer", { action: "remove", id: figure.id });
    } catch (error) {
      throw userError(problemWords(error));
    }
    discard(figure.images);
  }

  // Opens the form: for a new figure when no id is given, else to edit one.
  // "from" is given when the form is opened from a list higher up the page
  // (the value estimate, the shelf plan): the field to start at, and "back",
  // which puts the keyboard where it was in that list afterwards.
  function openEditor(id, from) {
    const figure = id ? state.figures.find((item) => item.id === id) : null;
    if (id && !figure) return;
    if (!state.canEdit) return;
    const t = words();
    const session = {
      id: figure ? figure.id : contract.makeId(),
      shot: null, // the picture chosen in this form, as canvases
      stored: null, // the same picture once stored, so a second try reuses it
      saved: false,
      back: (from && from.back) || null,
      start: null, // what the form held when it opened
      say: () => {},
    };
    const cutout = figure ? figure.images.find((picture) => picture.cutout) : null;
    const photo = figure ? figure.images.find((picture) => !picture.cutout) : null;
    const currencies = CURRENCIES.slice();
    const mine = figure ? state.details.get(figure.id) : null;
    for (const price of [figure && figure.listPrice, mine && mine.pricePaid]) {
      if (price && price.currency && !currencies.includes(price.currency)) currencies.push(price.currency);
    }
    const take = (work) => async (say) => {
      const result = await work(say);
      if (!result) return null;
      // Pictures stored by a save that failed belong to the result before this one.
      if (session.stored) {
        discard([session.stored.photo, session.stored.cutout]);
        session.stored = null;
      }
      session.shot = result;
      return result;
    };

    session.start = formValues(figure, mine);
    if (dom.viewer.open) dom.viewer.close();
    tools.run("figure-form", {
      dialog: dom.editor,
      mode: figure ? "edit" : "add",
      values: session.start,
      lists: {
        characters: known("character"),
        works: known("work"),
        brands: known("brand"),
        currencies,
      },
      picture:
        cutout || photo
          ? {
              cutout: cutout ? cutout.url : "",
              photo: photo ? photo.url : "",
              cover: figure.images[0].cutout ? "cutout" : "photo",
            }
          : null,
      canStore: state.canStore,
      focus: (from && from.focus) || "",
      text: Object.assign({}, t, {
        statusOptions: contract.STATUSES.map((key) => [key, t.status[key]]),
        howOptions: contract.HOW.map((key) => [key, t[key]]),
      }),
      onPhoto: (file, say) =>
        take(async (tell) => Object.assign(await cutPicture({ file }, tell), { fresh: true }))(say),
      onRecut:
        photo && !cutout
          ? take(async (tell) => Object.assign(await cutPicture({ url: photo.url }, tell), { fresh: false }))
          : null,
      onTouchUp: (host, say) => take((tell) => touchUp(session, { photo, cutout }, host, tell))(say),
      onSave(result, say) {
        session.say = say;
        return saveFigure(session, figure, result);
      },
      onDelete: figure ? () => deleteFigure(figure) : null,
      onClose() {
        if (!session.saved && session.stored) discard([session.stored.photo, session.stored.cutout]);
        if (session.back) session.back();
        else reveal();
      },
    });
  }

  /* ---------- the sample figures ---------- */

  // Puts the made-up sample figures into an empty cabinet, or takes every
  // placeholder out again. One at a time, as the storage asks.
  async function samples(put) {
    if (state.sampling) return;
    state.sampling = true;
    state.trouble = "";
    try {
      if (put) {
        for (const sample of tools.run("sample-figures", { lang: state.lang, today: today() })) {
          await tools.run("figure-writer", {
            action: "save",
            id: sample.id,
            figure: sample.figure,
            details: sample.details,
          });
        }
      } else {
        for (const example of state.figures.filter((figure) => figure.example)) {
          await tools.run("figure-writer", { action: "remove", id: example.id });
        }
      }
    } catch (error) {
      state.trouble = problemWords(error);
    }
    state.sampling = false;
    render();
  }

  /* ---------- settings and backup ---------- */

  // The currencies a rate can be set for: the usual ones, and any other that
  // a price or an earlier setting already uses.
  function keepCodes() {
    const codes = CURRENCIES.filter((code) => code !== VALUE_CURRENCY);
    const also = (code) => {
      if (/^[A-Z]{3}$/.test(code || "") && code !== VALUE_CURRENCY && !codes.includes(code)) codes.push(code);
    };
    if (state.settings) Object.keys(state.settings.rates).forEach(also);
    for (const figure of state.figures) {
      if (figure.listPrice) also(figure.listPrice.currency);
      const mine = state.details.get(figure.id);
      if (mine && mine.pricePaid) also(mine.pricePaid.currency);
    }
    return codes;
  }

  function keepValues() {
    const t = words();
    const basis = valueBasis();
    return {
      rates: basis.rates,
      assumed: basis.assumed,
      note: (basis.own ? t.keepRatesOwn(basis.ratesDate) : t.keepRatesBuiltIn(basis.ratesDate)) + " " + t.keepHint,
    };
  }

  // The rates keep their date unless one of them was changed.
  async function saveSettings(values) {
    const basis = valueBasis();
    try {
      await tools.run("figure-writer", {
        action: "settings",
        settings: {
          rates: values.rates,
          ratesDate: values.ratesChanged || !basis.ratesDate ? today() : basis.ratesDate,
          assumed: values.assumed,
        },
      });
    } catch (error) {
      throw userError(problemWords(error));
    }
  }

  // Runs the work for each item, a few at a time.
  async function several(items, atOnce, work) {
    let next = 0;
    const one = async () => {
      while (next < items.length) {
        const item = items[next];
        next += 1;
        await work(item);
      }
    };
    await Promise.all(Array.from({ length: Math.min(atOnce, items.length) }, one));
  }

  function sizeWords(bytes) {
    const format = (value, digits) =>
      new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(value);
    return bytes < 1048576 ? format(Math.max(1, bytes / 1024), 0) + " KB" : format(bytes / 1048576, 1) + " MB";
  }

  // Everything in the collection into one file, handed to the viewer.
  async function exportBackup(say) {
    const t = words();
    const figures = state.figures.filter((figure) => !figure.example);
    if (!figures.length) return t.keepNothing;
    const wanted = [];
    for (const figure of figures) {
      for (const picture of figure.images) {
        if (picture.id && !wanted.includes(picture.id)) wanted.push(picture.id);
      }
    }
    const pictures = new Map();
    let done = 0;
    let missing = 0;
    say(t.keepReading(0, wanted.length));
    await several(wanted, 4, async (id) => {
      try {
        pictures.set(id, await tools.run("media-store", { action: "read", id }));
      } catch (error) {
        missing += 1;
      }
      done += 1;
      say(t.keepReading(done, wanted.length));
    });
    say(t.keepPacking);
    const packed = await tools.run("backup", {
      action: "pack",
      figures,
      details: state.details,
      settings: state.settings,
      pictures,
    });
    try {
      await saver.save({ filename: "figure-cabinet-backup-" + today() + ".json", data: packed.blob });
    } catch (error) {
      if (error && error.code === "declined") return ""; // the viewer chose not to
      throw userError(t.keepExportFailed);
    }
    return (
      t.keepExported(packed.figures, packed.pictures, sizeWords(packed.blob.size)) +
      (missing ? " " + t.keepExportMissing(missing) : "")
    );
  }

  // Opens a backup file and says what is in it. Nothing is stored yet.
  async function readBackup(file) {
    const t = words();
    keep.pending = null;
    let found = null;
    try {
      found = await tools.run("backup", { action: "unpack", file });
    } catch (error) {
      throw userError(error && error.code === "newer" ? t.keepNewer : t.keepNotBackup);
    }
    if (!found.figures.length) throw userError(t.keepEmptyFile);
    keep.pending = found;
    const here = new Set(state.figures.map((figure) => figure.id));
    const replaced = found.figures.filter((entry) => here.has(entry.id)).length;
    return {
      ask: t.keepAsk(found.figures.length, found.pictures.size, found.madeAt.slice(0, 10), replaced, found.lost),
    };
  }

  // Stores one picture. A store that is busy is given time and asked again.
  async function storePatiently(blob, say, progress) {
    const waits = [4000, 15000, 30000, 60000];
    for (let turn = 0; ; turn += 1) {
      try {
        return await tools.run("media-store", { action: "upload", blob });
      } catch (error) {
        if (!error || error.code !== "busy" || turn >= waits.length) throw error;
        say(words().keepPausing);
        await new Promise((resolve) => setTimeout(resolve, waits[turn]));
        say(progress);
      }
    }
  }

  // Stores the backup last opened, one figure after another: its pictures
  // first, then its records. A figure already here under the same id is
  // replaced, and the pictures it had are discarded.
  async function importBackup(say) {
    const t = words();
    const found = keep.pending;
    keep.pending = null;
    if (!found) return "";
    const total = found.figures.length;
    let done = 0;
    try {
      for (const entry of found.figures) {
        const progress = t.keepImporting(done, total);
        say(progress);
        const before = state.figures.find((figure) => figure.id === entry.id);
        const images = [];
        const stored = [];
        try {
          for (const picture of entry.figure.images || []) {
            if (!picture.id) {
              images.push(picture); // a file published next to the page
              continue;
            }
            const blob = found.pictures.get(picture.id);
            if (!blob) continue; // the file does not hold it
            const kept = await storePatiently(blob, say, progress);
            stored.push({ id: kept.id });
            images.push(Object.assign({}, picture, { id: kept.id }));
          }
          await tools.run("figure-writer", {
            action: "save",
            id: entry.id,
            figure: Object.assign({}, entry.figure, { images }),
            details: entry.details,
          });
        } catch (error) {
          discard(stored);
          throw error;
        }
        if (before) discard(before.images);
        done += 1;
      }
    } catch (error) {
      throw userError(t.keepStopped(done, total, problemWords(error)));
    }
    // The file's settings are for a cabinet that has none of its own.
    const basis = valueBasis();
    if (found.settings && !basis.own && !basis.assumed) {
      await tools.run("figure-writer", { action: "settings", settings: found.settings }).catch(() => {});
    }
    // The placeholders have done their job.
    for (const example of state.figures.filter((figure) => figure.example)) {
      tools.run("figure-writer", { action: "remove", id: example.id }).catch(() => {});
    }
    state.query = "";
    state.band = "";
    dom.search.value = "";
    return t.keepImported(done);
  }

  // While a backup is being saved or brought in, the panel is left as it is.
  const keepBusy = (work) => async (say) => {
    keep.busy = true;
    try {
      return await work(say);
    } finally {
      keep.busy = false;
    }
  };

  // Builds the panel, in the language now chosen.
  function keepPanel() {
    const t = words();
    const codes = keepCodes();
    keep.codes = codes.join(" ");
    keep.panel = tools.run("keep-panel", {
      host: dom.keep,
      open: keep.open,
      onToggle(open) {
        keep.open = open;
      },
      currencies: codes.map((code) => ({ code, per: FALLBACK_RATES[code] < 0.1 ? 100 : 1 })),
      values: keepValues(),
      text: {
        title: t.keepTitle,
        valueHead: t.keepValueHead,
        rate: t.keepRate,
        assumed: t.keepAssumed,
        saveSettings: t.keepSaveSettings,
        saved: t.keepSaved,
        number: t.keepNumber,
        failed: t.keepFailed,
        backupHead: t.keepBackupHead,
        backupIntro:
          storage.kind() === "browser" ? t.keepBackupIntro + " " + t.keepBackupBrowser : t.keepBackupIntro,
        exportBackup: t.keepExport,
        importBackup: t.keepImport,
        importYes: t.keepImportYes,
        importNo: t.keepImportNo,
      },
      onSettings: saveSettings,
      onExport: saver ? keepBusy(exportBackup) : null,
      onRead: state.canStore ? readBackup : null,
      onImport: state.canStore ? keepBusy(importBackup) : null,
    });
  }

  // New records have arrived: the panel shows the numbers now in use, and is
  // built again when a currency it has no box for has turned up.
  function keepFollow() {
    if (!keep.panel) return;
    if (keepCodes().join(" ") !== keep.codes && !keep.busy) keepPanel();
    else keep.panel.setValues(keepValues());
  }

  function clearFilters() {
    state.query = "";
    state.band = "";
    dom.search.value = "";
    render();
    dom.search.focus();
  }

  dom.search.addEventListener("input", () => {
    state.query = dom.search.value;
    render();
  });
  dom.groupBy.addEventListener("change", () => {
    state.groupBy = dom.groupBy.value;
    writePrefs();
    render();
  });
  dom.sortBy.addEventListener("change", () => {
    state.sortBy = dom.sortBy.value;
    writePrefs();
    render();
  });
  for (const [button, view] of [
    [dom.viewCabinet, "cabinet"],
    [dom.viewList, "list"],
  ]) {
    button.addEventListener("click", () => {
      state.view = view;
      syncViewButtons();
      writePrefs();
      render();
    });
  }
  dom.lang.addEventListener("click", () => {
    state.lang = state.lang === "zh" ? "en" : "zh";
    writePrefs();
    applyLanguage();
    render();
    planPanel();
    if (!keep.busy) keepPanel(); // a backup under way keeps its progress line
  });
  // The plan's drawing is made for the width of the page, so it is made
  // again when that changes.
  window.addEventListener("resize", () => {
    if (!plan.open || !plan.last || !plan.last.result.count) return;
    if (plan.panel.pictureWidth() !== plan.drawn) planShow();
  });
  dom.summary.addEventListener("click", (event) => {
    if (event.target.closest("button[data-rates]")) {
      keep.panel.focusRates();
      return;
    }
    const unpriced = event.target.closest("button[data-price]");
    if (unpriced) {
      const spot = worthSpot(unpriced);
      openEditor(unpriced.dataset.price, {
        focus: unpriced.dataset.field || "listAmount",
        back: () => focusWorth(spot),
      });
      return;
    }
    const button = event.target.closest("button[data-band]");
    if (!button) return;
    const key = button.dataset.band;
    state.band = state.band === key ? "" : key;
    render();
    const again = dom.summary.querySelector('button[data-band="' + key + '"]');
    if (again) again.focus();
  });
  dom.wall.addEventListener("click", (event) => {
    if (event.target.closest("button[data-clear]")) clearFilters();
    if (event.target.closest("button[data-add]")) openEditor("");
    if (event.target.closest("button[data-samples]")) samples(true);
  });
  dom.notice.addEventListener("click", (event) => {
    if (event.target.closest("button[data-unsample]")) samples(false);
  });
  dom.add.addEventListener("click", () => openEditor(""));
  // A click on the dimmed area around the close-up closes it.
  dom.viewer.addEventListener("click", (event) => {
    if (event.target === dom.viewer) dom.viewer.close();
  });

  applyLanguage();
  syncViewButtons();
  render();
  planPanel();
  keepPanel();

  tools.run("figure-store", {
    onData(data) {
      state.figures = data.figures;
      state.details = data.details;
      state.settings = data.settings || null;
      if (data.figuresLoaded) state.loaded = true;
      render();
      planRefresh();
      keepFollow();
    },
    onState(status) {
      state.status = status;
      render();
    },
  });

  // Who is looking, and what this place lets the page do. Inside Claude that
  // depends on the viewer; in the browser's own storage the collection is
  // the viewer's own.
  storage
    .use("user")
    .then((user) => (user ? Promise.all([user.isOwner(), user.canEdit()]) : [false, false]))
    .then(([owner, editor]) => {
      state.isOwner = owner === true;
      state.canEdit = owner === true || editor === true;
      render();
      if (plan.open && plan.last) planShow();
    })
    .catch(() => {
      /* without an answer the page stays read-only */
    });
  storage
    .use("downloads")
    .then((downloads) => {
      saver = downloads && typeof downloads.save === "function" ? downloads : null;
      if (plan.open && plan.last) planShow();
      keepPanel();
    })
    .catch(() => {
      /* without it the drawing can be looked at but not saved */
    });
  tools
    .run("media-store", { action: "available" })
    .then((available) => {
      state.canStore = available === true;
      keepPanel();
    })
    .catch(() => {
      /* without picture storage the form still saves the details */
    });
})();
