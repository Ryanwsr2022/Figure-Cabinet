/* The storage switch. Everything the page keeps (the records, the picture
   files) and the two things it asks about its viewer go through here, so that
   the same page can run in two places:
     inside Claude   on the page's own database and picture store there
     anywhere else   on the browser's own storage (tools/browser-storage.js)
   The page is inside Claude when the viewer there has handed it "claude".

   A place offers its things through use(name), which gives the thing, or null
   when it is not to be had here:
     "db"         collection(name).limit(n).onSnapshot(next, fail) -> stop()
                  doc("collection/id").set(data) and .delete()
                  A snapshot is { docs: [{ id, exists, data() }], metadata }.
     "assets"     upload(blob) -> { id, sizeBytes, contentType };  delete(id)
     "user"       isOwner() and canEdit()
     "downloads"  save({ filename, data }), which hands the viewer a file
   and through pictureUrl(id), the address at which a stored picture can be
   shown. No other tool knows which place it is talking to. */
(function () {
  "use strict";

  const places = new Map();
  const insideClaude = () => Boolean(window.claude && typeof window.claude.use === "function");

  places.set("claude", {
    use: (name) => window.claude.use(name),
    pictureUrl: (id) => "/_blob/" + id,
  });

  // Asked afresh each time: the answer is cheap and never goes stale.
  const here = () => (insideClaude() ? places.get("claude") : places.get("browser") || null);

  window.FigureStorage = Object.freeze({
    // Another place puts itself forward. Only "browser" is asked for today.
    offer(name, place) {
      if (!place || typeof place.use !== "function" || typeof place.pictureUrl !== "function") {
        throw new TypeError("A place to keep things needs use and pictureUrl");
      }
      places.set(name, place);
    },
    // "claude", "browser", or "none" when there is nowhere to keep anything.
    kind() {
      if (insideClaude()) return "claude";
      return places.has("browser") ? "browser" : "none";
    },
    use(name) {
      const place = here();
      if (!place) return Promise.resolve(null);
      return Promise.resolve().then(() => place.use(name));
    },
    pictureUrl(id) {
      const place = here();
      return place ? place.pictureUrl(id) : "";
    },
  });

  window.FigureTools.register({
    name: "storage",
    description: "Says where the page keeps its records and pictures, and hands out the way to them.",
    run(input) {
      if (input && input.want) return window.FigureStorage.use(input.want);
      return { kind: window.FigureStorage.kind() };
    },
  });
})();
