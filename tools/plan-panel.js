/* Tool: plan-panel. Puts the shelf plan on the page: a line that opens it,
   the few choices that go into it, and below them whatever the main control
   hands over to show (the recommended sizes, the drawing, the figures whose
   size is worth checking). It works nothing out itself.

   In:  host      the element to fill
        text      the words to use
        settings  { maxHeightCm, widthCm (0 = find it), spacing, series,
                    preorders, plush }
        open      whether the plan starts opened
        onToggle(open), onChange(settings), onFigure(id, place), onSave()
   Out: { show(view), status(words), pictureWidth(), focusRow(id, place),
          saveNote(words) }
        view: { status, headline, facts, picture, caption, save, check }
        check: { lead, rows: [{ id, name, note, url }] } */
(function () {
  "use strict";

  const MIN_PICTURE = 640; // narrower than this, the measurements cannot be read

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function whole(value, least, most) {
    const number = Math.round(Number(String(value).trim().replace(",", ".")));
    if (!Number.isFinite(number) || number <= 0) return 0;
    return Math.min(most, Math.max(least, number));
  }

  window.FigureTools.register({
    name: "plan-panel",
    description: "Shows the shelf plan: its choices, the recommended sizes, the drawing and the sizes worth checking.",
    run(input) {
      const text = input.text;
      const first = input.settings || {};

      const form = el("form", "plan-options");
      form.noValidate = true;
      const field = (label, node) => {
        const wrap = el("label", "field");
        wrap.append(el("span", "field-label", label), node);
        form.appendChild(wrap);
        return node;
      };
      const number = (label, value, hint) => {
        const node = el("input");
        node.type = "text";
        node.inputMode = "numeric";
        node.autocomplete = "off";
        node.maxLength = 4;
        node.value = value ? String(value) : "";
        if (hint) node.placeholder = hint;
        return field(label, node);
      };
      const tick = (label, on) => {
        const wrap = el("label", "plan-tick");
        const node = el("input");
        node.type = "checkbox";
        node.checked = on === true;
        wrap.append(node, el("span", "", label));
        form.appendChild(wrap);
        return node;
      };

      const maxHeight = number(text.maxHeight, first.maxHeightCm);
      const width = number(text.width, first.widthCm, text.widthAuto);
      const spacing = field(text.spacing, el("select"));
      for (const key of Object.keys(text.spacingOptions)) {
        const option = el("option", "", text.spacingOptions[key]);
        option.value = key;
        spacing.appendChild(option);
      }
      spacing.value = text.spacingOptions[first.spacing] ? first.spacing : "comfortable";
      const series = tick(text.series, first.series);
      const preorders = tick(text.preorders, first.preorders !== false);
      const plush = tick(text.plush, first.plush !== false);

      const status = el("p", "plan-status");
      status.setAttribute("role", "status");
      status.hidden = true;
      const result = el("div", "plan-result");
      const body = el("div", "plan-body");
      body.append(form, status, result);
      const block = el("details", "plan");
      block.open = input.open === true;
      block.append(el("summary", "", text.title), body);
      input.host.replaceChildren(block);

      const read = () => ({
        maxHeightCm: whole(maxHeight.value, 60, 400) || 200,
        widthCm: whole(width.value, 40, 600),
        spacing: spacing.value,
        series: series.checked,
        preorders: preorders.checked,
        plush: plush.checked,
      });
      const changed = () => {
        const now = read();
        maxHeight.value = String(now.maxHeightCm);
        width.value = now.widthCm ? String(now.widthCm) : "";
        input.onChange(now);
      };
      form.addEventListener("submit", (event) => event.preventDefault());
      form.addEventListener("change", changed);
      // Enter in a number box takes the number, as leaving the box does.
      form.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.target.tagName !== "INPUT" || event.target.type !== "text") return;
        event.preventDefault();
        changed();
      });
      block.addEventListener("toggle", () => input.onToggle(block.open));
      result.addEventListener("click", (event) => {
        const row = event.target.closest("button[data-size]");
        if (row) {
          const place = Array.from(result.querySelectorAll("button[data-size]")).indexOf(row);
          input.onFigure(row.dataset.size, place);
        } else if (event.target.closest("button[data-save]")) {
          input.onSave();
        }
      });

      let frame = null; // the element the drawing sits in
      let note = null; // the line beside the save button

      return {
        show(view) {
          status.textContent = view.status || "";
          status.hidden = !view.status;
          const parts = [];
          frame = null;
          note = null;
          if (view.headline) parts.push(el("p", "plan-headline", view.headline));
          if (view.facts && view.facts.length) {
            const list = el("ul", "plan-facts");
            for (const fact of view.facts) list.appendChild(el("li", "", fact));
            parts.push(list);
          }
          if (view.picture) {
            frame = el("div", "plan-picture");
            view.picture.setAttribute("role", "img");
            view.picture.setAttribute("aria-label", text.alt);
            frame.appendChild(view.picture);
            parts.push(frame);
            if (view.caption) parts.push(el("p", "plan-caption", view.caption));
          }
          if (view.save) {
            const row = el("div", "plan-save");
            const save = el("button", "btn btn--quiet", view.save);
            save.type = "button";
            save.dataset.save = "true";
            note = el("span", "plan-save-note");
            note.setAttribute("role", "status");
            row.append(save, note);
            parts.push(row);
          }
          if (view.check && view.check.rows.length) {
            const lead = el("p", "worth-lead", view.check.lead);
            lead.id = "plan-check-lead";
            const list = el("ul", "worth-figures");
            list.setAttribute("aria-labelledby", lead.id);
            for (const row of view.check.rows) {
              const open = el("button", "worth-figure");
              open.type = "button";
              open.dataset.size = row.id;
              const thumb = el("span", "worth-thumb");
              if (row.url) {
                const photo = el("img");
                photo.alt = "";
                photo.loading = "lazy";
                photo.decoding = "async";
                photo.addEventListener("error", () => photo.remove(), { once: true });
                photo.src = row.url;
                thumb.appendChild(photo);
              }
              const name = el("span", "worth-name", row.name);
              name.appendChild(el("span", "worth-note", row.note));
              open.append(thumb, name);
              const item = el("li");
              item.appendChild(open);
              list.appendChild(item);
            }
            const section = el("div", "worth-section");
            section.append(lead, list);
            parts.push(section);
          }
          result.replaceChildren(...parts);
        },
        // How wide the drawing should be made. On a narrow screen it is wider
        // than the page and slides sideways inside its frame.
        pictureWidth() {
          // The frame's own lines take two pixels of the room there is.
          const room = frame ? frame.clientWidth : result.clientWidth - 2;
          return Math.max(MIN_PICTURE, Math.floor(room));
        },
        // The same figure if it is still listed, else the one that took its
        // place, else the line that opens the plan.
        focusRow(id, place) {
          const rows = Array.from(result.querySelectorAll("button[data-size]"));
          const target =
            rows.find((row) => row.dataset.size === id) ||
            rows[Math.min(place, rows.length - 1)] ||
            block.querySelector("summary");
          if (target) target.focus({ preventScroll: true });
        },
        saveNote(words) {
          if (note) note.textContent = words || "";
        },
        // A line of progress, without touching what is shown below it.
        status(words) {
          status.textContent = words || "";
          status.hidden = !words;
        },
      };
    },
  });
})();
