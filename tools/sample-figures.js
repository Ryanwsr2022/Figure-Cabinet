/* Tool: sample-figures. Hands out six made-up figures, so that an empty
   cabinet can show how the page works before any photo is added. Their
   pictures are drawings kept in samples/ (made by scripts/make_samples.py);
   no real product is shown or named. Every record is marked as an example,
   and the page removes those once the first real figure is added.

   In:  { lang: "en" or "zh", today: "2026-11-26" }
   Out: [{ id, figure, details }], ready for the figure-writer */
(function () {
  "use strict";

  // The size of each drawing, as scripts/make_samples.py makes it.
  const PICTURES = {
    noir: [256, 592],
    aurora: [243, 468],
    conductor: [236, 458],
    vega: [192, 432],
    chibi: [195, 299],
    whale: [462, 289],
  };

  const SAMPLES = [
    {
      key: "noir",
      heightMm: 420,
      scale: "1/4",
      status: "owned",
      listPrice: { amount: 2480, currency: "CNY" },
      releaseDate: "2026-03",
      material: "PVC, ABS",
      en: { name: "Noir, Midnight Recital 1/4", character: "Noir", work: "Clockwork Opera", brand: "Atelier Nine" },
      zh: { name: "诺瓦 午夜独奏会 1/4", character: "诺瓦", work: "发条歌剧", brand: "九号工坊" },
    },
    {
      key: "aurora",
      heightMm: 245,
      scale: "1/7",
      status: "owned",
      listPrice: { amount: 19800, currency: "JPY" },
      releaseDate: "2025-08",
      material: "PVC, ABS",
      paid: { how: "bought", date: "2025-09", pricePaid: { amount: 16800, currency: "JPY" } },
      en: {
        name: "Aurora, Skyward Voyage Ver. 1/7",
        character: "Aurora",
        work: "Starfall Chronicle",
        brand: "Lumen Works",
        from: "Example Shop",
      },
      zh: { name: "晨曦 天空之旅Ver. 1/7", character: "晨曦", work: "星坠纪事", brand: "流明工坊", from: "示例商店" },
    },
    {
      key: "conductor",
      heightMm: 210,
      status: "owned",
      en: { name: "The Tin Conductor", character: "Tin Conductor", work: "Clockwork Opera", brand: "Atelier Nine" },
      zh: { name: "铁皮指挥家", character: "铁皮指挥家", work: "发条歌剧", brand: "九号工坊" },
    },
    {
      key: "vega",
      heightMm: 175,
      status: "preordered",
      listPrice: { amount: 6800, currency: "JPY" },
      releaseDate: "2027-02",
      en: {
        name: "Vega, Stage Series",
        character: "Vega",
        work: "Starfall Chronicle",
        brand: "Lumen Works",
        line: "Stage Series",
      },
      zh: { name: "织女 舞台系列", character: "织女", work: "星坠纪事", brand: "流明工坊", line: "舞台系列" },
    },
    {
      key: "chibi",
      heightMm: 100,
      status: "owned",
      listPrice: { amount: 129, currency: "CNY" },
      en: {
        name: "Chibi Aurora",
        character: "Aurora",
        work: "Starfall Chronicle",
        brand: "Pocket Friends",
        line: "Chibi",
      },
      zh: { name: "Q版晨曦", character: "晨曦", work: "星坠纪事", brand: "口袋伙伴", line: "Q版" },
    },
    {
      key: "whale",
      heightMm: 180,
      status: "owned",
      listPrice: { amount: 199, currency: "CNY" },
      en: {
        name: "Momo the Star Whale, big plush",
        character: "Momo",
        work: "Starfall Chronicle",
        brand: "Pocket Friends",
        line: "Plush",
      },
      zh: { name: "星鲸沫沫 大号毛绒玩偶", character: "沫沫", work: "星坠纪事", brand: "口袋伙伴", line: "毛绒玩偶" },
    },
  ];

  window.FigureTools.register({
    name: "sample-figures",
    description: "Hands out six made-up figures with drawn pictures, for trying the page in an empty cabinet.",
    run(input) {
      const lang = input && input.lang === "zh" ? "zh" : "en";
      const today = (input && input.today) || "";
      return SAMPLES.map((sample) => {
        const words = sample[lang];
        const size = PICTURES[sample.key];
        return {
          id: "sample-" + sample.key,
          figure: {
            name: words.name,
            character: words.character,
            work: words.work,
            brand: words.brand,
            line: words.line || "",
            scale: sample.scale || "",
            heightMm: sample.heightMm,
            material: sample.material || "",
            releaseDate: sample.releaseDate || "",
            listPrice: sample.listPrice || null,
            status: sample.status,
            images: [{ src: "samples/" + sample.key + ".svg", w: size[0], h: size[1], role: "cutout" }],
            addedAt: today,
            example: true,
          },
          details: sample.paid ? Object.assign({ from: words.from || "" }, sample.paid) : null,
        };
      });
    },
  });
})();
