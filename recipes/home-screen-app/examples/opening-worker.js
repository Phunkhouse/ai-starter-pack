// Service worker: when the app is opened and the server is slow, show /opening.html, the moving logo,
// until the page has come. It stores that one file and never a page or an answer with a user's data.
// A project that already has a service worker adds these parts to it: a site has only one per scope.

// Change it whenever /opening.html changes, or phones keep the old one.
const VERSION = '1'
const PREFIX = 'opening-'
const CACHE = PREFIX + VERSION
const OPENING = '/opening.html'
/** An answer that comes sooner than this is shown at once. */
const QUICK = 500
/** How long a page that has come is kept for /opening.html, which asks for it at once. */
const HAND_OVER = 5_000

const after = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OPENING, { cache: 'no-cache' }))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      for (const name of await caches.keys())
        if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name)
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate')
    event.respondWith(opened(event, url.pathname + url.search))
  else if (url.pathname === OPENING && url.searchParams.has('for'))
    event.respondWith(arrived(url.searchParams.get('for')))
})

/** The pages /opening.html stands in for: each is asked of the server once and given once. */
const awaited = new Map()

async function opened(event, address) {
  const before = awaited.get(address)
  awaited.delete(address)
  if (before) return before

  const page = fetch(event.request)
  const waited = after(QUICK)
  // Whichever comes first, so a page never waits for the browser's storage.
  const opening = await Promise.race([
    page.then(() => null),
    standIn()
      .catch(() => null)
      .then((screen) => waited.then(() => screen)),
  ])
  if (!opening) return page

  awaited.set(address, page)
  // Keeps the worker running until the page has come and been asked for. It may be a user's page, so
  // it is let go soon after, should the window have been closed.
  event.waitUntil(
    page
      .catch(() => {})
      .then(() => after(HAND_OVER))
      .then(() => {
        if (awaited.get(address) === page) awaited.delete(address)
      }),
  )
  return opening
}

/** Tells /opening.html that the page has come, or that it will not. */
async function arrived(address) {
  await awaited.get(address)?.catch(() => {})
  return new Response(null, { status: 204 })
}

/** /opening.html, unless a window of the app is open: its page stays in view until the next comes. */
async function standIn() {
  const windows = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true,
  })
  if (windows.length > 0) return null
  return (await caches.open(CACHE)).match(OPENING)
}
