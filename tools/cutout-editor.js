/* Tool: cutout-editor. Lets a person fix a cutout by hand, for what the
   automatic cutout gets wrong. Three brushes, all of which change only what
   is under them:
     match    for leftover background: removes what has the colour found
              where the stroke starts, and spares other colours, so the brush
              can run along a part of the figure that looks different
     erase    removes everything under the brush
     restore  brings back a part of the figure that went missing
   It draws into the element it is given and resolves with the finished mask,
   or with null when the person cancels. The caller supplies the brush's real
   work as a callback, so this tool only handles the screen:
     stroke({ alpha, from, to, start, radius, mode, reach })
       changes the mask along the movement and returns the box that changed
   The picture is the part of the photo the figure is in, and the mask is the
   same size: one value per pixel, 0 for gone and 255 for kept. */
(function () {
  "use strict";

  const SIZE = [0.012, 0.022, 0.04, 0.07, 0.11]; // brush radius as a share of the picture's short side
  const REACH = [0.45, 0.7, 1, 1.4, 2]; // how many colours the match brush takes along
  const STEPS_BACK = 12;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, label, id) {
    const node = el("button", className, label);
    node.type = "button";
    node.id = id;
    return node;
  }

  function slider(id, label) {
    const range = el("input");
    range.type = "range";
    range.id = id;
    range.min = "1";
    range.max = "5";
    range.step = "1";
    range.value = "3";
    const wrap = el("label", "touch-range");
    wrap.htmlFor = id;
    wrap.append(el("span", "", label), range);
    return { wrap, range };
  }

  window.FigureTools.register({
    name: "cutout-editor",
    description:
      "Lets a person fix a cutout by hand with brushes: remove leftover background, erase, or bring a part back.",
    run(input) {
      return new Promise((resolve) => {
        const host = input.host;
        const text = input.text;
        const photo = input.photo;
        const width = photo.width;
        const height = photo.height;
        const first = new Uint8ClampedArray(input.alpha);
        const life = new AbortController();
        const on = (target, type, handler) =>
          target.addEventListener(type, handler, { signal: life.signal });

        let alpha = new Uint8ClampedArray(input.alpha);
        const history = []; // earlier masks, newest last
        let mode = "match";
        let start = null; // where the stroke under way began
        let last = null; // where the brush was a moment ago

        /* ----- the picture ----- */

        // What is shown: the photo's colours with the mask as their see-through.
        const view = new ImageData(new Uint8ClampedArray(photo.data), width, height);
        const canvas = el("canvas", "touch-canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        // The whole photo, shown faintly while restoring, so the missing part can be seen.
        const ghost = el("canvas", "touch-ghost");
        ghost.width = width;
        ghost.height = height;
        ghost.getContext("2d").putImageData(photo, 0, 0);
        ghost.hidden = true;
        const ring = el("div", "touch-ring");
        ring.hidden = true;
        const frame = el("div", "touch-frame");
        frame.append(ghost, canvas, ring);
        const stage = el("div", "touch-stage");
        stage.appendChild(frame);

        function paint(box) {
          const area = box || { x: 0, y: 0, width, height };
          if (!area.width || !area.height) return;
          const data = view.data;
          for (let y = area.y; y < area.y + area.height; y += 1) {
            let i = y * width + area.x;
            for (let x = 0; x < area.width; x += 1, i += 1) data[i * 4 + 3] = alpha[i];
          }
          context.putImageData(view, 0, 0, area.x, area.y, area.width, area.height);
        }

        // The picture is shown as large as the space allows, in its own shape.
        function fit() {
          const roomWide = stage.clientWidth - 24;
          const roomHigh = Math.max(200, Math.min(window.innerHeight * 0.56, 720));
          if (roomWide <= 0) return;
          const scale = Math.min(roomWide / width, roomHigh / height);
          frame.style.width = Math.max(1, Math.round(width * scale)) + "px";
          frame.style.height = Math.max(1, Math.round(height * scale)) + "px";
        }

        /* ----- the controls ----- */

        const modes = el("div", "seg-buttons");
        modes.setAttribute("role", "group");
        modes.setAttribute("aria-label", text.touchTools);
        const modeButtons = {
          match: button("", text.touchMatch, "t-mode-match"),
          erase: button("", text.touchErase, "t-mode-erase"),
          restore: button("", text.touchRestore, "t-mode-restore"),
        };
        modes.append(modeButtons.match, modeButtons.erase, modeButtons.restore);

        const size = slider("t-size", text.touchSize);
        const reach = slider("t-reach", text.touchReach);
        const undo = button("btn btn--quiet", text.undo, "t-undo");
        const reset = button("btn btn--quiet", text.startOver, "t-reset");
        const bar = el("div", "touch-bar");
        bar.append(modes, size.wrap, reach.wrap, undo, reset);

        const hint = el("p", "touch-hint");
        hint.setAttribute("aria-live", "polite");

        const cancel = button("btn btn--quiet", text.cancel, "t-cancel");
        const done = button("btn", text.done, "t-done");
        const foot = el("div", "touch-foot");
        foot.append(cancel, done);

        function sync() {
          for (const name of Object.keys(modeButtons)) {
            modeButtons[name].setAttribute("aria-pressed", name === mode ? "true" : "false");
          }
          reach.wrap.hidden = mode !== "match";
          ghost.hidden = mode !== "restore";
          undo.disabled = history.length === 0;
          hint.textContent = {
            match: text.touchHintMatch,
            erase: text.touchHintErase,
            restore: text.touchHintRestore,
          }[mode];
        }

        function remember(mask) {
          history.push(mask);
          if (history.length > STEPS_BACK) history.shift();
        }

        for (const name of Object.keys(modeButtons)) {
          on(modeButtons[name], "click", () => {
            mode = name;
            sync();
          });
        }
        on(undo, "click", () => {
          if (!history.length || start) return;
          alpha = history.pop();
          paint();
          sync();
        });
        on(reset, "click", () => {
          if (start) return;
          remember(alpha);
          alpha = new Uint8ClampedArray(first);
          paint();
          sync();
        });

        /* ----- brushing ----- */

        function spot(event) {
          const box = canvas.getBoundingClientRect();
          return {
            x: ((event.clientX - box.left) / box.width) * width,
            y: ((event.clientY - box.top) / box.height) * height,
            left: event.clientX - box.left,
            top: event.clientY - box.top,
            shown: box.width / width,
          };
        }

        const radius = () =>
          Math.max(2, SIZE[(Number(size.range.value) || 3) - 1] * Math.min(width, height));

        function showRing(at) {
          const across = 2 * radius() * at.shown;
          ring.style.width = across + "px";
          ring.style.height = across + "px";
          ring.style.left = at.left + "px";
          ring.style.top = at.top + "px";
          ring.hidden = false;
        }

        function brush(at) {
          const box = input.stroke({
            alpha,
            from: last || at,
            to: at,
            start,
            radius: radius(),
            mode,
            reach: REACH[(Number(reach.range.value) || 3) - 1],
          });
          last = { x: at.x, y: at.y };
          paint(box);
        }

        on(frame, "pointerdown", (event) => {
          if (event.button !== 0 && event.pointerType === "mouse") return;
          event.preventDefault();
          const at = spot(event);
          try {
            // Keeps the stroke going when the finger slides off the picture.
            frame.setPointerCapture(event.pointerId);
          } catch (error) {
            /* without capture the stroke simply ends at the picture's edge */
          }
          remember(new Uint8ClampedArray(alpha));
          start = { x: at.x, y: at.y };
          last = null;
          showRing(at);
          brush(at);
          sync();
        });
        on(frame, "pointermove", (event) => {
          const at = spot(event);
          showRing(at);
          if (start) brush(at);
        });
        const lift = () => {
          start = null;
          last = null;
        };
        on(frame, "pointerup", lift);
        on(frame, "pointercancel", lift);
        on(frame, "pointerleave", () => {
          if (!start) ring.hidden = true;
        });
        on(window, "resize", fit);

        function finish(result) {
          life.abort();
          host.replaceChildren();
          resolve(result);
        }
        on(cancel, "click", () => finish(null));
        on(done, "click", () => finish(alpha));

        const panel = el("div", "touch");
        panel.append(bar, hint, stage, foot);
        host.replaceChildren(panel);
        paint();
        fit();
        sync();
        modeButtons.match.focus();
      });
    },
  });
})();
