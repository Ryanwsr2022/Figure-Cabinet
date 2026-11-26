/* Tool: shelf-renderer. Arranged shelves in; the cabinet out, as page
   elements. Each figure stands at its true relative height: the page sets how
   many pixels one millimetre is, and this tool only records each height. */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // The outline shown for a figure that has no photo yet.
  function ghost() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 50 116");
    svg.setAttribute("class", "fig-ghost");
    svg.setAttribute("aria-hidden", "true");
    const shapes = [
      ["circle", { cx: 25, cy: 16, r: 11 }],
      ["path", { d: "M17 30 Q25 26 33 30 L42 100 Q25 106 8 100 Z" }],
      ["ellipse", { cx: 25, cy: 108, rx: 23, ry: 7 }],
    ];
    for (const [tag, attributes] of shapes) {
      const shape = document.createElementNS(SVG_NS, tag);
      for (const name of Object.keys(attributes)) shape.setAttribute(name, attributes[name]);
      svg.appendChild(shape);
    }
    return svg;
  }

  function figureNode(figure, input) {
    const node = el("div", "fig");
    const heightMm = figure.heightMm === null ? input.fallbackMm : figure.heightMm;
    node.style.setProperty("--h-mm", String(heightMm));

    // The stand holds only the picture, so that every figure on a shelf
    // lines up on the first line of its label, just under the shelf edge.
    const stand = el("div", "fig-stand");
    const cover = figure.images[0];
    // A cut-out figure is as wide as its picture says. The page uses this to
    // give a wide one, such as a plush toy lying flat, the room it needs.
    if (cover && cover.cutout && cover.w && cover.h) {
      node.style.setProperty("--w-mm", String((heightMm * cover.w) / cover.h));
    }
    if (cover) {
      const photo = el("img", cover.cutout ? "fig-photo fig-photo--cut" : "fig-photo");
      photo.alt = "";
      photo.loading = "lazy";
      photo.decoding = "async";
      if (cover.w && cover.h) {
        photo.width = cover.w;
        photo.height = cover.h;
      }
      photo.addEventListener("error", () => photo.replaceWith(ghost()), { once: true });
      photo.src = cover.url;
      stand.appendChild(photo);
    } else {
      stand.appendChild(ghost());
    }
    const flag = input.flagFor(figure);
    if (flag) stand.appendChild(el("span", "fig-flag", flag));

    const label = el("div", "fig-label");
    const spec = input.specFor(figure);
    label.appendChild(el("span", "fig-spec", spec));
    const open = el("button", "fig-open", figure.character || figure.name);
    open.type = "button";
    open.title = figure.name;
    open.dataset.figure = figure.id;
    open.setAttribute("aria-label", figure.name + ", " + spec);
    open.addEventListener("click", () => input.onOpen(figure.id));
    label.appendChild(open);

    node.append(stand, el("div", "fig-board"), label);
    return node;
  }

  // An empty stretch of shelf that fills the rest of the last row.
  function filler() {
    const node = el("div", "fig fig--filler");
    node.setAttribute("aria-hidden", "true");
    const label = el("div", "fig-label");
    label.appendChild(el("span", "fig-spec", " "));
    node.append(el("div", "fig-stand"), el("div", "fig-board"), label);
    return node;
  }

  window.FigureTools.register({
    name: "shelf-renderer",
    description: "Draws grouped figures as lit cabinet bays, each figure standing at its true relative height.",
    run(input) {
      const bays = el("div", "bays");
      for (const group of input.groups) {
        const bay = el("section", "bay");
        if (input.showHeads) {
          const head = el("header", "bay-head");
          head.appendChild(el("h2", "bay-name", group.label || input.unnamedLabel));
          head.appendChild(el("span", "bay-count num", String(group.figures.length)));
          bay.appendChild(head);
        }
        const shelf = el("div", "shelf");
        for (const figure of group.figures) shelf.appendChild(figureNode(figure, input));
        shelf.appendChild(filler());
        bay.appendChild(shelf);
        bays.appendChild(bay);
      }
      return bays;
    },
  });
})();
