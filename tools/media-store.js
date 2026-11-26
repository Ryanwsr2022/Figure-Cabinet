/* Tool: media-store. Keeps picture files wherever the page keeps its things
   (see tools/storage.js).
     available  can this viewer store pictures here? (only people who can
                edit the page can)
     upload     a picture file in; its lasting id out
     read       an id in; the stored file out, as it was stored
     remove     an id in; the stored file is deleted for good
   A failure carries a short code the main control turns into words:
   unavailable, too_large, full, busy or failed. */
(function () {
  "use strict";

  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function problem(code) {
    const error = new Error("media-store: " + code);
    error.code = code;
    return error;
  }

  function translate(error) {
    const code = error && error.code;
    if (code === "too_large") return problem("too_large");
    if (code === "quota_or_state") return problem("full");
    if (code === "rate_limited") return problem("busy");
    if (code === "not_granted" || code === "capability_disabled" || code === "capability_removed") {
      return problem("unavailable");
    }
    return problem("failed");
  }

  async function assets() {
    try {
      return await window.FigureStorage.use("assets");
    } catch (error) {
      return null;
    }
  }

  async function upload(store, blob) {
    try {
      return await store.upload(blob);
    } catch (error) {
      if (!error || error.code !== "store_unavailable") throw translate(error);
    }
    // The store asked for one more try after a short wait.
    await pause(1200);
    try {
      return await store.upload(blob);
    } catch (error) {
      throw translate(error);
    }
  }

  // A stored picture is read from the address it is shown at, so reading
  // works for anyone who can see it, whether or not they may store one.
  async function read(id) {
    const address = window.FigureStorage.pictureUrl(String(id || ""));
    if (!address) throw problem("failed");
    try {
      const response = await fetch(address);
      if (!response.ok) throw new Error("status " + response.status);
      const blob = await response.blob();
      if (!blob.size) throw new Error("empty");
      return blob;
    } catch (error) {
      throw problem("failed");
    }
  }

  window.FigureTools.register({
    name: "media-store",
    description: "Stores picture files with the page, hands them back, and deletes them again.",
    async run(input) {
      if (input.action === "read") return read(input.id);
      const store = await assets();
      if (input.action === "available") return Boolean(store);
      if (!store) throw problem("unavailable");
      if (input.action === "upload") {
        const stored = await upload(store, input.blob);
        return { id: stored.id, sizeBytes: stored.sizeBytes, contentType: stored.contentType };
      }
      if (input.action === "remove") {
        try {
          await store.delete(input.id);
          return true;
        } catch (error) {
          return false; // a leftover file is harmless; the record no longer points at it
        }
      }
      throw new Error("media-store has no action " + input.action);
    },
  });
})();
