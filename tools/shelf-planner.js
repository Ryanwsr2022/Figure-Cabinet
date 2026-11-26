/* Tool: shelf-planner. The room each figure takes in; a real shelf unit that
   holds them all out, in millimetres. It touches nothing on the page.

   Figures stand in one row per shelf, so that every one can be seen. A shelf
   is as high as its tallest figure plus some headroom, and the unit is as
   deep as the deepest figure plus a margin in front and behind.

   Shelves are stacked into units no taller than the height allowed, the
   highest shelf at the bottom. When no width is given, the narrowest width is
   found at which everything fits into one unit.

   In:  items     [{ id, widthMm, depthMm, heightMm, group }]
        settings  see DEFAULTS; "order" is "height" (packs tightest) or
                  "group" (keeps each group together, in a row)
   Out: { widthMm, depthMm, heightMm, units: [{ heightMm, shelves }], ... }
        widthMm and depthMm are the clear space inside; a unit's heightMm
        counts its boards. Shelves are listed from the bottom up, each with
        its clear height and its figures with where they stand (xMm from the
        left inside wall). */
(function () {
  "use strict";

  const DEFAULTS = Object.freeze({
    widthMm: 0, // clear width of a shelf; 0 = find the narrowest that needs one unit
    maxHeightMm: 2000, // how tall one unit may be, boards included
    gapMm: 20, // between figures, and between a figure and the side wall
    headMm: 40, // above the tallest figure on a shelf
    boardMm: 18, // thickness of a shelf board
    marginMm: 20, // in front of and behind the deepest figure
    order: "height",
    minWidthMm: 600,
    maxWidthMm: 3000,
    stepMm: 100,
  });

  const positive = (value, fallback) => (value > 0 ? Number(value) : fallback);
  const tallFirst = (a, b) =>
    b.heightMm - a.heightMm || b.widthMm - a.widthMm || String(a.id).localeCompare(String(b.id));

  // The order in which the figures are set down.
  function sequence(items, order) {
    if (order !== "group") return items.slice().sort(tallFirst);
    const groups = new Map();
    for (const item of items) {
      const key = item.group || "";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    return Array.from(groups, ([key, members]) => ({ key, members: members.sort(tallFirst) }))
      .sort((a, b) => b.members[0].heightMm - a.members[0].heightMm || a.key.localeCompare(b.key))
      .flatMap((group) => group.members);
  }

  // Rows of figures, each no wider than the shelf.
  function fill(items, widthMm, s) {
    const room = widthMm - s.gapMm; // every figure brings one gap; one more stands at the start
    const rows = [];
    const put = (row, item) => {
      row.items.push(item);
      row.usedMm += item.widthMm + s.gapMm;
      row.tallMm = Math.max(row.tallMm, item.heightMm);
      row.deepMm = Math.max(row.deepMm, item.depthMm);
    };
    let last = null;
    for (const item of sequence(items, s.order)) {
      const need = item.widthMm + s.gapMm;
      // Packing by height looks for room on any shelf; keeping groups
      // together only ever continues the last one.
      let row =
        s.order === "group"
          ? last && last.usedMm + need <= room
            ? last
            : null
          : rows.find((one) => one.usedMm + need <= room);
      if (!row) {
        row = { items: [], usedMm: 0, tallMm: 0, deepMm: 0 };
        rows.push(row);
      }
      put(row, item);
      last = row;
    }
    return rows.map((row) => {
      const spareMm = Math.max(0, room - row.usedMm);
      let xMm = s.gapMm + spareMm / 2; // the row stands in the middle of its shelf
      const placed = row.items.map((item) => {
        const here = {
          id: item.id,
          xMm: Math.round(xMm),
          widthMm: item.widthMm,
          heightMm: item.heightMm,
          depthMm: item.depthMm,
        };
        xMm += item.widthMm + s.gapMm;
        return here;
      });
      return {
        clearMm: row.tallMm + s.headMm,
        depthMm: row.deepMm,
        usedMm: row.usedMm,
        spareMm: Math.round(spareMm),
        over: row.usedMm > room, // a single figure wider than the shelf
        items: placed,
      };
    });
  }

  // Shelves into units no taller than allowed, the highest shelf at the bottom.
  function stack(shelves, s) {
    const sorted = shelves.slice().sort((a, b) => b.clearMm - a.clearMm);
    const add = (unit, shelf) => {
      unit.shelves.push(shelf);
      unit.heightMm += shelf.clearMm + s.boardMm;
    };
    // First, as few units as will do: each shelf goes into the first unit
    // that still has the height for it.
    let units = [];
    for (const shelf of sorted) {
      let unit = units.find((one) => one.heightMm + shelf.clearMm + s.boardMm <= s.maxHeightMm);
      if (!unit) {
        unit = { heightMm: s.boardMm, shelves: [] };
        units.push(unit);
      }
      add(unit, shelf);
    }
    // Then, with that many units, even them out: two full units and a stub
    // are less use than three of about the same height. Each shelf goes to
    // the unit that is lowest so far.
    if (units.length > 1) {
      const even = units.map(() => ({ heightMm: s.boardMm, shelves: [] }));
      for (const shelf of sorted) {
        add(even.reduce((lowest, unit) => (unit.heightMm < lowest.heightMm ? unit : lowest)), shelf);
      }
      if (even.every((unit) => unit.heightMm <= s.maxHeightMm)) units = even;
    }
    return units.sort((a, b) => b.heightMm - a.heightMm);
  }

  function planAt(items, widthMm, s) {
    const shelves = fill(items, widthMm, s);
    const units = stack(shelves, s);
    return {
      widthMm,
      units,
      shelfCount: shelves.length,
      heightMm: units.reduce((most, unit) => Math.max(most, unit.heightMm), 0),
      spareMm: shelves.reduce((sum, shelf) => sum + shelf.spareMm, 0),
      tooWide: shelves.filter((shelf) => shelf.over).map((shelf) => shelf.items[0].id),
      tooTall: units.some((unit) => unit.heightMm > s.maxHeightMm),
    };
  }

  window.FigureTools.register({
    name: "shelf-planner",
    description: "Works out the size of a real shelf unit that holds every figure, and where each one stands.",
    run(input) {
      const given = input || {};
      const raw = given.settings || {};
      const s = {
        widthMm: positive(raw.widthMm, 0),
        maxHeightMm: positive(raw.maxHeightMm, DEFAULTS.maxHeightMm),
        gapMm: positive(raw.gapMm, DEFAULTS.gapMm),
        headMm: positive(raw.headMm, DEFAULTS.headMm),
        boardMm: positive(raw.boardMm, DEFAULTS.boardMm),
        marginMm: positive(raw.marginMm, DEFAULTS.marginMm),
        order: raw.order === "group" ? "group" : "height",
        minWidthMm: positive(raw.minWidthMm, DEFAULTS.minWidthMm),
        maxWidthMm: positive(raw.maxWidthMm, DEFAULTS.maxWidthMm),
        stepMm: positive(raw.stepMm, DEFAULTS.stepMm),
      };
      const items = (given.items || []).filter(
        (item) => item && item.widthMm > 0 && item.heightMm > 0 && item.depthMm > 0
      );
      const empty = {
        count: 0,
        auto: !s.widthMm,
        widthMm: 0,
        depthMm: 0,
        heightMm: 0,
        units: [],
        shelfCount: 0,
        spareMm: 0,
        frontMm: 0,
        tooWide: [],
        tooTall: false,
        deepestId: "",
        nextDepthMm: 0,
        settings: s,
      };
      if (!items.length) return empty;

      let plan = null;
      if (s.widthMm) {
        plan = planAt(items, s.widthMm, s);
      } else {
        const widest = items.reduce((most, item) => Math.max(most, item.widthMm), 0);
        const first = Math.max(s.minWidthMm, Math.ceil((widest + 2 * s.gapMm) / s.stepMm) * s.stepMm);
        for (let widthMm = first; widthMm <= Math.max(first, s.maxWidthMm); widthMm += s.stepMm) {
          const tried = planAt(items, widthMm, s);
          if (!plan || tried.units.length < plan.units.length) plan = tried;
          if (tried.units.length === 1 && !tried.tooTall) break;
        }
      }

      const byDepth = items.slice().sort((a, b) => b.depthMm - a.depthMm);
      const room = (depthMm) => Math.ceil((depthMm + 2 * s.marginMm) / 10) * 10;
      return Object.assign(empty, plan, {
        count: items.length,
        depthMm: room(byDepth[0].depthMm),
        frontMm: items.reduce((sum, item) => sum + item.widthMm + s.gapMm, 0),
        deepestId: byDepth[0].id,
        // What the depth would be if the deepest figure stood somewhere else.
        nextDepthMm: byDepth.length > 1 ? room(byDepth[1].depthMm) : 0,
      });
    },
  });
})();
