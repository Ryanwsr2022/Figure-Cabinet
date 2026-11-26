/* Tool: keep-panel. Puts "Settings and backup" on the page: a line that opens
   it, and inside it the numbers behind the value estimate and, when the main
   control offers them, the two halves of a backup. It only shows and asks;
   saving, exporting and importing are done by whoever called it.

   In:  host, text, open, onToggle(open)
        currencies  [{ code, per }]: a rate is shown and typed per that many
                    units, because "100 JPY" reads better than "1 JPY"
        values      { rates: { CODE: yuan for one unit }, assumed, note }
        onSettings({ rates, assumed, ratesChanged }) -> a promise; a failure
                    is put in words by error.userMessage
        onExport(say) -> a promise of the words to end on        (optional)
        onRead(file)  -> a promise of { ask }, the question to put (optional,
        onImport(say) -> a promise of the words to end on         as a pair)
   Out: { setValues(values), focusRates() }. setValues fills the boxes again
        unless the viewer is in the middle of changing them. */
(function () {
  "use strict";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, label) {
    const node = el("button", className, label);
    node.type = "button";
    return node;
  }

  // A number above zero as typed, null for an empty box, NaN for anything
  // else. A comma is taken for a decimal point.
  function amount(value) {
    const cleaned = String(value).trim().replace(",", ".");
    if (!cleaned) return null;
    const number = Number(cleaned);
    return Number.isFinite(number) && number > 0 ? number : NaN;
  }

  // At most four decimals, without trailing zeros.
  const tidy = (number) => String(Number(number.toFixed(4)));

  window.FigureTools.register({
    name: "keep-panel",
    description: "Shows the settings behind the value estimate and the export and import of a backup.",
    run(input) {
      const text = input.text;
      const boxes = new Map(); // currency code -> its box
      let touched = false; // the viewer has changed a box since it was filled
      let ratesTouched = false; // and one of them was a rate

      /* ----- the value estimate's numbers ----- */

      const form = el("form", "keep-rates");
      form.noValidate = true;
      const field = (label, wide) => {
        const wrap = el("label", wide ? "field keep-wide" : "field");
        const node = el("input");
        node.type = "text";
        node.inputMode = "decimal";
        node.autocomplete = "off";
        node.maxLength = 12;
        wrap.append(el("span", "field-label", label), node);
        form.appendChild(wrap);
        return node;
      };
      for (const currency of input.currencies) {
        const box = field(text.rate(currency.per, currency.code));
        box.addEventListener("input", () => {
          ratesTouched = true;
        });
        boxes.set(currency.code, box);
      }
      const assumed = field(text.assumed, true);
      const save = el("button", "btn btn--quiet", text.saveSettings);
      save.type = "submit";
      const settingsNote = el("span", "keep-note");
      settingsNote.setAttribute("role", "status");
      form.append(save, settingsNote);
      const under = el("p", "keep-hint");

      function fill(values) {
        const rates = (values && values.rates) || {};
        for (const currency of input.currencies) {
          const rate = rates[currency.code];
          boxes.get(currency.code).value = rate > 0 ? tidy(rate * currency.per) : "";
        }
        assumed.value = values && values.assumed > 0 ? tidy(values.assumed) : "";
        touched = false;
        ratesTouched = false;
      }
      let latest = input.values; // the numbers last handed over
      let arrived = false; // new numbers came while a save was under way
      function show(values) {
        latest = values;
        arrived = true;
        under.textContent = (values && values.note) || "";
        if (!touched) fill(values);
      }
      show(input.values);

      form.addEventListener("input", () => {
        touched = true;
        settingsNote.textContent = "";
      });
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const rates = {};
        let wrong = null;
        for (const currency of input.currencies) {
          const box = boxes.get(currency.code);
          const typed = amount(box.value);
          if (Number.isNaN(typed)) wrong = wrong || box;
          else if (typed !== null) rates[currency.code] = Number((typed / currency.per).toPrecision(12));
        }
        const each = amount(assumed.value);
        if (Number.isNaN(each)) wrong = wrong || assumed;
        if (wrong) {
          settingsNote.textContent = text.number;
          wrong.focus();
          return;
        }
        save.disabled = true;
        arrived = false;
        try {
          await input.onSettings({ rates, assumed: each, ratesChanged: ratesTouched });
          // The numbers now in use, or until they arrive, what was just saved.
          fill(arrived ? latest : { rates, assumed: each });
          settingsNote.textContent = text.saved;
        } catch (error) {
          settingsNote.textContent = (error && error.userMessage) || text.failed;
        }
        save.disabled = false;
      });

      const valuePart = el("section", "keep-part");
      valuePart.append(el("h3", "keep-head", text.valueHead), form, under);
      const parts = [valuePart];

      /* ----- the backup ----- */

      const canExport = typeof input.onExport === "function";
      const canImport = typeof input.onRead === "function" && typeof input.onImport === "function";
      if (canExport || canImport) {
        const actions = el("div", "keep-actions");
        const ask = el("div", "keep-ask");
        ask.hidden = true;
        const note = el("p", "keep-note");
        note.setAttribute("role", "status");
        const controls = [];
        const say = (words) => {
          note.textContent = words || "";
        };
        // One piece of work at a time, ending on the words it hands back.
        const during = async (work) => {
          for (const node of controls) node.disabled = true;
          try {
            say(await work());
          } catch (error) {
            say((error && error.userMessage) || text.failed);
          }
          for (const node of controls) node.disabled = false;
        };

        if (canExport) {
          const out = button("btn btn--quiet", text.exportBackup);
          out.addEventListener("click", () => {
            ask.hidden = true;
            during(() => input.onExport(say));
          });
          controls.push(out);
          actions.appendChild(out);
        }

        if (canImport) {
          const back = button("btn btn--quiet", text.importBackup);
          const chooser = el("input");
          chooser.type = "file";
          chooser.accept = ".json,application/json";
          chooser.hidden = true;
          const question = el("span", "keep-question");
          question.id = "keep-question";
          const yes = button("btn", text.importYes);
          yes.setAttribute("aria-describedby", question.id);
          const no = button("btn btn--quiet", text.importNo);
          ask.append(question, yes, no);

          back.addEventListener("click", () => chooser.click());
          chooser.addEventListener("change", () => {
            const file = chooser.files && chooser.files[0];
            chooser.value = "";
            if (!file) return;
            ask.hidden = true;
            during(async () => {
              const found = await input.onRead(file);
              question.textContent = found.ask;
              ask.hidden = false;
              return "";
            }).then(() => {
              if (!ask.hidden) yes.focus();
            });
          });
          no.addEventListener("click", () => {
            ask.hidden = true;
            say("");
            back.focus();
          });
          yes.addEventListener("click", () => {
            ask.hidden = true;
            during(() => input.onImport(say)).then(() => back.focus());
          });
          controls.push(back, yes, no);
          actions.append(back, chooser);
        }

        const backupPart = el("section", "keep-part");
        backupPart.append(
          el("h3", "keep-head", text.backupHead),
          el("p", "keep-hint", text.backupIntro),
          actions,
          ask,
          note
        );
        parts.push(backupPart);
      }

      const body = el("div", "plan-body");
      body.append(...parts);
      const block = el("details", "plan keep");
      block.open = input.open === true;
      block.append(el("summary", "", text.title), body);
      block.addEventListener("toggle", () => input.onToggle(block.open));
      input.host.replaceChildren(block);

      return {
        setValues: show,
        // Opens the panel at the first rate, for someone sent here to change one.
        focusRates() {
          block.open = true;
          const first = boxes.size ? boxes.values().next().value : assumed;
          block.scrollIntoView({ block: "center" });
          first.focus({ preventScroll: true });
          first.select();
        },
      };
    },
  });
})();
