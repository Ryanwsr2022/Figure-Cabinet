/* Tool: detail-checker. Figures in; out, the ones whose record still lacks
   something the page makes use of, and what each of them lacks:
     picture                  nothing to stand on the shelf but an outline
     heightMm                 the figure is drawn at a guessed size
     work, character, brand   what the shelves are grouped and searched by
   The order above is the order in which they are reported. Placeholder
   figures are left out. It touches nothing on the page. */
(function () {
  "use strict";

  const CHECKS = [
    ["picture", (figure) => !Array.isArray(figure.images) || !figure.images.length],
    ["heightMm", (figure) => !(figure.heightMm > 0)],
    ["work", (figure) => !figure.work],
    ["character", (figure) => !figure.character],
    ["brand", (figure) => !figure.brand],
  ];

  window.FigureTools.register({
    name: "detail-checker",
    description: "Lists the figures whose record still lacks a picture, a height, a work, a character or a brand.",
    run(input) {
      const found = [];
      for (const figure of (input && input.figures) || []) {
        if (!figure || figure.example) continue;
        const missing = CHECKS.filter((check) => check[1](figure)).map((check) => check[0]);
        if (missing.length) found.push({ id: figure.id, missing });
      }
      return found;
    },
  });
})();
