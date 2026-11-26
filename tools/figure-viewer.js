/* Tool: figure-viewer. One figure in; the close-up out, shown in the page's
   dialog. The caller prepares the rows of text, so this tool only lays them
   out. Every value is written as text, never as markup. When the caller
   passes onEdit, the close-up also offers an Edit button. */
(function () {
  "use strict";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function show(photo, image) {
    if (image.w && image.h) {
      photo.width = image.w;
      photo.height = image.h;
    } else {
      photo.removeAttribute("width");
      photo.removeAttribute("height");
    }
    // A cut-out figure has no background left to blend away.
    photo.classList.toggle("viewer-photo--cut", image.cutout === true);
    photo.src = image.url;
  }

  function rows(list) {
    const dl = el("dl", "specs");
    for (const row of list) {
      dl.appendChild(el("dt", "", row.label));
      dl.appendChild(el("dd", row.numeric ? "num" : "", row.value));
    }
    return dl;
  }

  window.FigureTools.register({
    name: "figure-viewer",
    description: "Opens one figure close up: its photos, measurements, details and selling page.",
    run(input) {
      const dialog = input.dialog;
      const figure = input.figure;
      const text = input.text;

      const bar = el("div", "viewer-bar");
      const close = el("button", "viewer-close", "×");
      close.type = "button";
      close.setAttribute("aria-label", text.close);
      close.addEventListener("click", () => dialog.close());
      bar.appendChild(close);

      const stage = el("div", "viewer-stage");
      if (figure.images.length) {
        const photo = el("img", "viewer-photo");
        photo.alt = figure.name;
        show(photo, figure.images[0]);
        stage.appendChild(photo);

        if (figure.images.length > 1) {
          const strip = el("div", "viewer-thumbs");
          figure.images.forEach((image, index) => {
            const thumb = el("button", image.cutout ? "viewer-thumb viewer-thumb--cut" : "viewer-thumb");
            thumb.type = "button";
            thumb.setAttribute("aria-label", text.photo + " " + (index + 1));
            thumb.setAttribute("aria-pressed", index === 0 ? "true" : "false");
            const small = el("img");
            small.alt = "";
            small.loading = "lazy";
            small.src = image.url;
            thumb.appendChild(small);
            thumb.addEventListener("click", () => {
              show(photo, image);
              for (const other of strip.children) {
                other.setAttribute("aria-pressed", other === thumb ? "true" : "false");
              }
            });
            strip.appendChild(thumb);
          });
          stage.appendChild(strip);
        }
      } else {
        stage.appendChild(el("p", "viewer-nophoto", text.noPhoto));
      }

      const info = el("div", "viewer-info");
      const title = el("h2", "viewer-title", figure.name);
      title.id = "viewer-title";
      info.appendChild(title);
      if (figure.nameOriginal && figure.nameOriginal !== figure.name) {
        info.appendChild(el("p", "viewer-original", figure.nameOriginal));
      }
      if (input.chips.length) {
        const chips = el("div", "chips");
        for (const chip of input.chips) {
          chips.appendChild(el("span", chip.note ? "chip chip--note" : "chip", chip.label));
        }
        info.appendChild(chips);
      }
      if (input.specs.length) info.appendChild(rows(input.specs));

      if (input.details.length) {
        info.appendChild(el("h3", "viewer-section", text.myDetails));
        info.appendChild(rows(input.details));
        info.appendChild(el("p", "viewer-hint", text.privateHint));
      }

      const actions = el("div", "viewer-actions");
      if (input.onEdit) {
        const edit = el("button", "btn btn--quiet", text.edit);
        edit.type = "button";
        edit.id = "viewer-edit";
        edit.addEventListener("click", () => input.onEdit(figure.id));
        actions.appendChild(edit);
      }
      if (figure.sourceUrl) {
        const link = el("a", "viewer-link", text.sellingPage + " ↗");
        link.href = figure.sourceUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        actions.appendChild(link);
      }
      if (actions.childElementCount) info.appendChild(actions);

      const grid = el("div", "viewer-grid");
      grid.append(stage, info);
      dialog.replaceChildren(bar, grid);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
    },
  });
})();
