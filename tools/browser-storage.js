/* Tool: browser-storage. Keeps the collection in this browser's own storage,
   for when the page runs outside Claude: the records in one store and the
   picture files in another, both on this device and nowhere else. It offers
   the storage switch the same things Claude's storage does (tools/storage.js),
   so no other tool can tell the difference.

   Everything kept is read into memory when the storage is first asked for:
   the page shows all of it anyway, and a stored picture needs an address the
   page can show before the first record is drawn. Another tab showing the
   same collection is told when something changes.

     usage   how much is kept: { documents, pictures, bytes } */
(function () {
  "use strict";

  // A page that wants its own, separate storage sets this before loading.
  const NAME = window.FigureStorageName || "figure-cabinet";
  const DOCS = "docs"; // one record each, under "collection/id"
  const PICTURES = "pictures"; // one picture file each, under its id

  const docs = new Map(); // "collection/id" -> the record
  const urls = new Map(); // picture id -> an address the page can show
  const sizes = new Map(); // picture id -> its size in bytes
  const watchers = new Set(); // { collection, limit, next }
  let opening = null; // the database, opened and read, as a promise
  let channel = null; // tells the other tabs
  let askedToKeep = false;

  const copy = (value) => JSON.parse(JSON.stringify(value));

  function problem(code, detail) {
    const error = new Error("browser-storage: " + (detail || code));
    error.code = code;
    return error;
  }

  const answer = (request) =>
    new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  const finished = (transaction) =>
    new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });

  // Everything kept, into memory. Pictures already known keep their address.
  async function read(db) {
    const transaction = db.transaction([DOCS, PICTURES], "readonly");
    const [records, pictures] = await Promise.all([
      answer(transaction.objectStore(DOCS).getAll()),
      answer(transaction.objectStore(PICTURES).getAll()),
    ]);
    docs.clear();
    for (const record of records) docs.set(record.path, record.data);
    const kept = new Set();
    for (const picture of pictures) {
      kept.add(picture.id);
      sizes.set(picture.id, picture.blob.size);
      if (!urls.has(picture.id)) urls.set(picture.id, URL.createObjectURL(picture.blob));
    }
    for (const id of Array.from(urls.keys())) {
      if (kept.has(id)) continue;
      URL.revokeObjectURL(urls.get(id));
      urls.delete(id);
      sizes.delete(id);
    }
    return db;
  }

  function snapshot(collection, limit) {
    const prefix = collection + "/";
    const found = [];
    for (const [path, data] of docs) {
      if (!path.startsWith(prefix)) continue;
      found.push({ id: path.slice(prefix.length), exists: true, data: () => copy(data) });
    }
    found.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return { docs: limit ? found.slice(0, limit) : found, metadata: { fromCache: false } };
  }

  // Tells whoever watches a collection (or, with no name, everyone).
  function tell(collection) {
    for (const watcher of Array.from(watchers)) {
      if (collection && watcher.collection !== collection) continue;
      watcher.next(snapshot(watcher.collection, watcher.limit));
    }
  }

  function open() {
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(problem("unavailable"));
        return;
      }
      const request = window.indexedDB.open(NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DOCS)) db.createObjectStore(DOCS, { keyPath: "path" });
        if (!db.objectStoreNames.contains(PICTURES)) db.createObjectStore(PICTURES, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || problem("unavailable"));
      request.onblocked = () => reject(problem("unavailable"));
    })
      .then(read)
      .then((db) => {
        // When another tab changes the collection, read it again and say so.
        if (typeof BroadcastChannel === "function") {
          channel = new BroadcastChannel(NAME);
          channel.onmessage = () => {
            read(db).then(
              () => tell(""),
              () => {
                /* the next change will be read instead */
              }
            );
          };
        }
        return db;
      });
    // A browser that refuses once may be asked again later.
    opening.catch(() => {
      opening = null;
    });
    return opening;
  }

  // One change to one store, finished before anything is said about it.
  // "full" is the code to fail with when the browser has no room left.
  async function write(store, change, full) {
    const db = await open();
    try {
      const transaction = db.transaction(store, "readwrite");
      change(transaction.objectStore(store));
      await finished(transaction);
    } catch (error) {
      const noRoom = error && error.name === "QuotaExceededError";
      throw problem(noRoom ? full : "failed", error && error.message);
    }
    // Ask the browser, once, not to clear this collection when space runs low.
    if (!askedToKeep && navigator.storage && typeof navigator.storage.persist === "function") {
      askedToKeep = true;
      navigator.storage.persist().catch(() => {});
    }
    if (channel) channel.postMessage("changed");
  }

  const database = {
    collection(name) {
      const query = (limit) => ({
        limit: (most) => query(most),
        onSnapshot(next, fail) {
          const watcher = { collection: name, limit, next };
          watchers.add(watcher);
          open().then(
            () => {
              if (watchers.has(watcher)) next(snapshot(name, limit));
            },
            (error) => {
              if (watchers.has(watcher) && typeof fail === "function") fail(error);
            }
          );
          return () => watchers.delete(watcher);
        },
      });
      return query(0);
    },
    doc(path) {
      const parts = String(path).split("/");
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        throw problem("invalid_argument", "a record is kept under collection/id");
      }
      return {
        async set(data) {
          const kept = copy(data);
          await write(DOCS, (store) => store.put({ path, data: kept }), "quota_exceeded");
          docs.set(path, kept);
          tell(parts[0]);
        },
        async delete() {
          await write(DOCS, (store) => store.delete(path), "quota_exceeded");
          docs.delete(path);
          tell(parts[0]);
        },
      };
    },
  };

  function newId() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  const pictures = {
    async upload(blob) {
      if (!(blob instanceof Blob) || !blob.size) throw problem("failed", "there is no picture to keep");
      const id = newId();
      await write(PICTURES, (store) => store.put({ id, blob, addedAt: Date.now() }), "quota_or_state");
      urls.set(id, URL.createObjectURL(blob));
      sizes.set(id, blob.size);
      return { id, url: urls.get(id), sizeBytes: blob.size, contentType: blob.type };
    },
    async delete(id) {
      await write(PICTURES, (store) => store.delete(id), "quota_or_state");
      if (urls.has(id)) URL.revokeObjectURL(urls.get(id));
      urls.delete(id);
      sizes.delete(id);
      return true;
    },
  };

  // The collection in a browser belongs to whoever is using that browser.
  const owner = {
    isOwner: () => Promise.resolve(true),
    canEdit: () => Promise.resolve(true),
    can: () => Promise.resolve(true),
  };

  // Hands the viewer a file through the browser's own way of saving one.
  const saver = {
    save(request) {
      const data = request && request.data;
      const blob = data instanceof Blob ? data : new Blob([data]);
      const address = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = address;
      link.download = String((request && request.filename) || "figure-cabinet");
      link.hidden = true;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(address), 60000);
      return Promise.resolve({ status: "saved" });
    },
  };

  const ready = (thing) =>
    open().then(
      () => thing,
      () => null
    );

  window.FigureStorage.offer("browser", {
    use(name) {
      if (name === "db") return ready(database);
      if (name === "assets") return ready(pictures);
      if (name === "user") return Promise.resolve(owner);
      if (name === "downloads") return Promise.resolve(saver);
      return Promise.resolve(null);
    },
    pictureUrl: (id) => urls.get(id) || "",
  });

  window.FigureTools.register({
    name: "browser-storage",
    description:
      "Keeps the records and pictures in this browser's own storage, for when the page runs outside Claude.",
    async run(input) {
      if (!input || input.action !== "usage") {
        throw new Error("browser-storage has no action " + (input && input.action));
      }
      await open();
      let bytes = 0;
      for (const size of sizes.values()) bytes += size;
      return { documents: docs.size, pictures: urls.size, bytes };
    },
  });
})();
