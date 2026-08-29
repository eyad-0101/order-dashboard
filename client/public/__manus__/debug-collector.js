(() => {
  if (window.__manusDebugCollectorInstalled) return;
  window.__manusDebugCollectorInstalled = true;

  const queue = {
    consoleLogs: [],
    networkRequests: [],
    sessionEvents: [],
  };

  const normalize = (value) => {
    if (value instanceof Error) {
      return { name: value.name, message: value.message, stack: value.stack };
    }
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || value == null) {
      return value;
    }
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return String(value);
    }
  };

  const enqueueConsole = (level, values) => {
    queue.consoleLogs.push({ level, values: values.map(normalize), href: window.location.href });
  };

  ["error", "warn"].forEach((level) => {
    const original = console[level];
    console[level] = (...values) => {
      enqueueConsole(level, values);
      original.apply(console, values);
    };
  });

  window.addEventListener("error", (event) => {
    enqueueConsole("error", [event.error || event.message]);
  });

  window.addEventListener("unhandledrejection", (event) => {
    enqueueConsole("error", [event.reason]);
  });

  const flush = () => {
    if (!queue.consoleLogs.length && !queue.networkRequests.length && !queue.sessionEvents.length) return;

    const payload = JSON.stringify(queue);
    queue.consoleLogs.length = 0;
    queue.networkRequests.length = 0;
    queue.sessionEvents.length = 0;

    if (navigator.sendBeacon) {
      navigator.sendBeacon("/__manus__/logs", new Blob([payload], { type: "application/json" }));
      return;
    }

    fetch("/__manus__/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  };

  window.addEventListener("pagehide", flush);
  window.setInterval(flush, 4000);
})();
