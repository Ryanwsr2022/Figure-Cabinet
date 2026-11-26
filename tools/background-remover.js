/* Tool: background-remover. A photo's pixels in; a see-through mask out that
   keeps the figure and drops everything behind it.

   It finds the figure in up to three ways:
     own       the picture already has a see-through background, so keep it
     backdrop  learn the backdrop's colour from the picture's edges and keep
               what differs from it. Exact on plain shop backdrops, down to
               thin parts, but it cannot tell white cloth from a white
               backdrop, and it gives up on busy rooms.
     model     a small vision model that runs in this browser. It knows what
               a figure is, on any background, but its view is coarse and it
               loses thin parts.
   On a plain backdrop the two are joined ("both"): colour gives the outline,
   the model fills in what colour could not tell apart. On a busy background
   the model works alone, and takes a second, closer look at the part of the
   photo the figure is in. The rough mask is then sharpened against the
   full-size photo so its edge follows the figure's real outline.

   What the model alone cannot do: it gives the figure's outer outline only.
   Scenery seen through the figure (inside a ring, between limbs) stays, and
   so does a reflection under the base. Looking at small parts up close to
   find such gaps was tried: it found them, but it also cut away parts of the
   figure that share the scene's colours (blue hair against a night sky).
   So was removing a whole area from one tap, by spreading from the tapped
   point to everything of like colour: on a photo it runs through soft edges
   into the figure. What is left to a person is done with brushes instead
   (see cutout-editor), which only ever change what is under the brush.

   The caller can ask for one way only with input.engine: "backdrop" leaves
   the model out, "model" uses the model alone even on a plain backdrop.
   input.loosen above 1 makes the colour way count more colours as backdrop,
   for a backdrop with a faint pattern or decoration on it. input.fill (0 to
   1, normally 0.7) is how certain the model must be before it fills in what
   colour dropped: lower brings back more backdrop-coloured parts of the
   figure, and with them more of the gaps that show the backdrop.

   Result: { ok, alpha, width, height, engine, coverage } or, when no figure
   could be told apart, { ok: false, engine, reason }. Either carries
   modelError: why the model could not run, or "" when it ran. */
(function () {
  "use strict";

  // The model's files, or null when they are not published with the page.
  // The model is U2-Net-P (Apache-2.0), in the copy the rembg project
  // publishes. It runs on ONNX Runtime Web (MIT): the runtime's script comes
  // from a public library host, pinned to one release and checked against its
  // hash; its engine file and the model are published with the page. The
  // page's hosting serves text but not raw model files, so the model is
  // published as text (base64) and turned back into bytes here.
  const MODEL = {
    runtime: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.3/dist/ort.wasm.min.js",
    runtimeHash: "sha256-ZUQ16tLYI+VtWJPsU75J9t236CcJZWGq5jUBBxRwzyM=",
    wasmDir: "vendor/runtime/",
    file: "vendor/model/u2netp.onnx.txt",
    bytes: 4574861,
    size: 320,
  };

  // Lets the page draw (its "Cutting out…" line) before a heavy step starts.
  // It waits for the next frame when the page is on screen, and never longer
  // than a moment: timers are not used, because a page in the background has
  // its timers held back for up to a minute.
  function breathe() {
    return new Promise((resolve) => {
      const started = performance.now();
      let framed = false;
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          framed = true;
        });
      }
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        if (framed || performance.now() - started > 60) {
          channel.port1.close();
          resolve();
        } else {
          channel.port2.postMessage(0);
        }
      };
      channel.port2.postMessage(0);
    });
  }
  const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
  function smoothstep(low, high, value) {
    const t = clamp01((value - low) / (high - low));
    return t * t * (3 - 2 * t);
  }

  /* ---------- resizing ---------- */

  // A region of the picture in (the whole picture when no region is given),
  // RGB values (0..1) out at a smaller size. Every source pixel is averaged
  // into its cell; see-through pixels count as white.
  function shrink(image, dw, dh, region) {
    const data = image.data;
    const stride = image.width;
    const left = region ? region.x : 0;
    const top = region ? region.y : 0;
    const sw = region ? region.width : image.width;
    const sh = region ? region.height : image.height;
    const out = new Float32Array(dw * dh * 3);
    if (dw > sw || dh > sh) {
      for (let y = 0; y < dh; y += 1) {
        const sy = top + Math.min(sh - 1, Math.floor(((y + 0.5) * sh) / dh));
        for (let x = 0; x < dw; x += 1) {
          const sx = left + Math.min(sw - 1, Math.floor(((x + 0.5) * sw) / dw));
          const s = (sy * stride + sx) * 4;
          const a = data[s + 3] / 255;
          const d = (y * dw + x) * 3;
          out[d] = (data[s] * a + 255 * (1 - a)) / 255;
          out[d + 1] = (data[s + 1] * a + 255 * (1 - a)) / 255;
          out[d + 2] = (data[s + 2] * a + 255 * (1 - a)) / 255;
        }
      }
      return out;
    }
    const count = new Uint32Array(dw * dh);
    const column = new Uint32Array(sw);
    for (let x = 0; x < sw; x += 1) column[x] = Math.min(dw - 1, Math.floor((x * dw) / sw));
    for (let y = 0; y < sh; y += 1) {
      const rowStart = Math.min(dh - 1, Math.floor((y * dh) / sh)) * dw;
      let s = ((y + top) * stride + left) * 4;
      for (let x = 0; x < sw; x += 1, s += 4) {
        const cell = rowStart + column[x];
        const d = cell * 3;
        const a = data[s + 3];
        if (a === 255) {
          out[d] += data[s];
          out[d + 1] += data[s + 1];
          out[d + 2] += data[s + 2];
        } else {
          const white = 255 - a;
          out[d] += (data[s] * a) / 255 + white;
          out[d + 1] += (data[s + 1] * a) / 255 + white;
          out[d + 2] += (data[s + 2] * a) / 255 + white;
        }
        count[cell] += 1;
      }
    }
    for (let cell = 0; cell < count.length; cell += 1) {
      const scale = 1 / (255 * (count[cell] || 1));
      out[cell * 3] *= scale;
      out[cell * 3 + 1] *= scale;
      out[cell * 3 + 2] *= scale;
    }
    return out;
  }

  // One channel in, the same channel out at another size, blended smoothly.
  function resample(src, sw, sh, dw, dh) {
    const out = new Float32Array(dw * dh);
    const x0 = new Uint32Array(dw);
    const x1 = new Uint32Array(dw);
    const wx = new Float32Array(dw);
    for (let x = 0; x < dw; x += 1) {
      const fx = Math.min(sw - 1, Math.max(0, ((x + 0.5) * sw) / dw - 0.5));
      x0[x] = Math.floor(fx);
      x1[x] = Math.min(sw - 1, x0[x] + 1);
      wx[x] = fx - x0[x];
    }
    for (let y = 0; y < dh; y += 1) {
      const fy = Math.min(sh - 1, Math.max(0, ((y + 0.5) * sh) / dh - 0.5));
      const y0 = Math.floor(fy);
      const y1 = Math.min(sh - 1, y0 + 1);
      const wy = fy - y0;
      const rowA = y0 * sw;
      const rowB = y1 * sw;
      const rowOut = y * dw;
      for (let x = 0; x < dw; x += 1) {
        const top = src[rowA + x0[x]] + (src[rowA + x1[x]] - src[rowA + x0[x]]) * wx[x];
        const bottom = src[rowB + x0[x]] + (src[rowB + x1[x]] - src[rowB + x0[x]]) * wx[x];
        out[rowOut + x] = top + (bottom - top) * wy;
      }
    }
    return out;
  }

  // The mean of each pixel's square neighbourhood of the given radius.
  function boxMean(src, w, h, r) {
    const tmp = new Float32Array(w * h);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      let sum = 0;
      for (let x = 0; x <= Math.min(r, w - 1); x += 1) sum += src[row + x];
      for (let x = 0; x < w; x += 1) {
        const low = Math.max(0, x - r);
        const high = Math.min(w - 1, x + r);
        tmp[row + x] = sum / (high - low + 1);
        if (x + r + 1 < w) sum += src[row + x + r + 1];
        if (x - r >= 0) sum -= src[row + x - r];
      }
    }
    for (let x = 0; x < w; x += 1) {
      let sum = 0;
      for (let y = 0; y <= Math.min(r, h - 1); y += 1) sum += tmp[y * w + x];
      for (let y = 0; y < h; y += 1) {
        const low = Math.max(0, y - r);
        const high = Math.min(h - 1, y + r);
        out[y * w + x] = sum / (high - low + 1);
        if (y + r + 1 < h) sum += tmp[(y + r + 1) * w + x];
        if (y - r >= 0) sum -= tmp[(y - r) * w + x];
      }
    }
    return out;
  }

  /* ---------- own: the picture is already cut out ---------- */

  function byOwnAlpha(image) {
    const { data, width, height } = image;
    const total = width * height;
    let clear = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 128) clear += 1;
    if (clear < total * 0.03) return null;
    let edge = 0;
    let edgeClear = 0;
    const check = (x, y) => {
      edge += 1;
      if (data[(y * width + x) * 4 + 3] < 128) edgeClear += 1;
    };
    for (let x = 0; x < width; x += 1) {
      check(x, 0);
      check(x, height - 1);
    }
    for (let y = 0; y < height; y += 1) {
      check(0, y);
      check(width - 1, y);
    }
    if (edgeClear < edge * 0.25) return null;
    const alpha = new Uint8ClampedArray(total);
    for (let i = 0; i < total; i += 1) alpha[i] = data[i * 4 + 3];
    return alpha;
  }

  /* ---------- model: a small vision model in the browser ---------- */

  let sessionPromise = null;

  function loadScript(address, hash) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.integrity = hash;
      script.crossOrigin = "anonymous";
      script.src = address;
      script.onload = resolve;
      script.onerror = () => reject(new Error("The model's runtime did not load"));
      document.head.appendChild(script);
    });
  }

  async function fetchModel() {
    const response = await fetch(MODEL.file);
    if (!response.ok) throw new Error("The model file is missing: " + response.status);
    const packed = atob((await response.text()).trim());
    if (packed.length !== MODEL.bytes) throw new Error("The model file arrived incomplete");
    const bytes = new Uint8Array(packed.length);
    for (let i = 0; i < packed.length; i += 1) bytes[i] = packed.charCodeAt(i);
    return bytes;
  }

  function getSession() {
    if (!sessionPromise) {
      sessionPromise = (async () => {
        // The model first: if it is missing there is no point loading the runtime.
        const bytes = await fetchModel();
        if (!window.ort) await loadScript(MODEL.runtime, MODEL.runtimeHash);
        const ort = window.ort;
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.wasmPaths = new URL(MODEL.wasmDir, document.baseURI).href;
        return ort.InferenceSession.create(bytes, {
          executionProviders: ["wasm"],
          graphOptimizationLevel: "all",
        });
      })();
      sessionPromise.catch(() => {
        sessionPromise = null;
      });
    }
    return sessionPromise;
  }

  // One look by the model at a region of the photo: how strongly each cell
  // of its square view stands out, or null when nothing does.
  async function look(session, image, region) {
    const size = MODEL.size;
    const cells = size * size;
    const small = shrink(image, size, size, region);
    let peak = 0;
    for (let i = 0; i < small.length; i += 1) if (small[i] > peak) peak = small[i];
    if (!peak) peak = 1;
    const input = new Float32Array(cells * 3);
    for (let i = 0; i < cells; i += 1) {
      input[i] = (small[i * 3] / peak - 0.485) / 0.229;
      input[cells + i] = (small[i * 3 + 1] / peak - 0.456) / 0.224;
      input[cells * 2 + i] = (small[i * 3 + 2] / peak - 0.406) / 0.225;
    }
    const feeds = {};
    feeds[session.inputNames[0]] = new window.ort.Tensor("float32", input, [1, 3, size, size]);
    const results = await session.run(feeds);
    const raw = results[session.outputNames[0]].data;
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < cells; i += 1) {
      if (raw[i] < low) low = raw[i];
      if (raw[i] > high) high = raw[i];
    }
    const mask = new Float32Array(cells);
    const span = high - low;
    // A flat answer means the model saw nothing that stands out.
    if (span < 0.2) return null;
    for (let i = 0; i < cells; i += 1) mask[i] = (raw[i] - low) / span;
    return mask;
  }

  // The figure's outline: one look at the whole photo, then a closer look at
  // the part of the photo the figure is in.
  async function outline(session, image) {
    const size = MODEL.size;
    const first = await look(session, image, null);
    if (!first) return { ok: false, reason: "empty" };
    const whole = { ok: true, mask: first, mw: size, mh: size };

    // Where the figure is, with some room round it.
    let left = size;
    let top = size;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (first[y * size + x] < 0.5) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
    }
    if (right < 0) return { ok: false, reason: "empty" };
    const room = 0.12;
    const spanX = right - left + 1;
    const spanY = bottom - top + 1;
    const x0 = Math.max(0, Math.floor(((left - spanX * room) / size) * image.width));
    const y0 = Math.max(0, Math.floor(((top - spanY * room) / size) * image.height));
    const x1 = Math.min(image.width, Math.ceil(((right + 1 + spanX * room) / size) * image.width));
    const y1 = Math.min(image.height, Math.ceil(((bottom + 1 + spanY * room) / size) * image.height));
    const region = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
    // A figure that already fills the photo gains nothing from a closer look.
    if (region.width * region.height > 0.72 * image.width * image.height) return whole;
    if (region.width < 16 || region.height < 16) return whole;

    const second = await look(session, image, region);
    if (!second) return whole;
    // The closer look, set back into a mask of the whole photo.
    const mw = Math.min(768, Math.round((size * image.width) / region.width));
    const mh = Math.min(768, Math.round((size * image.height) / region.height));
    const mask = new Float32Array(mw * mh);
    const gx0 = (region.x / image.width) * mw;
    const gy0 = (region.y / image.height) * mh;
    const gw = (region.width / image.width) * mw;
    const gh = (region.height / image.height) * mh;
    for (let y = Math.max(0, Math.floor(gy0)); y < Math.min(mh, Math.ceil(gy0 + gh)); y += 1) {
      const fy = Math.min(size - 1, Math.max(0, ((y + 0.5 - gy0) / gh) * size - 0.5));
      const ya = Math.floor(fy);
      const yb = Math.min(size - 1, ya + 1);
      const wy = fy - ya;
      for (let x = Math.max(0, Math.floor(gx0)); x < Math.min(mw, Math.ceil(gx0 + gw)); x += 1) {
        const fx = Math.min(size - 1, Math.max(0, ((x + 0.5 - gx0) / gw) * size - 0.5));
        const xa = Math.floor(fx);
        const xb = Math.min(size - 1, xa + 1);
        const wx = fx - xa;
        const upper = second[ya * size + xa] + (second[ya * size + xb] - second[ya * size + xa]) * wx;
        const lower = second[yb * size + xa] + (second[yb * size + xb] - second[yb * size + xa]) * wx;
        mask[y * mw + x] = upper + (lower - upper) * wy;
      }
    }
    return { ok: true, mask, mw, mh };
  }

  async function byModel(image, onStage) {
    onStage("model");
    const session = await getSession();
    onStage("cutting");
    await breathe();
    return outline(session, image);
  }

  /* ---------- backdrop: learn the backdrop from the picture's edges ---------- */

  // sRGB (0..1) to OKLab, scaled so that a difference of 1 is barely visible.
  function toLab(rgb, count) {
    const lab = new Float32Array(count * 3);
    const linear = (value) =>
      value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    for (let i = 0; i < count; i += 1) {
      const r = linear(rgb[i * 3]);
      const g = linear(rgb[i * 3 + 1]);
      const b = linear(rgb[i * 3 + 2]);
      const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
      const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
      const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      lab[i * 3] = 100 * (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s);
      lab[i * 3 + 1] = 100 * (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s);
      lab[i * 3 + 2] = 100 * (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s);
    }
    return lab;
  }

  // Solves a small set of linear equations (matrix is changed in place).
  function solve(matrix, vector, size) {
    for (let col = 0; col < size; col += 1) {
      let pivot = col;
      for (let row = col + 1; row < size; row += 1) {
        if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row;
      }
      if (Math.abs(matrix[pivot][col]) < 1e-12) return null;
      [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]];
      [vector[col], vector[pivot]] = [vector[pivot], vector[col]];
      for (let row = col + 1; row < size; row += 1) {
        const factor = matrix[row][col] / matrix[col][col];
        if (!factor) continue;
        for (let k = col; k < size; k += 1) matrix[row][k] -= factor * matrix[col][k];
        vector[row] -= factor * vector[col];
      }
    }
    const answer = new Array(size).fill(0);
    for (let row = size - 1; row >= 0; row -= 1) {
      let sum = vector[row];
      for (let k = row + 1; k < size; k += 1) sum -= matrix[row][k] * answer[k];
      answer[row] = sum / matrix[row][row];
    }
    return answer;
  }

  function median(values) {
    const sorted = Float32Array.from(values).sort();
    return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  }

  const TERMS = 6; // 1, u, v, u², uv, v²: enough for a studio backdrop's soft gradient
  function terms(u, v, out) {
    out[0] = 1;
    out[1] = u;
    out[2] = v;
    out[3] = u * u;
    out[4] = u * v;
    out[5] = v * v;
  }

  // "loosen" above 1 lets colours further from the backdrop still count as
  // backdrop, for a backdrop with a faint pattern or decoration on it.
  function byBackdrop(image, loosen) {
    const scale = Math.min(1, 256 / Math.max(image.width, image.height));
    const mw = Math.max(8, Math.round(image.width * scale));
    const mh = Math.max(8, Math.round(image.height * scale));
    const cells = mw * mh;
    const lab = toLab(shrink(image, mw, mh), cells);

    // The frame of pixels round the edge is the sample of the backdrop.
    const band = Math.max(2, Math.round(Math.min(mw, mh) * 0.03));
    const frame = [];
    for (let y = 0; y < mh; y += 1) {
      for (let x = 0; x < mw; x += 1) {
        if (x < band || y < band || x >= mw - band || y >= mh - band) frame.push(y * mw + x);
      }
    }
    const ux = (x) => (2 * x) / (mw - 1) - 1;
    const vy = (y) => (2 * y) / (mh - 1) - 1;

    // Fit a smooth colour surface to the frame. Each pass trusts the pixels
    // that fit less and less the further off they are, so a figure that
    // touches the edge does not pull the backdrop's colour towards itself.
    const weight = new Float32Array(frame.length).fill(1);
    const residual = new Float32Array(frame.length);
    const phi = new Float64Array(TERMS);
    let model = null;
    let noise = 1;
    for (let pass = 0; pass < 6; pass += 1) {
      const normal = Array.from({ length: TERMS }, () => new Array(TERMS).fill(0));
      const right = [new Array(TERMS).fill(0), new Array(TERMS).fill(0), new Array(TERMS).fill(0)];
      for (let n = 0; n < frame.length; n += 1) {
        const w = weight[n];
        if (!w) continue;
        const cell = frame[n];
        terms(ux(cell % mw), vy(Math.floor(cell / mw)), phi);
        for (let a = 0; a < TERMS; a += 1) {
          const wa = w * phi[a];
          for (let b = 0; b < TERMS; b += 1) normal[a][b] += wa * phi[b];
          right[0][a] += wa * lab[cell * 3];
          right[1][a] += wa * lab[cell * 3 + 1];
          right[2][a] += wa * lab[cell * 3 + 2];
        }
      }
      for (let a = 0; a < TERMS; a += 1) normal[a][a] += 1e-6;
      const fitted = right.map((vector) => solve(normal.map((row) => row.slice()), vector.slice(), TERMS));
      if (fitted.some((answer) => !answer)) break;
      model = fitted;
      for (let n = 0; n < frame.length; n += 1) {
        const cell = frame[n];
        terms(ux(cell % mw), vy(Math.floor(cell / mw)), phi);
        let sum = 0;
        for (let c = 0; c < 3; c += 1) {
          let value = 0;
          for (let a = 0; a < TERMS; a += 1) value += model[c][a] * phi[a];
          const diff = lab[cell * 3 + c] - value;
          sum += diff * diff;
        }
        residual[n] = Math.sqrt(sum);
      }
      noise = Math.max(0.8, 1.4826 * median(residual));
      const reach = 4.7 * noise;
      for (let n = 0; n < frame.length; n += 1) {
        const t = residual[n] / reach;
        weight[n] = t < 1 ? (1 - t * t) * (1 - t * t) : 0;
      }
    }
    if (!model) return { ok: false, reason: "busy" };
    if (noise > 5) return { ok: false, reason: "busy" };

    // How far each pixel is from the backdrop, and whether it looks like the
    // backdrop in shade: the same colour, only darker.
    const distance = new Float32Array(cells);
    const shade = new Uint8Array(cells);
    const shadeLimit = Math.max(2.2, 2.5 * noise);
    let tint = 0; // how coloured the backdrop is, averaged over the picture
    for (let y = 0; y < mh; y += 1) {
      for (let x = 0; x < mw; x += 1) {
        const cell = y * mw + x;
        terms(ux(x), vy(y), phi);
        const back = [0, 0, 0];
        let sum = 0;
        for (let c = 0; c < 3; c += 1) {
          for (let a = 0; a < TERMS; a += 1) back[c] += model[c][a] * phi[a];
          const diff = lab[cell * 3 + c] - back[c];
          sum += diff * diff;
        }
        distance[cell] = Math.sqrt(sum);
        tint += Math.sqrt(back[1] * back[1] + back[2] * back[2]);
        // Shade dims all three values by the same factor.
        const factor = back[0] > 1 ? lab[cell * 3] / back[0] : 1;
        if (factor >= 0.7 && factor < 0.995) {
          const offA = lab[cell * 3 + 1] - factor * back[1];
          const offB = lab[cell * 3 + 2] - factor * back[2];
          if (offA * offA + offB * offB < shadeLimit * shadeLimit) shade[cell] = 1;
        }
      }
    }
    tint /= cells;
    const low = Math.max(2.5, 3 * noise) * loosen;
    const high = Math.max(7, 7 * noise) * loosen;
    const middle = (low + high) / 2;

    // Backdrop is whatever looks like it and is joined to the picture's
    // edge. From there the search also walks into soft shadows: shade that
    // darkens a little at a time. A sharp step down is a figure's own edge.
    const SHADE_STEP = 3;
    const reached = new Uint8Array(cells); // 1 backdrop, 2 shadow on the backdrop
    const queue = new Int32Array(cells);
    let head = 0;
    let tail = 0;
    const visit = (cell, from) => {
      if (reached[cell]) return;
      if (distance[cell] < middle) reached[cell] = 1;
      else if (
        shade[cell] &&
        (from < 0 || Math.abs(lab[cell * 3] - lab[from * 3]) < SHADE_STEP)
      ) {
        reached[cell] = 2;
      } else return;
      queue[tail] = cell;
      tail += 1;
    };
    for (let x = 0; x < mw; x += 1) {
      visit(x, -1);
      visit((mh - 1) * mw + x, -1);
    }
    for (let y = 0; y < mh; y += 1) {
      visit(y * mw, -1);
      visit(y * mw + mw - 1, -1);
    }
    while (head < tail) {
      const cell = queue[head];
      head += 1;
      const x = cell % mw;
      if (x > 0) visit(cell - 1, cell);
      if (x < mw - 1) visit(cell + 1, cell);
      if (cell >= mw) visit(cell - mw, cell);
      if (cell < cells - mw) visit(cell + mw, cell);
    }

    // On a white or grey backdrop, patches of backdrop colour enclosed by
    // the figure stay with it, so a white dress keeps its inside. On a
    // coloured backdrop such patches are gaps (between legs, through hair)
    // and are cut out.
    const gapsAreBackdrop = tint > 2.5;
    const mask = new Float32Array(cells);
    for (let cell = 0; cell < cells; cell += 1) {
      if (reached[cell] === 2) mask[cell] = 0;
      else if (reached[cell] === 1 || gapsAreBackdrop) mask[cell] = smoothstep(low, high, distance[cell]);
      else mask[cell] = 1;
    }
    // A figure touches little of the edge. When much of the edge counts as
    // figure, the backdrop is not one plain surface and the result is a guess.
    let frameKept = 0;
    for (const cell of frame) if (mask[cell] >= 0.5) frameKept += 1;
    if (frameKept > frame.length * 0.4) return { ok: false, reason: "busy" };
    return { ok: true, mask, mw, mh };
  }

  /* ---------- tidying and sharpening the rough mask ---------- */

  // Numbers each separate patch of the mask, and counts its solid cells.
  function patches(mask, mw, mh) {
    const cells = mw * mh;
    const label = new Int32Array(cells);
    const stack = new Int32Array(cells);
    const strength = [0];
    let next = 0;
    for (let start = 0; start < cells; start += 1) {
      if (label[start] || mask[start] <= 0.1) continue;
      next += 1;
      let solid = 0;
      let top = 0;
      stack[top] = start;
      top += 1;
      label[start] = next;
      while (top) {
        top -= 1;
        const cell = stack[top];
        if (mask[cell] >= 0.5) solid += 1;
        const x = cell % mw;
        const y = (cell - x) / mw;
        for (let dy = -1; dy <= 1; dy += 1) {
          const ny = y + dy;
          if (ny < 0 || ny >= mh) continue;
          for (let dx = -1; dx <= 1; dx += 1) {
            const nx = x + dx;
            if (nx < 0 || nx >= mw) continue;
            const other = ny * mw + nx;
            if (label[other] || mask[other] <= 0.1) continue;
            label[other] = next;
            stack[top] = other;
            top += 1;
          }
        }
      }
      strength.push(solid);
    }
    let largest = 0;
    for (let n = 1; n < strength.length; n += 1) if (strength[n] > largest) largest = strength[n];
    return { label, strength, largest };
  }

  // Drops specks: small separate patches next to the figure, such as a
  // watermark or a dust spot. Larger separate parts are kept.
  function dropSpecks(mask, mw, mh) {
    const found = patches(mask, mw, mh);
    const keepFrom = Math.max(6, found.largest * 0.015);
    for (let cell = 0; cell < mask.length; cell += 1) {
      if (found.label[cell] && found.strength[found.label[cell]] < keepFrom) mask[cell] = 0;
    }
    return found.largest;
  }

  // Joins the two ways on a plain backdrop. Colour gives the outline. Where
  // the model is sure of the figure, well inside its own edge, the figure is
  // filled in: this brings back white cloth on a white backdrop. And a
  // smaller separate patch the model sees nothing of, such as a logo or a
  // price tag, is dropped.
  // "sure" is how certain the model must be before it fills in: lower fills
  // more (white cloth on a white backdrop), but also fills gaps in the figure
  // that show the backdrop.
  function join(plain, seen, sure) {
    const mw = plain.mw;
    const mh = plain.mh;
    const cells = mw * mh;
    const model = resample(seen.mask, seen.mw, seen.mh, mw, mh);
    const mask = plain.mask.slice();

    const found = patches(mask, mw, mh);
    const noticed = new Uint8Array(found.strength.length);
    for (let cell = 0; cell < cells; cell += 1) {
      if (found.label[cell] && model[cell] >= 0.3) noticed[found.label[cell]] = 1;
    }
    for (let cell = 0; cell < cells; cell += 1) {
      const patch = found.label[cell];
      if (patch && !noticed[patch] && found.strength[patch] < found.largest * 0.25) mask[cell] = 0;
    }

    const SURE = sure > 0 && sure < 1 ? sure : 0.7;
    for (let y = 1; y < mh - 1; y += 1) {
      for (let x = 1; x < mw - 1; x += 1) {
        const cell = y * mw + x;
        if (
          model[cell] >= SURE &&
          model[cell - 1] >= SURE &&
          model[cell + 1] >= SURE &&
          model[cell - mw] >= SURE &&
          model[cell + mw] >= SURE
        ) {
          mask[cell] = 1;
        }
      }
    }
    return { ok: true, mask, mw, mh };
  }

  // Sharpens the rough mask against the full-size photo. Near the figure's
  // edge the mask is rebuilt as "what mix of the local colours is figure",
  // so its edge lands on the real outline instead of on blurry mask pixels.
  function sharpen(image, mask, mw, mh) {
    const width = image.width;
    const height = image.height;
    const step = Math.max(1, Math.round(Math.max(width, height) / 448));
    const lw = Math.max(2, Math.round(width / step));
    const lh = Math.max(2, Math.round(height / step));
    const n = lw * lh;
    const guide = shrink(image, lw, lh);
    const p = resample(mask, mw, mh, lw, lh);
    const radius = Math.max(2, Math.round(Math.max(lw, lh) / 90));
    const eps = 4e-4;

    const channel = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i += 1) {
      channel[0][i] = guide[i * 3];
      channel[1][i] = guide[i * 3 + 1];
      channel[2][i] = guide[i * 3 + 2];
    }
    const mean = (values) => boxMean(values, lw, lh, radius);
    const product = (a, b) => {
      const out = new Float32Array(n);
      for (let i = 0; i < n; i += 1) out[i] = a[i] * b[i];
      return out;
    };
    const mI = channel.map(mean);
    const mP = mean(p);
    const mRR = mean(product(channel[0], channel[0]));
    const mRG = mean(product(channel[0], channel[1]));
    const mRB = mean(product(channel[0], channel[2]));
    const mGG = mean(product(channel[1], channel[1]));
    const mGB = mean(product(channel[1], channel[2]));
    const mBB = mean(product(channel[2], channel[2]));
    const mIP = channel.map((values) => mean(product(values, p)));

    const a = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    const b = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const r = mI[0][i];
      const g = mI[1][i];
      const bl = mI[2][i];
      const rr = mRR[i] - r * r + eps;
      const rg = mRG[i] - r * g;
      const rb = mRB[i] - r * bl;
      const gg = mGG[i] - g * g + eps;
      const gb = mGB[i] - g * bl;
      const bb = mBB[i] - bl * bl + eps;
      const cr = mIP[0][i] - r * mP[i];
      const cg = mIP[1][i] - g * mP[i];
      const cb = mIP[2][i] - bl * mP[i];
      const c00 = gg * bb - gb * gb;
      const c01 = gb * rb - rg * bb;
      const c02 = rg * gb - gg * rb;
      const det = rr * c00 + rg * c01 + rb * c02;
      if (Math.abs(det) < 1e-18) {
        b[i] = mP[i];
        continue;
      }
      const c11 = rr * bb - rb * rb;
      const c12 = rb * rg - rr * gb;
      const c22 = rr * gg - rg * rg;
      const ar = (c00 * cr + c01 * cg + c02 * cb) / det;
      const ag = (c01 * cr + c11 * cg + c12 * cb) / det;
      const ab = (c02 * cr + c12 * cg + c22 * cb) / det;
      a[0][i] = ar;
      a[1][i] = ag;
      a[2][i] = ab;
      b[i] = mP[i] - ar * r - ag * g - ab * bl;
    }
    const mA = a.map(mean);
    const mB = mean(b);

    // Back at full size: each pixel reads its own colour through the local mix.
    const alpha = new Uint8ClampedArray(width * height);
    const x0 = new Uint32Array(width);
    const x1 = new Uint32Array(width);
    const wx = new Float32Array(width);
    for (let x = 0; x < width; x += 1) {
      const fx = Math.min(lw - 1, Math.max(0, ((x + 0.5) * lw) / width - 0.5));
      x0[x] = Math.floor(fx);
      x1[x] = Math.min(lw - 1, x0[x] + 1);
      wx[x] = fx - x0[x];
    }
    const data = image.data;
    const planes = [mA[0], mA[1], mA[2], mB];
    const mixed = new Float32Array(4);
    for (let y = 0; y < height; y += 1) {
      const fy = Math.min(lh - 1, Math.max(0, ((y + 0.5) * lh) / height - 0.5));
      const y0 = Math.floor(fy);
      const y1 = Math.min(lh - 1, y0 + 1);
      const wy = fy - y0;
      const rowA = y0 * lw;
      const rowB = y1 * lw;
      for (let x = 0; x < width; x += 1) {
        const left = x0[x];
        const right = x1[x];
        const tx = wx[x];
        for (let k = 0; k < 4; k += 1) {
          const plane = planes[k];
          const top = plane[rowA + left] + (plane[rowA + right] - plane[rowA + left]) * tx;
          const bottom = plane[rowB + left] + (plane[rowB + right] - plane[rowB + left]) * tx;
          mixed[k] = top + (bottom - top) * wy;
        }
        const s = (y * width + x) * 4;
        const q =
          (mixed[0] * data[s] + mixed[1] * data[s + 1] + mixed[2] * data[s + 2]) / 255 + mixed[3];
        alpha[y * width + x] = 255 * smoothstep(0.25, 0.8, q);
      }
    }
    return alpha;
  }

  /* ---------- the tool ---------- */

  async function remove(input) {
    const image = input.image;
    const onStage = typeof input.onStage === "function" ? input.onStage : () => {};
    const total = image.width * image.height;

    const own = byOwnAlpha(image);
    if (own) {
      return { ok: true, alpha: own, width: image.width, height: image.height, engine: "own" };
    }

    onStage("cutting");
    await breathe();
    const plain = byBackdrop(image, input.loosen > 0 ? input.loosen : 1);
    let seen = null;
    let trouble = ""; // why the model could not run, for whoever looks into it
    if (MODEL && input.engine !== "backdrop") {
      try {
        seen = await byModel(image, onStage);
      } catch (error) {
        seen = null; // the model could not run here; colour alone has to do
        trouble = String((error && error.message) || error).slice(0, 300);
      }
    }
    let rough = null;
    let engine = "";
    if (plain.ok && seen && seen.ok && input.engine !== "model") {
      rough = join(plain, seen, input.fill);
      engine = "both";
    } else if (seen && seen.ok) {
      rough = seen;
      engine = "model";
    } else if (plain.ok) {
      rough = plain;
      engine = "backdrop";
    } else {
      return {
        ok: false,
        engine: seen ? "model" : "backdrop",
        reason: seen ? "empty" : plain.reason,
        modelError: trouble,
      };
    }

    const solid = dropSpecks(rough.mask, rough.mw, rough.mh);
    const share = solid / (rough.mw * rough.mh);
    if (share < 0.01) return { ok: false, engine, reason: "empty", modelError: trouble };
    if (share > 0.96) return { ok: false, engine, reason: "full", modelError: trouble };

    const alpha = sharpen(image, rough.mask, rough.mw, rough.mh);
    let kept = 0;
    for (let i = 0; i < total; i += 1) if (alpha[i] >= 128) kept += 1;
    if (kept < total * 0.005) return { ok: false, engine, reason: "empty", modelError: trouble };
    const out = {
      ok: true,
      alpha,
      width: image.width,
      height: image.height,
      engine,
      coverage: kept / total,
      modelError: trouble,
    };
    // For looking into a cutout: the rough mask it was sharpened from.
    if (input.keepRough) out.rough = { mask: rough.mask, mw: rough.mw, mh: rough.mh };
    return out;
  }

  window.FigureTools.register({
    name: "background-remover",
    description:
      "Finds the figure in a photo and returns a see-through mask that drops the background.",
    run: remove,
  });
})();
