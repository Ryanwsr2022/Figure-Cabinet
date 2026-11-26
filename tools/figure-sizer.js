/* Tool: figure-sizer. Figures in; the room each one takes on a real shelf
   out, in millimetres: width, depth and height, each with where the number
   came from ("recorded", "picture" or "guess"). It touches nothing on the page.

   Height is the recorded one, or the fallback when none is recorded.
   Width is read off the cutout (its shape at the recorded height) unless a
   larger width is recorded, so that a figure never gets less room than its
   picture needs.
   Depth is the recorded one. Without it, it is taken from the base in the
   picture: the widest stretch of the lowest eighth of the cutout, since a
   base is about as deep as it is wide. That is kept between half and four
   fifths of the height, because many cutouts show no base and a scenic base
   is wider than it is deep. A plush toy has no base; it counts at three
   fifths of its height.

   "shapes" holds what photo-processor's "silhouette" read from each figure's
   cutout, by figure id: { aspect, base }, both as shares of the height. */
(function () {
  "use strict";

  const PLUSH = /毛绒|plush/i;
  const MIN_DEPTH = 70; // a small figure's base is rarely less
  const FALLBACK_MM = 180;

  const isPlush = (figure) => PLUSH.test(figure.line || "") || PLUSH.test(figure.name || "");

  function sizeOf(figure, shape, fallbackMm) {
    const heightMm = figure.heightMm || fallbackMm;
    const cover = figure.images && figure.images[0];
    let aspect = null;
    if (shape && shape.aspect > 0) aspect = shape.aspect;
    else if (cover && cover.cutout && cover.w && cover.h) aspect = cover.w / cover.h;

    const pictured = aspect ? heightMm * aspect : 0;
    let widthMm = heightMm * 0.6;
    let widthFrom = "guess";
    if (figure.widthMm && figure.widthMm >= pictured) {
      widthMm = figure.widthMm;
      widthFrom = "recorded";
    } else if (pictured) {
      widthMm = pictured;
      widthFrom = "picture";
    }

    const least = Math.max(MIN_DEPTH, heightMm * 0.5);
    let depthMm = least;
    let depthFrom = "guess";
    if (figure.depthMm) {
      depthMm = figure.depthMm;
      depthFrom = "recorded";
    } else if (isPlush(figure)) {
      depthMm = Math.max(MIN_DEPTH, heightMm * 0.6);
    } else if (shape && shape.base > 0 && shape.base * heightMm >= least) {
      depthMm = Math.min(shape.base * heightMm, Math.max(least, heightMm * 0.8));
      depthFrom = "picture";
    }

    return {
      id: figure.id,
      heightMm: Math.round(heightMm),
      widthMm: Math.ceil(widthMm),
      depthMm: Math.ceil(depthMm),
      pictureMm: Math.round(pictured), // how wide the cutout itself is drawn; 0 without one
      heightFrom: figure.heightMm ? "recorded" : "guess",
      widthFrom,
      depthFrom,
      plush: isPlush(figure),
    };
  }

  window.FigureTools.register({
    name: "figure-sizer",
    description: "Works out the width, depth and height each figure takes on a real shelf.",
    run(input) {
      const given = input || {};
      const shapes = given.shapes && typeof given.shapes.get === "function" ? given.shapes : new Map();
      const fallbackMm = given.fallbackMm > 0 ? given.fallbackMm : FALLBACK_MM;
      return (given.figures || []).map((figure) => sizeOf(figure, shapes.get(figure.id), fallbackMm));
    },
  });
})();
