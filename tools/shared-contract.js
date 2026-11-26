/* Tool 0: the shared contract. It defines what a figure record looks like, so
   every other tool reads and writes the same fields in the same way. Records
   come from a shared database, so every field is checked before it is used,
   and every record is built here before it is saved. */
(function () {
  "use strict";

  const BANDS = Object.freeze([
    Object.freeze({ key: "mini", min: 0, max: 120 }),
    Object.freeze({ key: "small", min: 120, max: 200 }),
    Object.freeze({ key: "medium", min: 200, max: 300 }),
    Object.freeze({ key: "large", min: 300, max: Infinity }),
    Object.freeze({ key: "unknown", min: null, max: null }),
  ]);
  const STATUSES = Object.freeze(["owned", "preordered", "wishlist"]);
  const HOW = Object.freeze(["bought", "gift"]);
  // What a picture is: the figure cut out of a photo, the photo it was cut
  // from, or (no role) any other picture, such as one from a selling page.
  const ROLES = Object.freeze(["cutout", "photo"]);
  const MAX_IMAGES = 12;

  function text(value, max) {
    if (typeof value !== "string" && typeof value !== "number") return "";
    return String(value).trim().slice(0, max || 300);
  }

  function positive(value) {
    const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
    return typeof number === "number" && Number.isFinite(number) && number > 0 ? number : null;
  }

  function money(value) {
    if (!value || typeof value !== "object") return null;
    const amount = positive(value.amount);
    if (amount === null) return null;
    const currency = text(value.currency, 10).toUpperCase();
    return { amount, currency: /^[A-Z]{3}$/.test(currency) ? currency : "" };
  }

  function webUrl(value) {
    const raw = text(value, 2000);
    return /^https?:\/\//i.test(raw) ? raw : "";
  }

  function whole(value) {
    return Number.isInteger(value) && value >= 0 ? value : null;
  }

  // A picture is either a stored file (id) or a file published next to the
  // page (src). Anything else is dropped. Where a stored file can be shown
  // depends on where the page keeps its things, so the storage switch says. A cutout also records where
  // its top-left corner sits in the photo it was cut from (x, y), so that it
  // can be touched up later.
  function image(value) {
    if (!value || typeof value !== "object") return null;
    let id = "";
    let src = "";
    if (typeof value.id === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value.id)) {
      id = value.id;
    } else if (
      typeof value.src === "string" &&
      /^[A-Za-z0-9_\-./]+$/.test(value.src) &&
      !value.src.startsWith("/") &&
      !value.src.includes("..")
    ) {
      src = value.src;
    }
    if (!id && !src) return null;
    const role = ROLES.includes(value.role) ? value.role : "";
    return {
      url: id ? window.FigureStorage.pictureUrl(id) : src,
      w: positive(value.w),
      h: positive(value.h),
      role,
      cutout: role === "cutout",
      x: whole(value.x),
      y: whole(value.y),
      id,
      src,
    };
  }

  function normalizeFigure(id, raw) {
    const data = raw && typeof raw === "object" ? raw : {};
    return {
      id: String(id),
      name: text(data.name) || String(id),
      nameOriginal: text(data.nameOriginal),
      character: text(data.character, 120),
      work: text(data.work, 120),
      brand: text(data.brand, 120),
      line: text(data.line, 120),
      scale: text(data.scale, 20),
      heightMm: positive(data.heightMm),
      widthMm: positive(data.widthMm),
      depthMm: positive(data.depthMm),
      material: text(data.material, 120),
      sculptor: text(data.sculptor, 120),
      releaseDate: text(data.releaseDate, 20),
      listPrice: money(data.listPrice),
      jan: text(data.jan, 20),
      status: STATUSES.includes(data.status) ? data.status : "owned",
      images: Array.isArray(data.images)
        ? data.images.map(image).filter(Boolean).slice(0, MAX_IMAGES)
        : [],
      sourceUrl: webUrl(data.sourceUrl),
      sourceName: text(data.sourceName, 80),
      addedAt: text(data.addedAt, 30),
      updatedAt: text(data.updatedAt, 30),
      example: data.example === true,
    };
  }

  function normalizeDetails(raw) {
    const data = raw && typeof raw === "object" ? raw : {};
    return {
      how: HOW.includes(data.how) ? data.how : "",
      date: text(data.date, 20),
      from: text(data.from, 120),
      pricePaid: money(data.pricePaid),
      notes: text(data.notes, 2000),
    };
  }

  // What the value estimate needs besides the figures: how much one unit of
  // each currency is worth in yuan, the day those rates were looked up, and
  // the amount to count for a figure that has no price.
  function normalizeValueSettings(raw) {
    const data = raw && typeof raw === "object" ? raw : {};
    const rates = {};
    if (data.rates && typeof data.rates === "object") {
      for (const code of Object.keys(data.rates)) {
        const rate = positive(data.rates[code]);
        if (/^[A-Z]{3}$/.test(code) && rate !== null) rates[code] = rate;
      }
    }
    return { rates, ratesDate: text(data.ratesDate, 20), assumed: positive(data.assumed) };
  }

  // Leaves out everything that is empty, so saved records stay small.
  function compact(record) {
    const out = {};
    for (const key of Object.keys(record)) {
      const value = record[key];
      if (value === "" || value === null || value === undefined || value === false) continue;
      if (Array.isArray(value) && !value.length) continue;
      out[key] = value;
    }
    return out;
  }

  // The record to save for a figure. Returns null when there is no name,
  // because a figure without one cannot be found again.
  function figureDoc(input) {
    const data = input && typeof input === "object" ? input : {};
    if (!text(data.name)) return null;
    const figure = normalizeFigure("", data);
    return compact({
      name: figure.name,
      nameOriginal: figure.nameOriginal,
      character: figure.character,
      work: figure.work,
      brand: figure.brand,
      line: figure.line,
      scale: figure.scale,
      heightMm: figure.heightMm,
      widthMm: figure.widthMm,
      depthMm: figure.depthMm,
      material: figure.material,
      sculptor: figure.sculptor,
      releaseDate: figure.releaseDate,
      listPrice: figure.listPrice,
      jan: figure.jan,
      status: figure.status,
      images: figure.images.map((picture) =>
        compact({
          id: picture.id,
          src: picture.src,
          w: picture.w,
          h: picture.h,
          role: picture.role,
          x: picture.x,
          y: picture.y,
        })
      ),
      sourceUrl: figure.sourceUrl,
      sourceName: figure.sourceName,
      addedAt: figure.addedAt,
      updatedAt: figure.updatedAt,
      example: figure.example,
    });
  }

  // The private record to save, or null when there is nothing to keep.
  function detailsDoc(input) {
    const record = compact(normalizeDetails(input));
    return Object.keys(record).length ? record : null;
  }

  // The settings record to save for the value estimate. A date is kept only
  // with rates to go with it. With nothing in it the record is empty, and the
  // page goes back to the rates it came with.
  function valueSettingsDoc(input) {
    const settings = normalizeValueSettings(input);
    const record = compact({ assumed: settings.assumed });
    if (Object.keys(settings.rates).length) {
      record.rates = settings.rates;
      if (settings.ratesDate) record.ratesDate = settings.ratesDate;
    }
    return record;
  }

  // A new record's id: when it was made, plus a few random letters.
  function makeId(now) {
    const letters = "abcdefghijkmnpqrstuvwxyz23456789";
    const random = new Uint8Array(5);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(random);
    } else {
      for (let index = 0; index < random.length; index += 1) {
        random[index] = Math.floor(Math.random() * 256);
      }
    }
    let tail = "";
    for (const value of random) tail += letters[value % letters.length];
    const stamp = Math.floor(typeof now === "number" ? now : Date.now()).toString(36);
    return "f-" + stamp + "-" + tail;
  }

  function bandOf(heightMm) {
    if (heightMm === null || heightMm === undefined) return "unknown";
    if (heightMm <= 120) return "mini";
    if (heightMm <= 200) return "small";
    if (heightMm <= 300) return "medium";
    return "large";
  }

  window.FigureContract = Object.freeze({
    BANDS,
    STATUSES,
    HOW,
    ROLES,
    MAX_IMAGES,
    normalizeFigure,
    normalizeDetails,
    normalizeValueSettings,
    figureDoc,
    detailsDoc,
    valueSettingsDoc,
    makeId,
    bandOf,
  });

  window.FigureTools.register({
    name: "shared-contract",
    description: "Checks a raw record and returns a clean figure with every field in a known shape.",
    run(input) {
      return normalizeFigure(input.id, input.data);
    },
  });
})();
