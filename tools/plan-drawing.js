/* Tool: plan-drawing. A shelf plan in; a picture of it out, drawn to scale on
   a canvas: every unit seen from the front with the figures standing on its
   shelves, the same unit seen from the side, and a person for a sense of size.
   The measurements are written on it.

   In:  plan      what shelf-planner returned
        pictures  Map of figure id -> something a canvas can draw (the cutout)
        width     how wide the picture is to be, in CSS pixels
        ratio     device pixels per CSS pixel
        text      the words and numbers to write (see the calls below)
        colours   { ground, back, board, line, ink, muted, ghost, ghostLine }
        fonts     { body, data } as CSS font-family lists
   Out: the canvas, sized with its style so that it shows at "width". */
(function () {
  "use strict";

  const BETWEEN = 320; // mm beside each unit, where its clear heights are written
  const PERSON_MM = 1700;
  const PERSON_ROOM = 640; // mm kept for the person at the right
  const PAD = { left: 56, right: 14, top: 30, bottom: 48 }; // CSS pixels

  function person(pen, x, floor, k, colours) {
    const at = (dx, up) => [x + dx * k, floor - up * k];
    pen.save();
    pen.fillStyle = colours.ghost;
    pen.strokeStyle = colours.ghostLine;
    pen.lineWidth = 1;
    pen.beginPath();
    pen.arc(x, floor - 1595 * k, 100 * k, 0, Math.PI * 2);
    // Shoulders, waist, hips, then the two legs.
    pen.moveTo(...at(-190, 1390));
    pen.quadraticCurveTo(...at(-190, 1455), ...at(-120, 1455));
    pen.lineTo(...at(120, 1455));
    pen.quadraticCurveTo(...at(190, 1455), ...at(190, 1390));
    pen.lineTo(...at(135, 1050));
    pen.lineTo(...at(150, 880));
    pen.lineTo(...at(110, 0));
    pen.lineTo(...at(25, 0));
    pen.lineTo(...at(8, 820));
    pen.lineTo(...at(-8, 820));
    pen.lineTo(...at(-25, 0));
    pen.lineTo(...at(-110, 0));
    pen.lineTo(...at(-150, 880));
    pen.lineTo(...at(-135, 1050));
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.restore();
  }

  // A measuring line with a tick at each end.
  function measure(pen, x1, y1, x2, y2) {
    const upright = Math.abs(x2 - x1) < Math.abs(y2 - y1);
    pen.beginPath();
    pen.moveTo(x1, y1);
    pen.lineTo(x2, y2);
    for (const [x, y] of [
      [x1, y1],
      [x2, y2],
    ]) {
      pen.moveTo(x - (upright ? 4 : 0), y - (upright ? 0 : 4));
      pen.lineTo(x + (upright ? 4 : 0), y + (upright ? 0 : 4));
    }
    pen.stroke();
  }

  window.FigureTools.register({
    name: "plan-drawing",
    description: "Draws a shelf plan to scale: the units with the figures on their shelves, a side view and the measurements.",
    run(input) {
      const plan = input.plan;
      const board = plan.settings.boardMm;
      const text = input.text;
      const colours = input.colours;
      const fonts = input.fonts || { body: "sans-serif", data: "monospace" };
      const pictures = input.pictures || new Map();
      const ratio = input.ratio > 0 ? input.ratio : 1;
      const width = Math.max(320, Math.round(input.width || 960));

      const units = plan.units;
      const outer = plan.widthMm + 2 * board;
      const side = plan.depthMm + board;
      const sideAt = units.length * (outer + BETWEEN);
      const acrossMm = sideAt + side + PERSON_ROOM;
      const tallMm = Math.max(plan.heightMm, PERSON_MM + 60);
      const k = (width - PAD.left - PAD.right) / acrossMm;
      const height = Math.round(PAD.top + tallMm * k + PAD.bottom);
      const floor = PAD.top + tallMm * k;
      const X = (mm) => PAD.left + mm * k;
      const Y = (mm) => floor - mm * k;
      const cm = (mm) => Math.ceil(mm / 10);

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      const pen = canvas.getContext("2d");
      pen.scale(ratio, ratio);
      pen.imageSmoothingEnabled = true;
      pen.imageSmoothingQuality = "high";
      pen.fillStyle = colours.ground;
      pen.fillRect(0, 0, width, height);

      const label = (words, x, y, align, colour, size, family) => {
        pen.font = "500 " + (size || 11) + "px " + (family || fonts.data);
        pen.textAlign = align || "left";
        pen.textBaseline = "middle";
        pen.fillStyle = colour || colours.muted;
        pen.fillText(words, x, y);
      };
      const lines = () => {
        pen.strokeStyle = colours.muted;
        pen.lineWidth = 1;
      };

      // One unit seen from the front or, without figures, from the side.
      const carcass = (leftMm, wideMm, unit, fromSide) => {
        pen.fillStyle = colours.back;
        pen.fillRect(X(leftMm), Y(unit.heightMm), wideMm * k, unit.heightMm * k);
        pen.fillStyle = colours.board;
        if (fromSide) {
          pen.fillRect(X(leftMm + wideMm - board), Y(unit.heightMm), board * k, unit.heightMm * k);
        } else {
          pen.fillRect(X(leftMm), Y(unit.heightMm), board * k, unit.heightMm * k);
          pen.fillRect(X(leftMm + wideMm - board), Y(unit.heightMm), board * k, unit.heightMm * k);
        }
        const thick = Math.max(1, board * k);
        pen.fillRect(X(leftMm), Y(board), wideMm * k, thick);
        let up = board;
        const floors = [];
        for (const shelf of unit.shelves) {
          floors.push(up);
          up += shelf.clearMm;
          pen.fillRect(X(leftMm), Y(up + board), wideMm * k, thick);
          up += board;
        }
        return floors;
      };

      units.forEach((unit, index) => {
        const left = index * (outer + BETWEEN);
        const floors = carcass(left, outer, unit, false);
        unit.shelves.forEach((shelf, row) => {
          const standsAt = Y(floors[row]);
          for (const item of shelf.items) {
            const middle = X(left + board + item.xMm + item.widthMm / 2);
            const picture = pictures.get(item.id);
            const tall = item.heightMm * k;
            if (picture && picture.width && picture.height) {
              const wide = (tall * picture.width) / picture.height;
              pen.drawImage(picture, middle - wide / 2, standsAt - tall, wide, tall);
            } else {
              const wide = item.widthMm * k;
              pen.fillStyle = colours.ghost;
              pen.strokeStyle = colours.ghostLine;
              pen.lineWidth = 1;
              pen.setLineDash([3, 3]);
              pen.fillRect(middle - wide / 2, standsAt - tall, wide, tall);
              pen.strokeRect(middle - wide / 2 + 0.5, standsAt - tall + 0.5, wide - 1, tall - 1);
              pen.setLineDash([]);
            }
          }
          // The clear height of this shelf, beside it.
          const from = standsAt - 1;
          const to = Y(floors[row] + shelf.clearMm) + 1;
          const beside = X(left + outer) + 9;
          lines();
          measure(pen, beside, from, beside, to);
          if (from - to >= 11) label(String(cm(shelf.clearMm)), beside + 8, (from + to) / 2);
        });
        lines();
        measure(pen, X(left + board), floor + 14, X(left + board + plan.widthMm), floor + 14);
        label(text.width(cm(plan.widthMm)), X(left + outer / 2), floor + 31, "center", colours.ink, 12, fonts.body);
        if (units.length > 1) label(text.unit(index + 1), X(left + outer / 2), Y(unit.heightMm) - 12, "center", colours.muted, 11, fonts.body);
      });

      // How tall the first unit stands.
      if (units.length) {
        lines();
        measure(pen, PAD.left - 22, floor, PAD.left - 22, Y(units[0].heightMm));
        pen.save();
        pen.translate(PAD.left - 38, (floor + Y(units[0].heightMm)) / 2);
        pen.rotate(-Math.PI / 2);
        label(text.height(cm(units[0].heightMm)), 0, 0, "center", colours.ink, 12, fonts.body);
        pen.restore();

        carcass(sideAt, side, units[0], true);
        lines();
        measure(pen, X(sideAt), floor + 14, X(sideAt + plan.depthMm), floor + 14);
        label(text.depth(cm(plan.depthMm)), X(sideAt + side / 2), floor + 31, "center", colours.ink, 12, fonts.body);
        label(text.side, X(sideAt + side / 2), Y(units[0].heightMm) - 12, "center", colours.muted, 11, fonts.body);
      }

      const stands = X(sideAt + side + PERSON_ROOM - 260);
      person(pen, stands, floor, k, colours);
      label(text.person, stands, Y(PERSON_MM) - 12, "center", colours.muted, 11, fonts.body);

      pen.strokeStyle = colours.line;
      pen.lineWidth = 1;
      pen.beginPath();
      pen.moveTo(PAD.left - 8, floor + 0.5);
      pen.lineTo(width - PAD.right, floor + 0.5);
      pen.stroke();
      return canvas;
    },
  });
})();
