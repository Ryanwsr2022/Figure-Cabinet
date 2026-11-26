/* Tool: gallery-wall. Figures and the visitor's choices in; the shelves to
   show out. It only arranges data and draws nothing. */
(function () {
  "use strict";

  const { bandOf } = window.FigureContract;
  const SEARCH_FIELDS = ["name", "nameOriginal", "character", "work", "brand", "line", "scale", "jan"];

  function matches(figure, needle) {
    if (!needle) return true;
    return SEARCH_FIELDS.some((field) => figure[field].toLowerCase().includes(needle));
  }

  function sorter(sortBy, collator) {
    const byName = (a, b) => collator.compare(a.name, b.name);
    if (sortBy === "name") return byName;
    if (sortBy === "newest") {
      return (a, b) => {
        if (a.addedAt === b.addedAt) return byName(a, b);
        return a.addedAt < b.addedAt ? 1 : -1;
      };
    }
    const direction = sortBy === "height-asc" ? 1 : -1;
    return (a, b) => {
      // Figures with no recorded height go last in either direction.
      if (a.heightMm === null && b.heightMm === null) return byName(a, b);
      if (a.heightMm === null) return 1;
      if (b.heightMm === null) return -1;
      if (a.heightMm === b.heightMm) return byName(a, b);
      return direction * (a.heightMm - b.heightMm);
    };
  }

  window.FigureTools.register({
    name: "gallery-wall",
    description: "Filters, sorts and groups figures into the shelves the page shows.",
    run(input) {
      const options = input || {};
      const collator = new Intl.Collator(options.locale || undefined, {
        numeric: true,
        sensitivity: "base",
      });
      const needle = String(options.query || "").trim().toLowerCase();
      const band = options.band || "";

      const kept = (options.figures || [])
        .filter((figure) => matches(figure, needle) && (!band || bandOf(figure.heightMm) === band))
        .sort(sorter(options.sortBy || "height-desc", collator));

      const groupBy = ["work", "brand", "none"].includes(options.groupBy) ? options.groupBy : "work";
      if (groupBy === "none") {
        return {
          total: kept.length,
          groups: kept.length ? [{ key: "", label: "", figures: kept }] : [],
        };
      }

      const byKey = new Map();
      for (const figure of kept) {
        const label = figure[groupBy];
        const key = label.toLowerCase();
        if (!byKey.has(key)) byKey.set(key, { key, label, figures: [] });
        byKey.get(key).figures.push(figure);
      }
      // Named shelves in alphabetical order, the unnamed shelf last.
      const groups = Array.from(byKey.values()).sort((a, b) => {
        if (!a.key) return 1;
        if (!b.key) return -1;
        return collator.compare(a.label, b.label);
      });
      return { total: kept.length, groups };
    },
  });
})();
