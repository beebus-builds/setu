/* Setu service worker — offline reading for a news site used on the move. */
const VERSION = "setu-v2";
const SHELL = [
  "/offline.html",
  "/favicon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isStatic(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/images/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/uploads/") ||
    pathname === "/favicon.svg"
  );
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const approveDate = data.approveDate;
  const options = {
    body: data.body || "",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: data.tag,
    renotify: Boolean(data.tag),
    data: { url: data.url || "/en/admin/articles?status=DRAFT", approveDate },
    actions: approveDate
      ? [
          { action: "approve", title: "Approve & publish" },
          { action: "review", title: "Review drafts" },
        ]
      : [{ action: "review", title: "Open" }],
  };
  event.waitUntil(self.registration.showNotification(data.title || "Setu", options));
});

function openApp(url) {
  const target = new URL(url, self.location.origin).href;
  return self.clients
    .matchAll({ type: "window", includeUncontrolled: true })
    .then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          if (client.url === target || "navigate" in client) {
            const nav = "navigate" in client ? client.navigate(target) : Promise.resolve();
            return nav
              .catch(() => undefined)
              .then(() => client.focus());
          }
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    });
}

self.addEventListener("notificationclick", (event) => {
  const data = event.notification.data || {};
  const url = data.url || "/en/admin/articles?status=DRAFT";
  event.notification.close();

  if (event.action === "approve" && data.approveDate) {
    // Same-origin fetch with credentials: the admin session cookie
    // authorises publishing that date's AI drafts.
    event.waitUntil(
      fetch("/api/push/approve", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: data.approveDate }),
      })
        .then((res) => res.json().catch(() => ({})))
        .then((res) => {
          const count = typeof res.published === "number" ? res.published : 0;
          return self.registration.showNotification("Setu", {
            body:
              res.ok && count > 0
                ? `${count} article${count === 1 ? "" : "s"} published.`
                : "Nothing new was published — open the desk to check.",
            icon: "/icons/icon-192.png",
            badge: "/icons/icon-192.png",
            tag: `setu-approve-result-${data.approveDate}`,
            data: { url },
          });
        })
        .catch(() => undefined)
        .then(() => openApp(url)),
    );
    return;
  }
  event.waitUntil(openApp(url));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return (await caches.match("/offline.html")) || Response.error();
        }),
    );
    return;
  }

  if (isStatic(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(VERSION).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
