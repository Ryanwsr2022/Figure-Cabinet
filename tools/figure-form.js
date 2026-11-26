/* Tool: figure-form. The form for adding or editing one figure, shown in the
   page's dialog. It lays out the photo area and the fields, checks what was
   typed, and hands the result to the caller. The caller does the real work
   through three callbacks:
     onPhoto(file, say)   a chosen picture; resolves { cutout, photo, note }
     onRecut(say)         cut the figure out of the stored photo; same result
     onTouchUp(host, say) let the person fix the cutout by hand, drawing into
                          the element given; same result, or null if they
                          changed nothing
     onSave(result, say)  resolves when saved, or rejects with words to show
     onDelete()           resolves when deleted, or rejects with words to show
   Every value is written as text, never as markup. */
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

  // The fields in order. "span" is the share of a six-column row on a wide
  // screen, "narrow" the share on a phone.
  const BASIC = [
    { key: "name", span: 6, narrow: 6, required: true, max: 300 },
    { key: "character", span: 3, narrow: 6, list: "characters", max: 120 },
    { key: "work", span: 3, narrow: 6, list: "works", max: 120 },
    { key: "brand", span: 2, narrow: 6, list: "brands", max: 120 },
    { key: "scale", span: 2, narrow: 3, max: 20 },
    { key: "status", span: 2, narrow: 3, kind: "select" },
    { key: "heightMm", span: 2, narrow: 2, kind: "number" },
    { key: "widthMm", span: 2, narrow: 2, kind: "number" },
    { key: "depthMm", span: 2, narrow: 2, kind: "number" },
    { key: "sourceUrl", span: 6, narrow: 6, kind: "link", max: 2000 },
  ];
  const MORE = [
    { key: "nameOriginal", span: 6, narrow: 6, max: 300 },
    { key: "line", span: 3, narrow: 6, max: 120 },
    { key: "material", span: 3, narrow: 6, max: 120 },
    { key: "sculptor", span: 3, narrow: 6, max: 120 },
    { key: "releaseDate", span: 3, narrow: 6, max: 20 },
    { key: "listAmount", span: 3, narrow: 6, kind: "money", currency: "listCurrency" },
    { key: "jan", span: 3, narrow: 6, max: 20 },
  ];
  const MINE = [
    { key: "how", span: 2, narrow: 3, kind: "select" },
    { key: "date", span: 2, narrow: 3, kind: "date" },
    { key: "from", span: 2, narrow: 6, max: 120 },
    { key: "paidAmount", span: 3, narrow: 6, kind: "money", currency: "paidCurrency" },
    { key: "notes", span: 6, narrow: 6, kind: "area", max: 2000 },
  ];

  window.FigureTools.register({
    name: "figure-form",
    description: "Shows the form for adding or editing a figure, with its photo and cutout preview.",
    run(input) {
      const dialog = input.dialog;
      const text = input.text;
      const values = input.values || {};
      const lists = input.lists || {};
      const life = new AbortController();
      const on = (target, type, handler) =>
        target.addEventListener(type, handler, { signal: life.signal });

      const controls = {}; // key -> the input, select or textarea
      const errors = {}; // key -> the line of error text under it
      let busy = ""; // "", "photo", "save" or "delete"
      let shot = null; // { cutout, photo } canvases from a newly chosen picture
      let cover = input.picture ? input.picture.cover : "cutout";
      let touching = false; // the touch-up view is open in place of the fields

      /* ----- the photo area ----- */

      const stage = el("div", "drop-stage");
      const board = el("div", "drop-board");
      const drop = el("div", "drop");
      drop.append(stage, board);

      const status = el("p", "drop-status");
      status.setAttribute("aria-live", "polite");
      const say = (message) => {
        status.textContent = message || "";
      };

      const file = el("input", "visually-hidden");
      file.type = "file";
      file.id = "f-photo";
      file.accept = "image/*";
      file.tabIndex = -1;
      file.setAttribute("aria-hidden", "true");

      const pick = button("btn btn--quiet", "");
      pick.id = "f-photo-pick";
      const recut = button("btn btn--quiet", text.recut);
      recut.id = "f-photo-recut";
      const touch = button("btn btn--quiet", text.touchUp);
      touch.id = "f-photo-touch";

      const coverGroup = el("div", "seg-buttons");
      coverGroup.setAttribute("role", "group");
      coverGroup.setAttribute("aria-label", text.coverLabel);
      const coverCutout = button("", text.coverCutout);
      coverCutout.id = "f-cover-cutout";
      const coverPhoto = button("", text.coverPhoto);
      coverPhoto.id = "f-cover-photo";
      coverGroup.append(coverCutout, coverPhoto);
      const coverRow = el("div", "drop-cover");
      coverRow.append(el("span", "field-label", text.coverLabel), coverGroup);

      const actions = el("div", "drop-actions");
      actions.append(pick, recut, touch);
      const hint = el("p", "drop-hint", input.canStore ? text.photoHint : text.noStore);

      const photoPanel = el("section", "editor-photo");
      photoPanel.append(drop, status, coverRow, actions, file, hint);

      // What can be shown: a new picture's canvases, or the stored pictures.
      function available() {
        if (shot) return { cutout: Boolean(shot.cutout), photo: true };
        const stored = input.picture;
        return { cutout: Boolean(stored && stored.cutout), photo: Boolean(stored && stored.photo) };
      }

      function showPicture() {
        const have = available();
        if (cover === "cutout" && !have.cutout) cover = "photo";
        if (cover === "photo" && !have.photo) cover = "cutout";
        let node = null;
        if (shot) {
          node = cover === "cutout" ? shot.cutout : shot.photo;
        } else if (input.picture) {
          const address = cover === "cutout" ? input.picture.cutout : input.picture.photo;
          if (address) {
            node = el("img");
            node.alt = "";
            node.src = address;
          }
        }
        if (node) {
          node.className = cover === "cutout" ? "drop-figure drop-figure--cut" : "drop-figure";
          stage.replaceChildren(node);
        } else {
          stage.replaceChildren(el("p", "drop-empty", text.noPhoto));
        }
        drop.classList.toggle("drop--filled", Boolean(node));
        coverRow.hidden = !(have.cutout && have.photo);
        coverCutout.setAttribute("aria-pressed", cover === "cutout" ? "true" : "false");
        coverPhoto.setAttribute("aria-pressed", cover === "photo" ? "true" : "false");
        pick.textContent = have.cutout || have.photo ? text.photoReplace : text.photoChoose;
        recut.hidden = !(input.onRecut && !shot && have.photo && !have.cutout);
        touch.hidden = !(input.onTouchUp && have.photo);
        actions.hidden = !input.canStore;
      }

      async function takePicture(work) {
        if (busy || !input.canStore) return;
        setBusy("photo");
        showError("");
        try {
          const result = await work();
          if (result) {
            shot = { cutout: result.cutout || null, photo: result.photo };
            cover = shot.cutout ? "cutout" : "photo";
            say(result.note);
          } else {
            say("");
          }
        } catch (error) {
          say((error && error.userMessage) || text.photoFailed);
        } finally {
          setBusy("");
          showPicture();
        }
      }

      on(pick, "click", () => file.click());
      on(file, "change", () => {
        const chosen = file.files && file.files[0];
        file.value = "";
        if (chosen) takePicture(() => input.onPhoto(chosen, say));
      });
      on(recut, "click", () => takePicture(() => input.onRecut(say)));
      // Touching up takes over the form's space until the person is done.
      on(touch, "click", () =>
        takePicture(async () => {
          touching = true;
          body.hidden = true;
          foot.hidden = true;
          touchHost.hidden = false;
          shut.hidden = true;
          title.textContent = text.touchTitle;
          try {
            return await input.onTouchUp(touchHost, say);
          } finally {
            touching = false;
            touchHost.hidden = true;
            touchHost.replaceChildren();
            body.hidden = false;
            foot.hidden = false;
            shut.hidden = false;
            title.textContent = input.mode === "edit" ? text.editTitle : text.addTitle;
            touch.focus();
          }
        })
      );
      on(coverCutout, "click", () => {
        cover = "cutout";
        showPicture();
      });
      on(coverPhoto, "click", () => {
        cover = "photo";
        showPicture();
      });
      on(drop, "dragover", (event) => {
        if (!input.canStore) return;
        event.preventDefault();
        drop.classList.add("drop--over");
      });
      on(drop, "dragleave", () => drop.classList.remove("drop--over"));
      on(drop, "drop", (event) => {
        drop.classList.remove("drop--over");
        const dropped = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        if (!dropped) return;
        event.preventDefault();
        takePicture(() => input.onPhoto(dropped, say));
      });
      on(dialog, "paste", (event) => {
        const pasted = Array.from((event.clipboardData && event.clipboardData.files) || []).find(
          (item) => item.type.startsWith("image/")
        );
        if (!pasted) return;
        event.preventDefault();
        takePicture(() => input.onPhoto(pasted, say));
      });

      /* ----- the fields ----- */

      function options(select, pairs, value) {
        for (const [optionValue, label] of pairs) {
          const option = el("option", "", label);
          option.value = optionValue;
          select.appendChild(option);
        }
        select.value = value;
      }

      function control(spec) {
        const id = "f-" + spec.key;
        let node = null;
        if (spec.kind === "select") {
          node = el("select");
          const pairs =
            spec.key === "status"
              ? text.statusOptions
              : [["", text.howNone]].concat(text.howOptions);
          options(node, pairs, values[spec.key] || pairs[0][0]);
        } else if (spec.kind === "area") {
          node = el("textarea");
          node.rows = 3;
          node.value = values[spec.key] || "";
        } else {
          node = el("input");
          node.type = spec.kind === "date" ? "date" : "text";
          if (spec.kind === "number" || spec.kind === "money") node.inputMode = "decimal";
          if (spec.kind === "link") node.inputMode = "url";
          node.value = values[spec.key] || "";
          node.autocomplete = "off";
          if (spec.kind !== "date") node.spellcheck = false;
          if (text.placeholders[spec.key]) node.placeholder = text.placeholders[spec.key];
          if (spec.list && lists[spec.list] && lists[spec.list].length) {
            const list = el("datalist");
            list.id = id + "-list";
            for (const entry of lists[spec.list]) {
              const option = el("option");
              option.value = entry;
              list.appendChild(option);
            }
            node.setAttribute("list", list.id);
            controls[spec.key + ":list"] = list;
          }
        }
        if (spec.max) node.maxLength = spec.max;
        if (spec.required) node.required = true;
        node.id = id;
        controls[spec.key] = node;
        return node;
      }

      function field(spec) {
        const wrap = el("div", "field span-" + spec.span + " narrow-" + spec.narrow);
        const label = el("label", "field-label", text.fields[spec.key]);
        label.htmlFor = "f-" + spec.key;
        const node = control(spec);
        wrap.append(label);
        if (spec.kind === "money") {
          const row = el("div", "money");
          const currency = el("select");
          currency.id = "f-" + spec.currency;
          currency.setAttribute("aria-label", text.fields[spec.currency]);
          options(
            currency,
            (lists.currencies || []).map((code) => [code, code]),
            values[spec.currency] || (lists.currencies || [""])[0]
          );
          controls[spec.currency] = currency;
          row.append(node, currency);
          wrap.append(row);
        } else {
          wrap.append(node);
        }
        if (controls[spec.key + ":list"]) wrap.append(controls[spec.key + ":list"]);
        const error = el("p", "field-error");
        error.id = "f-" + spec.key + "-error";
        error.hidden = true;
        errors[spec.key] = error;
        wrap.append(error);
        return wrap;
      }

      function grid(specs) {
        const node = el("div", "field-grid");
        for (const spec of specs) node.appendChild(field(spec));
        return node;
      }

      const more = el("details", "editor-more");
      more.id = "f-more";
      more.append(el("summary", "", text.moreDetails), grid(MORE));
      more.open = MORE.some((spec) => values[spec.key]);

      const mineHead = el("h3", "editor-section", text.myDetails);
      const fieldsPanel = el("section", "editor-fields");
      fieldsPanel.append(
        grid(BASIC),
        more,
        mineHead,
        el("p", "editor-note", text.privateFormHint),
        grid(MINE)
      );

      /* ----- checking and collecting ----- */

      function collect() {
        const result = {};
        for (const key of Object.keys(controls)) {
          if (key.endsWith(":list")) continue;
          result[key] = controls[key].value.trim();
        }
        return result;
      }

      function check(result) {
        const problems = {};
        if (!result.name) problems.name = text.errors.nameRequired;
        for (const spec of BASIC.concat(MORE, MINE)) {
          const value = result[spec.key];
          if (!value) continue;
          if (spec.kind === "number" || spec.kind === "money") {
            const number = Number(value.replace(",", "."));
            if (!Number.isFinite(number) || number <= 0) problems[spec.key] = text.errors.number;
            else result[spec.key] = String(number);
          }
          if (spec.kind === "link" && !/^https?:\/\/\S+$/i.test(value)) {
            problems[spec.key] = text.errors.link;
          }
        }
        return problems;
      }

      function showProblems(problems) {
        let first = null;
        for (const key of Object.keys(errors)) {
          const message = problems[key] || "";
          errors[key].textContent = message;
          errors[key].hidden = !message;
          const node = controls[key];
          if (message) {
            node.setAttribute("aria-invalid", "true");
            node.setAttribute("aria-describedby", errors[key].id);
            if (!first) first = node;
          } else {
            node.removeAttribute("aria-invalid");
            node.removeAttribute("aria-describedby");
          }
        }
        if (first) {
          const fold = first.closest("details");
          if (fold) fold.open = true;
          first.focus();
        }
        return !first;
      }

      /* ----- the bar at the bottom ----- */

      const failure = el("p", "editor-error");
      failure.setAttribute("role", "alert");
      failure.hidden = true;
      function showError(message) {
        failure.textContent = message || "";
        failure.hidden = !message;
      }

      const save = el("button", "btn", text.save);
      save.type = "submit";
      save.id = "f-save";
      const cancel = button("btn btn--quiet", text.cancel);
      cancel.id = "f-cancel";
      const remove = button("btn btn--danger", text.remove);
      remove.id = "f-delete";
      remove.hidden = !input.onDelete;
      const sure = el("div", "editor-sure");
      sure.hidden = true;
      const yes = button("btn btn--danger", text.removeYes);
      yes.id = "f-delete-yes";
      const no = button("btn btn--quiet", text.removeNo);
      no.id = "f-delete-no";
      sure.append(el("span", "", text.removeAsk), yes, no);

      const buttons = el("div", "editor-buttons");
      buttons.append(remove, cancel, save);
      const foot = el("footer", "editor-foot");
      foot.append(failure, sure, buttons);

      function setBusy(what) {
        busy = what;
        const locked = Boolean(what);
        for (const node of [save, cancel, remove, yes, no, pick, recut, touch, coverCutout, coverPhoto]) {
          node.disabled = locked;
        }
        save.textContent = what === "save" ? text.saving : text.save;
        yes.textContent = what === "delete" ? text.removing : text.removeYes;
        drop.classList.toggle("drop--busy", what === "photo");
        form.setAttribute("aria-busy", locked ? "true" : "false");
      }

      const close = () => {
        if (dialog.open) dialog.close();
      };

      on(cancel, "click", close);
      on(remove, "click", () => {
        showError("");
        buttons.hidden = true;
        sure.hidden = false;
        no.focus();
      });
      on(no, "click", () => {
        sure.hidden = true;
        buttons.hidden = false;
        remove.focus();
      });
      on(yes, "click", async () => {
        if (busy) return;
        setBusy("delete");
        try {
          await input.onDelete();
          setBusy("");
          close();
        } catch (error) {
          setBusy("");
          sure.hidden = true;
          buttons.hidden = false;
          showError((error && error.userMessage) || text.saveFailed);
        }
      });

      /* ----- putting it together ----- */

      const title = el("h2", "editor-title", input.mode === "edit" ? text.editTitle : text.addTitle);
      title.id = "editor-title";
      const shut = button("viewer-close", "×");
      shut.setAttribute("aria-label", text.close);
      on(shut, "click", close);
      const head = el("header", "editor-head");
      head.append(title, shut);

      const body = el("div", "editor-body");
      body.append(photoPanel, fieldsPanel);
      const touchHost = el("div", "editor-touch");
      touchHost.hidden = true;

      const form = el("form", "editor-form");
      form.id = "editor-form";
      form.noValidate = true;
      form.append(head, body, touchHost, foot);

      on(form, "submit", async (event) => {
        event.preventDefault();
        if (busy) return;
        showError("");
        const result = collect();
        if (!showProblems(check(result))) return;
        setBusy("save");
        try {
          await input.onSave({ values: result, cover, changed: Boolean(shot) }, say);
          setBusy("");
          close();
        } catch (error) {
          setBusy("");
          say("");
          showError((error && error.userMessage) || text.saveFailed);
        }
      });
      // Esc must not throw away a save that is under way, or a touch-up.
      on(dialog, "cancel", (event) => {
        if (busy === "save" || busy === "delete" || touching) event.preventDefault();
      });
      on(dialog, "close", () => {
        life.abort();
        dialog.replaceChildren();
        if (input.onClose) input.onClose();
      });

      dialog.replaceChildren(form);
      showPicture();
      if (!dialog.open) dialog.showModal();
      body.scrollTop = 0;
      // The form may be asked to start at one field, such as a price, or at
      // the picture. What is already in a field is selected, so that typing
      // replaces it.
      const wanted =
        input.focus === "picture" && input.canStore ? pick : input.focus ? controls[input.focus] : null;
      if (wanted) {
        const fold = wanted.closest("details");
        if (fold) fold.open = true;
        wanted.focus();
        if (typeof wanted.select === "function") wanted.select();
      } else {
        (input.mode === "edit" || !input.canStore ? controls.name : pick).focus();
      }
      return { close };
    },
  });
})();
