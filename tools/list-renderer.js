/* Tool: list-renderer. Figures and a list of columns in; a table out. The
   caller decides which columns exist and how each value is written. */
(function () {
  "use strict";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  window.FigureTools.register({
    name: "list-renderer",
    description: "Draws figures as a compact table for checking the recorded data.",
    run(input) {
      const wrap = el("div", "table-wrap");
      const table = el("table", "list");

      const headRow = table.createTHead().insertRow();
      for (const column of input.columns) {
        const cell = el("th", column.numeric ? "is-num" : "", column.label);
        cell.scope = "col";
        headRow.appendChild(cell);
      }

      const body = table.createTBody();
      for (const figure of input.figures) {
        const row = body.insertRow();
        input.columns.forEach((column, index) => {
          const cell = row.insertCell();
          if (column.numeric) cell.className = "is-num";
          const value = column.value(figure);
          if (index === 0) {
            const open = el("button", "list-open", value);
            open.type = "button";
            open.dataset.figure = figure.id;
            open.addEventListener("click", () => input.onOpen(figure.id));
            cell.appendChild(open);
          } else {
            cell.textContent = value || "—";
          }
        });
      }

      wrap.appendChild(table);
      return wrap;
    },
  });
})();
