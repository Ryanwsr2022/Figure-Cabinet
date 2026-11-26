/* Tool: backup. Turns a collection into one file and back again. It touches
   neither the page nor the storage: whoever calls it gathers what goes in and
   stores what comes out.

     pack    figures, details, settings and picture files in; one file out
     unpack  a file in; clean records and picture files out

   The file is JSON, laid out like the storage itself, so that it can be read
   and mended by hand:
     { "format": "figure-cabinet-backup", "version": 1, "madeAt": "...",
       "figures":  { "<id>": { the figure's record } },
       "private":  { "<id>": { the owner's details } },
       "settings": { "value": { rates, ratesDate, assumed } },
       "pictures": { "<picture id>": { "type": "image/webp", "data": "base64" } } }
   Every record passes through the shared contract on the way in and on the
   way out, so a file from elsewhere can add nothing the page does not know.
   A file that cannot be used fails with a short code: unreadable (not JSON),
   not_backup (not one of these files) or newer (made by a later version). */
(function () {
  "use strict";

  const { figureDoc, detailsDoc, valueSettingsDoc } = window.FigureContract;
  const FORMAT = "figure-cabinet-backup";
  const VERSION = 1;
  const ID = /^[A-Za-z0-9_\-.~:@+]{1,120}$/; // what the writer accepts as a figure's id
  const PICTURE_TYPES = ["image/webp", "image/png", "image/jpeg"];

  function problem(code) {
    const error = new Error("backup: " + code);
    error.code = code;
    return error;
  }

  const plain = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});

  // A file's bytes as base64 text. The browser does this fastest itself.
  function base64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const address = String(reader.result);
        resolve(address.slice(address.indexOf(",") + 1));
      };
      reader.onerror = () => reject(reader.error || new Error("The picture could not be read"));
      reader.readAsDataURL(blob);
    });
  }

  // What kind of picture a file is: what it says, or else what its first
  // bytes show. "" when it is none of the three kinds the page stores.
  async function kindOf(blob) {
    if (PICTURE_TYPES.includes(blob.type)) return blob.type;
    const first = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    const starts = (...values) => values.every((value, index) => first[index] === value);
    if (starts(0x89, 0x50, 0x4e, 0x47)) return "image/png";
    if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
    if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...first.slice(8, 12)) === "WEBP") {
      return "image/webp";
    }
    return "";
  }

  function bytes(text) {
    const binary = window.atob(text);
    const out = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) out[index] = binary.charCodeAt(index);
    return out;
  }

  // The file is put together piece by piece, each picture on a line of its
  // own, so that a large collection never has to exist as one long string.
  async function pack(input) {
    const details = input.details && typeof input.details.get === "function" ? input.details : new Map();
    const stored = input.pictures && typeof input.pictures.get === "function" ? input.pictures : new Map();
    const figures = {};
    const hidden = {};
    const wanted = []; // the ids of the pictures to put in, each once
    for (const figure of input.figures || []) {
      const id = figure && typeof figure.id === "string" ? figure.id : "";
      const record = ID.test(id) ? figureDoc(figure) : null;
      if (!record) continue;
      figures[id] = record;
      const mine = detailsDoc(details.get(id));
      if (mine) hidden[id] = mine;
      for (const picture of record.images || []) {
        if (picture.id && stored.get(picture.id) instanceof Blob && !wanted.includes(picture.id)) {
          wanted.push(picture.id);
        }
      }
    }
    const settings = input.settings ? valueSettingsDoc(input.settings) : {};
    const head = JSON.stringify(
      {
        format: FORMAT,
        version: VERSION,
        madeAt: new Date(typeof input.now === "number" ? input.now : Date.now()).toISOString(),
        figures,
        private: hidden,
        settings: Object.keys(settings).length ? { value: settings } : {},
      },
      null,
      1
    );
    const parts = [head.slice(0, head.lastIndexOf("}")).trimEnd(), ',\n "pictures": {'];
    for (let index = 0; index < wanted.length; index += 1) {
      const blob = stored.get(wanted[index]);
      const type = await kindOf(blob);
      parts.push(
        (index ? ",\n  " : "\n  ") + JSON.stringify(wanted[index]) + ': {"type": ' + JSON.stringify(type) + ', "data": "',
        await base64(blob),
        '"}'
      );
    }
    parts.push("\n }\n}\n");
    return {
      blob: new Blob(parts, { type: "application/json" }),
      figures: Object.keys(figures).length,
      pictures: wanted.length,
    };
  }

  async function unpack(input) {
    let raw = null;
    try {
      raw = JSON.parse(typeof input.text === "string" ? input.text : await input.file.text());
    } catch (error) {
      throw problem("unreadable");
    }
    if (!raw || typeof raw !== "object" || raw.format !== FORMAT) throw problem("not_backup");
    if (!Number.isInteger(raw.version) || raw.version < 1) throw problem("not_backup");
    if (raw.version > VERSION) throw problem("newer");

    const kept = plain(raw.pictures);
    const hidden = plain(raw.private);
    const figures = [];
    const pictures = new Map();
    let lost = 0; // pictures a record points at that the file does not hold
    for (const id of Object.keys(plain(raw.figures))) {
      const record = ID.test(id) ? figureDoc(raw.figures[id]) : null;
      if (!record) continue;
      figures.push({ id, figure: record, details: detailsDoc(hidden[id]) });
      for (const picture of record.images || []) {
        if (!picture.id || pictures.has(picture.id)) continue;
        const entry = Object.prototype.hasOwnProperty.call(kept, picture.id) ? kept[picture.id] : null;
        let blob = null;
        if (entry && typeof entry.data === "string" && PICTURE_TYPES.includes(entry.type)) {
          try {
            blob = new Blob([bytes(entry.data)], { type: entry.type });
          } catch (error) {
            blob = null; // not base64 after all
          }
        }
        if (blob && blob.size) pictures.set(picture.id, blob);
        else lost += 1;
      }
    }
    const settings = valueSettingsDoc(plain(raw.settings).value);
    return {
      madeAt: typeof raw.madeAt === "string" && /^\d{4}-\d{2}-\d{2}T/.test(raw.madeAt) ? raw.madeAt.slice(0, 30) : "",
      figures,
      pictures,
      lost,
      settings: Object.keys(settings).length ? settings : null,
    };
  }

  window.FigureTools.register({
    name: "backup",
    description: "Packs a collection and its pictures into one backup file, and reads such a file back.",
    run(input) {
      if (input && input.action === "pack") return pack(input);
      if (input && input.action === "unpack") return unpack(input);
      throw new Error("backup has no action " + (input && input.action));
    },
  });
})();
