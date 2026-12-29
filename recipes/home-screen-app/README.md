# Home screen app

Optional recipe for a web app that people open from the iPhone home screen. Opened after a pause, such an app shows an empty screen until the server's first answer, often for a few seconds when the host has to wake the server. This recipe shows the app's logo instead. It hides the wait; it does not shorten it.

Adopt it when a project is meant to be added to the home screen. It is about iOS only and needs no framework: the tags, images and service worker are plain web files.

- **Launch images** (the main part): still pictures that iOS shows from the tap until the first page is drawn.
- **Moving logo** (optional): an animated copy of the launch image, for apps whose first answer often takes longer than a second. It needs a service worker, so add it only when the still logo is not enough.

## Quick path

1. Copy [launch-images.mjs](examples/launch-images.mjs) into the project's scripts, set the logo, backgrounds and folder at its top, install `sharp` as a development dependency and run it.
2. Put the tags it writes to `head.html` into the `<head>` of every page: [Tags](#tags).
3. Make sure the images load without signing in, and commit them.
4. Add the [test](#tests), then [check it on an iPhone](#check-it).
5. Tell existing users to add the app again: [Limits](#limits).

## Tags

- One `apple-touch-startup-image` link per screen size and theme. iOS ignores an image that is not exactly the screen's size in pixels. A phone loads only its own.
- `<meta name="apple-mobile-web-app-capable" content="yes">`. Without it iOS 27 ignored the images, even with the newer `mobile-web-app-capable`.
- **Next.js:** pass the entries of `images.json` to `metadata.appleWebApp.startupImage`. Next.js 16 writes only the newer meta tag, so add the other one with `metadata.other: { 'apple-mobile-web-app-capable': 'yes' }`.

Use the background of the app's first page in each theme, so that the page takes over without a flash.

## Moving logo

iOS cannot animate a launch image. Instead, a service worker answers with a stored page, [opening.html](examples/opening.html), when no window of the app is open and the server has not answered within half a second. The still image shows first, then the moving one in the same place, then the page.

1. Copy [opening.html](examples/opening.html) to the site's root and set the name, colours and logo. Keep the logo's size the same as in the launch images.
2. Copy [opening-worker.js](examples/opening-worker.js) to the site's root and register it on every page: `navigator.serviceWorker?.register('/opening-worker.js')`. If the project already has a service worker, add these parts to that one.
3. Serve both without signing in and without a redirect. If the site has a content security policy, allow the page's inline style and script by their hashes.

What the examples take care of, so keep it when changing them:

- The server is asked for the page once. The worker holds the answer in memory for at most five seconds and never stores it, since it can hold a user's data.
- The logo's page loads the address again only after the answer has come. WebKit stops drawing a page that is being left, so an earlier reload freezes the animation.
- iOS first reports the height of the whole screen and corrects it a moment later. The page measures again then; otherwise the logo sits lower than on the launch image.
- With reduced motion the logo stands still.

The worker has no offline page: without a connection the browser shows its own error, as before.

## Tests

- Every launch image has exactly the pixel size its tag names, and no image is left over.
- A page has the meta tag, and every image it links loads without signing in.
- With the moving logo: a quick answer is shown without it, a slow one after it, and the server gets one request for the page in both cases.

## Check it

Delay the pages by about five seconds on a local or test server, add the app to the home screen of an iPhone or the iOS Simulator, close it fully and open it. Without the delay the logo can be gone before you see it. The moving logo comes from the second opening on, because the first one installs the worker.

## Limits

- **Add the app again.** iOS takes the launch image when the app is added and keeps it. People who already have the app must remove it and add it again, also after a change to the logo. Removing it deletes what the app stored on the phone, so data waiting there must be sent first.
- **One theme.** iOS keeps the image for the theme the phone had when the app was added.
- **New iPhones.** A new screen size needs a new line in the script. Until then that phone shows the empty screen.
- **Not covered:** iPads and landscape. Add their sizes to the script and tags if the app needs them.

## Evidence

Checked in December 2026. A Next.js 16 app, Moneyverse, uses both parts, and its owner has seen them on a real iPhone. The examples here ran on a plain HTML site without a framework: in the iOS 27 simulator (iPhone 17, light theme) and, for the worker, in Chromium. Other iPhone sizes and other frameworks are untested.
