/* Tool: value-estimator. Figures and prices in, an estimate of what the
   collection is worth out, in one currency. It touches nothing on the page.

   A figure counts at the price paid for it when that is known, otherwise at
   its list price. A price in another currency is converted with the rates
   given: how much of the wanted currency one unit of it is worth. A figure
   with no price that can be used counts at the assumed amount when one is
   given, and is reported as unpriced either way: counted, and named in
   unpricedFigures with the reason ("none" when no price is recorded, "rate"
   when one is, in a currency that has no rate). A figure whose price had to
   be converted is named in convertedFigures, with the price as recorded
   ("paid" or "list") and what it came to. Wish-list figures are not in the
   collection yet, so they are added up apart, left out of the total and named
   in neither list. */
(function () {
  "use strict";

  const HELD = ["owned", "preordered"];
  const round = (value) => Math.round(value * 100) / 100;
  const empty = () => ({ count: 0, priced: 0, paid: 0, unpriced: 0, value: 0 });

  window.FigureTools.register({
    name: "value-estimator",
    description:
      "Adds up what the collection is worth in one currency, from prices paid or list prices.",
    run(input) {
      const given = input || {};
      const figures = given.figures || [];
      const details = given.details && typeof given.details.get === "function" ? given.details : new Map();
      const currency = given.currency || "CNY";
      const rates = Object.assign({}, given.rates || {});
      rates[currency] = 1;
      const assumed = given.assumed > 0 ? Number(given.assumed) : 0;

      const groups = { owned: empty(), preordered: empty(), wishlist: empty() };
      const converted = new Set();
      const unconverted = new Set();
      const unpricedFigures = []; // those in the total that have no value of their own
      const convertedFigures = []; // those in the total whose price is in another currency

      // A price is recorded, but in a currency that has no rate.
      const stuck = (price) =>
        Boolean(price && price.amount > 0 && price.currency && !(rates[price.currency] > 0));

      // What one price is worth in the wanted currency, or null when it cannot be told.
      const worth = (price) => {
        if (!price || !(price.amount > 0) || !price.currency) return null;
        const rate = rates[price.currency];
        if (!(rate > 0)) {
          unconverted.add(price.currency);
          return null;
        }
        if (price.currency !== currency) converted.add(price.currency);
        return price.amount * rate;
      };

      for (const figure of figures) {
        const group = groups[figure.status] || groups.owned;
        const mine = details.get(figure.id);
        const paid = worth(mine && mine.pricePaid);
        const value = paid === null ? worth(figure.listPrice) : paid;
        group.count += 1;
        if (value === null) {
          group.unpriced += 1;
          group.value += assumed;
          if (group !== groups.wishlist) {
            unpricedFigures.push({
              id: figure.id,
              reason: stuck(mine && mine.pricePaid) || stuck(figure.listPrice) ? "rate" : "none",
            });
          }
        } else {
          group.priced += 1;
          group.value += value;
          if (paid !== null) group.paid += 1;
          const price = paid !== null ? mine.pricePaid : figure.listPrice;
          if (group !== groups.wishlist && price.currency !== currency) {
            convertedFigures.push({
              id: figure.id,
              source: paid !== null ? "paid" : "list",
              amount: price.amount,
              currency: price.currency,
              value: round(value),
            });
          }
        }
      }

      const sum = (field) => HELD.reduce((total, key) => total + groups[key][field], 0);
      const tidy = (group) => Object.assign({}, group, { value: round(group.value) });
      const unpriced = sum("unpriced");
      return {
        currency,
        total: round(sum("value")),
        count: sum("count"),
        priced: sum("priced"),
        paid: sum("paid"),
        unpriced,
        unpricedFigures,
        convertedFigures,
        assumedEach: assumed,
        assumedTotal: round(unpriced * assumed),
        owned: tidy(groups.owned),
        preordered: tidy(groups.preordered),
        wishlist: tidy(groups.wishlist),
        converted: Array.from(converted)
          .sort()
          .map((code) => ({ currency: code, rate: rates[code] })),
        unconverted: Array.from(unconverted).sort(),
      };
    },
  });
})();
