/* Tool: figure-writer. Saves and deletes records wherever the page keeps
   them (see tools/storage.js).
     save    a figure's record, and the owner's private details beside it
     remove  both records of one figure
   The records are built by the shared contract, so what is saved always has
   the shape that every other tool reads. A failure carries a short code:
   unavailable, invalid, full or failed. */
(function () {
  "use strict";

  const { figureDoc, detailsDoc } = window.FigureContract;
  const ID = /^[A-Za-z0-9_\-.~:@+]{1,120}$/;

  function problem(code) {
    const error = new Error("figure-writer: " + code);
    error.code = code;
    return error;
  }

  function translate(error) {
    const code = error && error.code;
    if (code === "quota_exceeded") return problem("full");
    if (code === "invalid_argument" || code === "transform_error") return problem("invalid");
    if (
      code === "not_granted" ||
      code === "revoked" ||
      code === "capability_disabled" ||
      code === "capability_removed"
    ) {
      return problem("unavailable");
    }
    return problem("failed");
  }

  async function database() {
    let db = null;
    try {
      db = await window.FigureStorage.use("db");
    } catch (error) {
      db = null;
    }
    if (!db) throw problem("unavailable");
    return db;
  }

  // One write at a time, each finished before the next begins.
  async function save(db, input) {
    const figure = figureDoc(input.figure);
    if (!figure) throw problem("invalid");
    const details = detailsDoc(input.details);
    try {
      await db.doc("figures/" + input.id).set(figure);
      if (details) await db.doc("private/" + input.id).set(details);
      else await db.doc("private/" + input.id).delete();
    } catch (error) {
      throw translate(error);
    }
    return { id: input.id };
  }

  async function remove(db, input) {
    try {
      await db.doc("figures/" + input.id).delete();
      await db.doc("private/" + input.id).delete();
    } catch (error) {
      throw translate(error);
    }
    return { id: input.id };
  }

  window.FigureTools.register({
    name: "figure-writer",
    description: "Saves a figure and the owner's private details to the page's database, or deletes them.",
    async run(input) {
      if (typeof input.id !== "string" || !ID.test(input.id)) throw problem("invalid");
      const db = await database();
      if (input.action === "save") return save(db, input);
      if (input.action === "remove") return remove(db, input);
      throw new Error("figure-writer has no action " + input.action);
    },
  });
})();
