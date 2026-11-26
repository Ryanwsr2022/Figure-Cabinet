/* Tool: stats-engine. Figures in, size statistics out. It touches nothing on
   the page. */
(function () {
  "use strict";

  const { BANDS, bandOf } = window.FigureContract;

  window.FigureTools.register({
    name: "stats-engine",
    description: "Counts figures in each height band and finds the tallest and shortest.",
    run(input) {
      const figures = (input && input.figures) || [];
      const counts = Object.fromEntries(BANDS.map((band) => [band.key, 0]));
      let tallest = null;
      let shortest = null;

      for (const figure of figures) {
        counts[bandOf(figure.heightMm)] += 1;
        if (figure.heightMm === null) continue;
        if (!tallest || figure.heightMm > tallest.heightMm) tallest = figure;
        if (!shortest || figure.heightMm < shortest.heightMm) shortest = figure;
      }

      const heights = figures
        .map((figure) => figure.heightMm)
        .filter((height) => height !== null)
        .sort((a, b) => a - b);
      const middle = Math.floor(heights.length / 2);
      const medianMm = !heights.length
        ? null
        : heights.length % 2
          ? heights[middle]
          : (heights[middle - 1] + heights[middle]) / 2;

      return {
        count: figures.length,
        measured: heights.length,
        medianMm,
        tallest,
        shortest,
        bands: BANDS.map((band) => ({
          key: band.key,
          min: band.min,
          max: band.max,
          count: counts[band.key],
        })),
      };
    },
  });
})();
