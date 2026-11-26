/* The tool list. Each tool file registers itself here, and the main control
   reaches every tool by name through this list. */
(function () {
  "use strict";

  const tools = new Map();

  window.FigureTools = Object.freeze({
    register(tool) {
      if (!tool || typeof tool.name !== "string" || typeof tool.run !== "function") {
        throw new TypeError("A tool needs a name and a run function");
      }
      if (tools.has(tool.name)) {
        throw new Error("Tool registered twice: " + tool.name);
      }
      tools.set(
        tool.name,
        Object.freeze({
          name: tool.name,
          description: String(tool.description || ""),
          run: tool.run,
        })
      );
    },

    run(name, input) {
      const tool = tools.get(name);
      if (!tool) throw new Error("No tool named " + name);
      return tool.run(input);
    },

    list() {
      return Array.from(tools.values(), (tool) => ({
        name: tool.name,
        description: tool.description,
      })).sort((a, b) => a.name.localeCompare(b.name));
    },
  });
})();
