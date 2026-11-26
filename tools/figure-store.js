/* Tool: figure-store. It reads the figures, and the owner's private details,
   from wherever the page keeps them (see tools/storage.js) and keeps them
   live. Three collections:
     figures/<id>     what a figure is (readable by anyone who can open the page)
     private/<id>     how the owner got it (hidden from viewers by the page's rules)
     settings/value   exchange rates and the like for the value estimate
   It reports what it has through onData and how the loading is going through
   onState: loading, ready, slow, stale, unavailable or error. */
(function () {
  "use strict";

  const { normalizeFigure, normalizeDetails, normalizeValueSettings } = window.FigureContract;
  const LOAD_LIMIT_MS = 10000;
  const MAX_DOCS = 1000;

  window.FigureTools.register({
    name: "figure-store",
    description: "Reads the figures and the owner's private details from the page's database, and keeps them live.",
    run(input) {
      const onData = input.onData;
      const onState = input.onState;
      const unsubscribe = [];
      let stopped = false;
      let confirmed = false; // the store has answered in full
      let figuresLoaded = false; // any list of figures has arrived, even a saved copy
      let figures = [];
      let details = new Map();
      let settings = null; // null until the page's own settings have been read

      const emit = () => onData({ figures, details, settings, figuresLoaded });
      const settle = (status) => {
        confirmed = true;
        clearTimeout(timer);
        onState(status);
      };
      // The store can stay silent when it cannot be reached, so say so after a while.
      const timer = setTimeout(() => {
        if (!stopped && !confirmed) onState(figuresLoaded ? "stale" : "slow");
      }, LOAD_LIMIT_MS);

      const stop = () => {
        stopped = true;
        clearTimeout(timer);
        for (const off of unsubscribe) off();
      };

      onState("loading");
      window.FigureStorage.use("db").then(
        (db) => {
          if (stopped) return;
          if (!db) {
            settle("unavailable");
            return;
          }
          unsubscribe.push(
            db
              .collection("figures")
              .limit(MAX_DOCS)
              .onSnapshot(
                (snapshot) => {
                  figures = snapshot.docs
                    .filter((doc) => doc.exists)
                    .map((doc) => normalizeFigure(doc.id, doc.data()));
                  figuresLoaded = true;
                  emit();
                  if (!snapshot.metadata || !snapshot.metadata.fromCache) settle("ready");
                },
                () => settle("error")
              )
          );
          unsubscribe.push(
            db
              .collection("private")
              .limit(MAX_DOCS)
              .onSnapshot(
                (snapshot) => {
                  details = new Map(
                    snapshot.docs
                      .filter((doc) => doc.exists)
                      .map((doc) => [doc.id, normalizeDetails(doc.data())])
                  );
                  emit();
                },
                () => {
                  /* Private details are optional; the cabinet works without them. */
                }
              )
          );
          unsubscribe.push(
            db
              .collection("settings")
              .limit(20)
              .onSnapshot(
                (snapshot) => {
                  const found = snapshot.docs.find((doc) => doc.exists && doc.id === "value");
                  settings = found ? normalizeValueSettings(found.data()) : null;
                  emit();
                },
                () => {
                  /* Without them the value estimate uses the rates built into the page. */
                }
              )
          );
        },
        () => {
          if (!stopped) settle("unavailable");
        }
      );

      return { stop };
    },
  });
})();
