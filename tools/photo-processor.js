/* Tool: photo-processor. Turns a picture file into pixels the other tools can
   work on, and turns finished pixels back into small files to store.
     load     a picture file (or the address of a stored picture) in; a canvas
              out, turned the right way up and no larger than needed
     pixels   a canvas in; its pixels out (all of it, or one region)
     compose  a canvas and a see-through mask in; the figure alone out,
              trimmed to its own edges
     encode   a canvas in; a compact picture file out
     bounds   a mask in; the box round what it keeps, with room to spare
     place    a cutout and where it sits in; a mask the size of its photo out
     stroke   a mask and a brush movement in; the mask erased or filled
              along it. In "match" mode the brush erases only what has the
              colour of the spot where the stroke started.
     silhouette  a cutout in; how wide it is and how wide its foot is, as
              shares of its height */
(function () {
  "use strict";

  const MAX_SIDE = 1600; // large enough for the close-up, small enough to store
  const SOLID = 12; // mask values below this count as empty when trimming

  function makeCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function sizeOf(picture) {
    return {
      width: picture.naturalWidth || picture.width || 0,
      height: picture.naturalHeight || picture.height || 0,
    };
  }

  function draw(picture, maxSide) {
    const size = sizeOf(picture);
    if (!size.width || !size.height) throw new Error("The picture is empty");
    const scale = Math.min(1, maxSide / Math.max(size.width, size.height));
    const width = Math.max(1, Math.round(size.width * scale));
    const height = Math.max(1, Math.round(size.height * scale));
    const canvas = makeCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(picture, 0, 0, width, height);
    return { canvas, width, height };
  }

  async function load(input) {
    const maxSide = input.maxSide || MAX_SIDE;
    if (input.file && typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(input.file, { imageOrientation: "from-image" });
        try {
          return draw(bitmap, maxSide);
        } finally {
          if (bitmap.close) bitmap.close();
        }
      } catch (error) {
        /* some picture types only open through an image element; try that next */
      }
    }
    const address = input.file ? URL.createObjectURL(input.file) : input.url;
    try {
      // Waiting for the load event, not for decode(): a page in the background
      // is told about a loaded picture, but its decode() is left waiting.
      const picture = new Image();
      await new Promise((resolve, reject) => {
        picture.onload = resolve;
        picture.onerror = () => reject(new Error("The picture could not be opened"));
        picture.src = address;
      });
      return draw(picture, maxSide);
    } finally {
      if (input.file) URL.revokeObjectURL(address);
    }
  }

  // With "opaque", see-through pixels are set on white, so the result can
  // serve as a plain photo.
  function pixels(input) {
    const canvas = input.canvas;
    const region = input.region || { x: 0, y: 0, width: canvas.width, height: canvas.height };
    const picture = canvas
      .getContext("2d", { willReadFrequently: true })
      .getImageData(region.x, region.y, region.width, region.height);
    if (input.opaque) {
      const data = picture.data;
      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a === 255) continue;
        const white = 255 - a;
        data[i] = (data[i] * a) / 255 + white;
        data[i + 1] = (data[i + 1] * a) / 255 + white;
        data[i + 2] = (data[i + 2] * a) / 255 + white;
        data[i + 3] = 255;
      }
    }
    return picture;
  }

  // The box round everything the mask keeps, widened by "room" (a share of
  // its larger side), or null when the mask keeps nothing.
  function bounds(input) {
    const alpha = input.alpha;
    const width = input.width;
    const height = input.height;
    let left = width;
    let top = height;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < height; y += 1) {
      const row = y * width;
      for (let x = 0; x < width; x += 1) {
        if (alpha[row + x] < SOLID) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
    }
    if (right < 0) return null;
    const room = Math.round(Math.max(right - left + 1, bottom - top + 1) * (input.room || 0));
    left = Math.max(0, left - room);
    top = Math.max(0, top - room);
    right = Math.min(width - 1, right + room);
    bottom = Math.min(height - 1, bottom + room);
    return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  }

  // A stored cutout back in its place: a mask the size of the photo it was
  // cut from, empty everywhere but where the cutout sits.
  function place(input) {
    const piece = pixels({ canvas: input.canvas });
    const alpha = new Uint8ClampedArray(input.width * input.height);
    for (let y = 0; y < piece.height; y += 1) {
      const py = y + input.y;
      if (py < 0 || py >= input.height) continue;
      for (let x = 0; x < piece.width; x += 1) {
        const px = x + input.x;
        if (px < 0 || px >= input.width) continue;
        alpha[py * input.width + px] = piece.data[(y * piece.width + x) * 4 + 3];
      }
    }
    return alpha;
  }

  // How different two colours look, from 0 (the same) to about 765.
  function colourGap(r1, g1, b1, r2, g2, b2) {
    const middle = (r1 + r2) / 2;
    const dr = r1 - r2;
    const dg = g1 - g2;
    const db = b1 - b2;
    return Math.sqrt((2 + middle / 256) * dr * dr + 4 * dg * dg + (2 + (255 - middle) / 256) * db * db);
  }

  // The colour of the photo under the brush at a spot: the middle value of
  // what the brush covers there, so that a speck of another colour right
  // under its centre does not decide.
  function colourAt(data, width, height, spot, radius) {
    const reds = [];
    const greens = [];
    const blues = [];
    const step = Math.max(1, Math.floor(radius / 8));
    for (let y = Math.round(spot.y - radius); y <= spot.y + radius; y += step) {
      if (y < 0 || y >= height) continue;
      for (let x = Math.round(spot.x - radius); x <= spot.x + radius; x += step) {
        if (x < 0 || x >= width) continue;
        if (Math.hypot(x - spot.x, y - spot.y) > radius) continue;
        const i = (y * width + x) * 4;
        reds.push(data[i]);
        greens.push(data[i + 1]);
        blues.push(data[i + 2]);
      }
    }
    if (!reds.length) return [0, 0, 0];
    const middle = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
    return [middle(reds), middle(greens), middle(blues)];
  }

  const MATCH = 90; // how far a colour may be from the starting spot's and still go

  // Moves a round, soft-edged brush along a line over the mask: "erase"
  // clears it, "restore" fills it, and "match" clears only the pixels whose
  // colour in the photo (input.photo) is like the colour under the brush
  // where the stroke started (input.start). Parts of the figure in other
  // colours are spared even when the brush runs over them; a part that has
  // the background's colour is not. "reach" above 1 takes more colours
  // along, below 1 fewer. Returns the box of pixels that may have changed,
  // so only that part needs redrawing.
  function stroke(input) {
    const alpha = input.alpha;
    const width = input.width;
    const height = input.height;
    const radius = Math.max(1, input.radius);
    const firm = radius * 0.65;
    const fill = input.mode === "restore";
    const match = input.mode === "match";
    const colours = match ? input.photo.data : null;
    const wanted = match ? colourAt(colours, width, height, input.start || input.from, radius) : null;
    const far = MATCH * (input.reach > 0 ? input.reach : 1);
    const near = far * 0.8; // up to here a colour goes entirely; beyond, less and less
    const from = input.from;
    const to = input.to || input.from;
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (radius / 3)));
    for (let n = 0; n <= steps; n += 1) {
      const cx = from.x + ((to.x - from.x) * n) / steps;
      const cy = from.y + ((to.y - from.y) * n) / steps;
      const x0 = Math.max(0, Math.floor(cx - radius));
      const x1 = Math.min(width - 1, Math.ceil(cx + radius));
      const y0 = Math.max(0, Math.floor(cy - radius));
      const y1 = Math.min(height - 1, Math.ceil(cy + radius));
      for (let y = y0; y <= y1; y += 1) {
        for (let x = x0; x <= x1; x += 1) {
          const distance = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (distance >= radius) continue;
          let strength = distance <= firm ? 1 : (radius - distance) / (radius - firm);
          const i = y * width + x;
          if (match) {
            const gap = colourGap(colours[i * 4], colours[i * 4 + 1], colours[i * 4 + 2], wanted[0], wanted[1], wanted[2]);
            if (gap >= far) continue;
            if (gap > near) strength *= (far - gap) / (far - near);
          }
          if (fill) {
            const filled = 255 * strength;
            if (alpha[i] < filled) alpha[i] = filled;
          } else {
            const kept = 255 * (1 - strength);
            if (alpha[i] > kept) alpha[i] = kept;
          }
        }
      }
    }
    const left = Math.max(0, Math.floor(Math.min(from.x, to.x) - radius));
    const top = Math.max(0, Math.floor(Math.min(from.y, to.y) - radius));
    const right = Math.min(width - 1, Math.ceil(Math.max(from.x, to.x) + radius));
    const bottom = Math.min(height - 1, Math.ceil(Math.max(from.y, to.y) + radius));
    return { x: left, y: top, width: Math.max(0, right - left + 1), height: Math.max(0, bottom - top + 1) };
  }

  // Keeps only what the mask marks as the figure, and trims the empty margin
  // so the picture's height is the figure's height.
  function compose(input) {
    const source = pixels(input);
    const width = source.width;
    const height = source.height;
    const alpha = input.alpha;
    if (!alpha || alpha.length !== width * height) throw new Error("The mask does not fit the picture");

    let left = width;
    let top = height;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < height; y += 1) {
      const row = y * width;
      for (let x = 0; x < width; x += 1) {
        if (alpha[row + x] < SOLID) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
    }
    if (right < 0) return null;

    const cutWidth = right - left + 1;
    const cutHeight = bottom - top + 1;
    const canvas = makeCanvas(cutWidth, cutHeight);
    const context = canvas.getContext("2d");
    const cut = context.createImageData(cutWidth, cutHeight);
    const from = source.data;
    const to = cut.data;
    for (let y = 0; y < cutHeight; y += 1) {
      let s = (y + top) * width + left;
      let d = y * cutWidth * 4;
      for (let x = 0; x < cutWidth; x += 1, s += 1, d += 4) {
        const value = (alpha[s] * from[s * 4 + 3]) / 255;
        if (value < 1) continue;
        to[d] = from[s * 4];
        to[d + 1] = from[s * 4 + 1];
        to[d + 2] = from[s * 4 + 2];
        to[d + 3] = value;
      }
    }
    context.putImageData(cut, 0, 0);
    return {
      canvas,
      width: cutWidth,
      height: cutHeight,
      box: { x: left, y: top, width: cutWidth, height: cutHeight },
    };
  }

  function toBlob(canvas, type, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }

  // "cutout" keeps the see-through background; "photo" is flattened on white.
  async function encode(input) {
    const canvas = input.canvas;
    let blob = null;
    if (input.kind === "cutout") {
      blob = await toBlob(canvas, "image/webp", 0.92);
      if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/png");
    } else {
      const flat = makeCanvas(canvas.width, canvas.height);
      const context = flat.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, flat.width, flat.height);
      context.drawImage(canvas, 0, 0);
      blob = await toBlob(flat, "image/jpeg", 0.86);
    }
    if (!blob) throw new Error("The picture could not be saved in a compact form");
    return { blob, width: canvas.width, height: canvas.height };
  }

  // The outline of a cutout, as shares of its height: how wide it is, and how
  // wide its foot is (the widest stretch, from the first kept pixel of a row
  // to the last, within its lowest eighth). Null when the picture has no
  // see-through part, or nothing in it is kept.
  function silhouette(input) {
    const picture = pixels({ canvas: input.canvas });
    const data = picture.data;
    const width = picture.width;
    const height = picture.height;
    const firsts = new Int32Array(height).fill(-1);
    const lasts = new Int32Array(height).fill(-1);
    let top = -1;
    let bottom = -1;
    let left = width;
    let right = -1;
    let clear = false;
    for (let y = 0; y < height; y += 1) {
      const row = y * width * 4 + 3;
      for (let x = 0; x < width; x += 1) {
        if (data[row + x * 4] <= 128) {
          clear = true;
          continue;
        }
        if (firsts[y] < 0) firsts[y] = x;
        lasts[y] = x;
      }
      if (firsts[y] < 0) continue;
      if (top < 0) top = y;
      bottom = y;
      if (firsts[y] < left) left = firsts[y];
      if (lasts[y] > right) right = lasts[y];
    }
    if (!clear || top < 0) return null;
    const tall = bottom - top + 1;
    let foot = 0;
    for (let y = bottom - Math.max(1, Math.round(tall / 8)) + 1; y <= bottom; y += 1) {
      if (firsts[y] >= 0) foot = Math.max(foot, lasts[y] - firsts[y] + 1);
    }
    return { aspect: (right - left + 1) / tall, base: foot / tall };
  }

  window.FigureTools.register({
    name: "photo-processor",
    description:
      "Opens a picture file as pixels, cuts a figure out along a mask, edits the mask with a brush, measures a cutout's outline, and saves pictures as compact files.",
    run(input) {
      if (input.action === "silhouette") return silhouette(input);
      if (input.action === "load") return load(input);
      if (input.action === "pixels") return pixels(input);
      if (input.action === "compose") return compose(input);
      if (input.action === "encode") return encode(input);
      if (input.action === "bounds") return bounds(input);
      if (input.action === "place") return place(input);
      if (input.action === "stroke") return stroke(input);
      throw new Error("photo-processor has no action " + input.action);
    },
  });
})();
