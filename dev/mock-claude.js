/* Local preview only. Stands in for the claude.ai viewer so the page can be
   tried on this computer, including adding, editing and deleting figures.
   Never published. Pictures are kept by scripts/dev_server.py.
   Add to the address:
     ?mock=empty     an empty cabinet
     ?mock=none      the collection cannot be loaded
     ?mock=viewer    a visitor who can look but not change anything
     ?mock=failsave  the first save fails, the next one works */
(function () {
  "use strict";

  const mode = new URLSearchParams(window.location.search).get("mock") || "";
  const sample = mode === "empty" ? { figures: {}, private: {} } : window.SAMPLE_DATA;
  const store = {
    figures: Object.assign({}, sample.figures),
    private: Object.assign({}, sample.private),
    settings: Object.assign({}, sample.settings || {}),
  };
  const listeners = { figures: new Set(), private: new Set() };
  const metadata = { fromCache: false, hasPendingWrites: false };
  // Waits without timers, which a page in the background holds back.
  function wait(ms) {
    return new Promise((resolve) => {
      const started = performance.now();
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        if (performance.now() - started >= ms) {
          channel.port1.close();
          resolve();
        } else {
          channel.port2.postMessage(0);
        }
      };
      channel.port2.postMessage(0);
    });
  }
  let failNextSave = mode === "failsave";

  function snapshot(name) {
    const collection = store[name] || {};
    const docs = Object.keys(collection)
      .sort()
      .map((id) => ({ id, exists: true, data: () => collection[id], metadata }));
    return { docs, size: docs.length, empty: docs.length === 0, docChanges: () => [], metadata };
  }

  function tell(name) {
    for (const next of listeners[name] || []) wait(0).then(() => next(snapshot(name)));
  }

  function doc(path) {
    const parts = path.split("/");
    if (parts.length !== 2) throw new TypeError("mock: a document path is collection/id");
    const [name, id] = parts;
    if (!store[name]) store[name] = {};
    return {
      id,
      path,
      async get() {
        const data = store[name][id];
        return { id, exists: data !== undefined, data: () => data, metadata };
      },
      async set(data) {
        await wait(300);
        if (failNextSave && name === "figures") {
          failNextSave = false;
          throw { code: "unavailable", message: "mock: the first save fails" };
        }
        store[name][id] = JSON.parse(JSON.stringify(data));
        tell(name);
      },
      async update(data) {
        await wait(100);
        if (store[name][id] === undefined) throw { code: "invalid_argument", message: "mock: no such document" };
        store[name][id] = Object.assign({}, store[name][id], JSON.parse(JSON.stringify(data)));
        tell(name);
      },
      async delete() {
        await wait(100);
        delete store[name][id];
        tell(name);
      },
    };
  }

  function collection(name) {
    if (!listeners[name]) listeners[name] = new Set();
    const self = {
      path: name,
      where: () => self,
      orderBy: () => self,
      limit: () => self,
      doc: (id) => doc(name + "/" + id),
      get: () => Promise.resolve(snapshot(name)),
      onSnapshot(next) {
        listeners[name].add(next);
        wait(120).then(() => {
          if (listeners[name].has(next)) next(snapshot(name));
        });
        return () => listeners[name].delete(next);
      },
    };
    return self;
  }

  const assets = Object.freeze({
    async upload(blob) {
      const response = await fetch("/_blob", {
        method: "POST",
        headers: { "Content-Type": blob.type },
        body: blob,
      });
      const body = await response.json();
      if (!response.ok) throw { code: body.code || "upstream_error", message: "mock upload failed" };
      return {
        id: body.id,
        url: "/_blob/" + body.id,
        sizeBytes: body.sizeBytes,
        contentType: body.contentType,
      };
    },
    async list() {
      return { assets: [], usage: { files: 0, bytes: 0, maxFiles: 5000, maxBytes: 1073741824 } };
    },
    async delete(id) {
      const response = await fetch("/_blob/" + id, { method: "DELETE" });
      return response.json();
    },
  });

  const canChange = mode !== "viewer";
  const capabilities = {
    db: Object.freeze({ doc, collection }),
    user: Object.freeze({
      isOwner: () => Promise.resolve(canChange),
      canEdit: () => Promise.resolve(canChange),
      can: () => Promise.resolve(canChange),
    }),
    assets: canChange ? assets : null,
    // Keeps the last file handed over, so that a local check can look at it.
    downloads: Object.freeze({
      async save(request) {
        window.MOCK_SAVED = { filename: request.filename, data: request.data };
        return { status: "saved" };
      },
    }),
  };

  window.claude = {
    use(name) {
      return Promise.resolve(mode === "none" ? null : capabilities[name] || null);
    },
  };
  // Lets a local check look at what was saved.
  window.MOCK_STORE = store;
})();
