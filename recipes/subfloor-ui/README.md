# Subfloor UI foundation

Optional recipe for web projects in React 19 (including Next.js) or Astro 5 and later. [Subfloor](https://github.com/Phunkhouse/subfloor) ([documentation and demos](https://phunkhouse.github.io/subfloor/)) is the owner's kit of basic components (overlays, menus, form fields, choices and buttons) that already handle keyboard, focus, screen readers, scroll locking and touch, and have almost no look of their own. The project puts its design on top. A fix made in Subfloor reaches every project that uses it, so these behaviours are not rebuilt, and broken, project by project.

The rules for using it are not in this recipe. They ship inside `@subfloor/core` as `consumer-rules.md`, matching the installed version, and the [AGENTS snippet](AGENTS-section.md) points to that file. This recipe covers when to adopt Subfloor, setting it up and moving an existing project over.

## Status

Subfloor is before 1.0 and in trial: a new minor version can contain breaking changes. This recipe needs `0.3.1` or later, the first version that ships `consumer-rules.md`. Two pilots have run so far, both in December 2026: an Astro 5 static site with React islands, on Cloudflare Workers, with its own UI kit of about 35 components, moved from Subfloor 0.3.1 to 0.15.0; and a Next.js 16 app with sign-in and an owner admin, which moved its own controls onto a kit on Subfloor 0.15.0 to 0.21.0 in 19 PRs over six days. Their findings are folded into the sections below. The planned pilots are Job Assistant (Astro) and Systerna (Next.js). Update this recipe with what they find, and move it out of trial when both run on a current version.

## Use when

- The project has a web UI in React 19 or Astro 5 and later, and needs at least one of the components listed in Subfloor's README: a modal, side panel, sheet, phone menu, popover, menu, snackbar, select, form fields, date or time fields, checkboxes, radio buttons, switches, segmented controls or buttons.
- The browsers it must support are within Subfloor's support (its README lists them).

Do not use it for a project without a web UI, for another framework (the plain-script API in `@subfloor/core` works without React or Astro, but this recipe has not covered it), or as a reason to replace a component library the project already relies on (Radix, MUI and the like). Moving away from one is a product decision of its own: record it in a decision first.

Sprint adopts it when needed. MVP and Production offer it at setup when the project has a web UI in React or Astro; record a declined offer with its date like the other offers.

## Set up in a new project

1. Install the core and one framework package at `0.3.1` or later, pinned to an exact version: `pnpm add --save-exact @subfloor/core @subfloor/react` (React, Next.js) or `pnpm add --save-exact @subfloor/core @subfloor/astro` (Astro). The three packages share one version; keep them equal. Add the [build and test settings](#build-and-test-settings) in the same change.
2. Read `node_modules/@subfloor/core/consumer-rules.md` before writing any UI. Its reset rule applies right away to a project from the [Next.js recipe](../next-fullstack/README.md): fix the global CSS that `create-next-app` writes as that rule says, before the first component.
3. Import `@subfloor/core/base.css` once, in the root layout or the global stylesheet, as the rules say.
4. Paste the [AGENTS snippet](AGENTS-section.md) into the target `AGENTS.md` without its migration line, and add `subfloor-ui` to the recipes in the Governance section.
5. Build the first screen with Subfloor's components and check it against the checklist in the rules.

## Build and test settings

Subfloor's components import their own CSS, so bundlers and test runners must process the packages instead of leaving them to Node (SUB-41):

- **Vite and Astro:** add `@subfloor/*` to `ssr.noExternal` (and `resolve.noExternal` where the setup uses it).
- **Vitest:** add `@subfloor/*` to `server.deps.inline`.
- **happy-dom:** it ignores CSS inside `@layer`, so Subfloor rules such as the one that hides a busy label from a button's accessible name do not apply in component tests. Repeat the rules your tests rely on, outside a layer, in the Vitest setup file, with a comment naming the Subfloor version they came from.
- **Token bridge:** if the project maps its own design tokens onto Subfloor's `--sf-*` custom properties, add a test that fails when the bridge sets an `--sf-*` property the installed Subfloor does not define. It catches token renames on upgrade.
- **jsdom:** it has no popover API, no `checkVisibility`, no `ResizeObserver` and no layout, and `matchMedia` and `<dialog>`'s `showModal` and `close` are missing or inert. Add stand-ins for the ones your components reach to the Vitest setup file, each with a comment saying which Subfloor part needs it, and a small helper for tests that open a sheet or modal. A menu's or popover's items stay hidden under jsdom, so tests find them with `getByRole('menuitem', { hidden: true })` and leave opening and placing them to Playwright. If Subfloor ships its own testing helper for jsdom, use it instead and delete the project's stand-ins.
- **Gallery:** keep a page that shows every kit component in every state (sizes, tones, busy, disabled, error, open overlays), built only in development so it never ships. In Next.js, extend `pageExtensions` with `dev.tsx` only when `phase` is `PHASE_DEVELOPMENT_SERVER`, and name the page `page.dev.tsx`. Add each new component to it in the PR that brings it; the move is finished only when the gallery shows every piece.
- **WebKit:** when the first overlay moves, add a WebKit project to Playwright for panels and dialogs only, to keep CI cost down. On a self-hosted CI runner WebKit needs its system libraries (`pnpm exec playwright install --with-deps webkit`, which needs root): name that as an owner action in the PR.
- **Release age:** if the project sets pnpm's `minimumReleaseAge`, a Subfloor release cannot be installed on the day it is published. Subfloor is the owner's own package, so list `@subfloor/*` in `minimumReleaseAgeExclude` by name once instead of adding an entry for every release; the exact pins still decide when a new version arrives. Keep the age rule for every other package.

## Move an existing project

Move one component type at a time, so each PR is small and can be checked on its own. One PR at a time still applies.

1. **List what is there.** Find the project's own modals, side panels, menus, dropdowns, selects, form fields with labels and errors, date and time pickers, checkboxes, switches, segmented controls and buttons, and where each is used. Write the list into `docs/STATUS.md` or the backlog, and into the migration line of the AGENTS snippet. Report each piece Subfloor lacks to Subfloor as a task, not into the project, and keep doing so for gaps found later in the move.
2. **Base PR.** Install the packages, import `base.css`, fix the global CSS as the reset rule says, add the [build and test settings](#build-and-test-settings), and paste the AGENTS snippet with its migration line. Replace no components yet. Check the existing pages for changed spacing, colours and focus outlines, on a computer and a phone.
3. **One component type per PR.** Replace every use of that type, so no copy of the old one is left beside the new. If the project has its own UI kit, keep it: its component wraps Subfloor's, and screens keep importing only from the project's kit, so most moves change no screen (in the first pilot, one wrapper kept more than 300 call sites unchanged). Keep the project's own styling by customising Subfloor through its tokens and part classes, not by overriding its behaviour. Check the behaviour the old component had (the project's tests, and by hand what they do not cover) and the rules' checklist, then delete the old component and its CSS in the same PR, and shorten the migration line.
   - **Wrappers own the look.** A wrapper sets the project's look once, through Subfloor's tokens, variants and data attributes (for example `size` and `tone` on a disclosure); a screen sets only spacing, through a custom property the wrapper reads. When a screen needs a look the kit lacks, add a variant to the wrapper rather than overriding Subfloor's classes in the screen. When a tone or tint changes, check text contrast (4.5:1) in every theme. Words that Subfloor's components need (a close button's name, a busy label) come from the project's localization, so a section outside the localized routes, such as an admin, needs its own provider for them.
   - **Tests by owner.** Delete a test only when Subfloor now owns the behaviour it checked, and list each deleted test in the PR with the Subfloor requirement id that covers it. Keep tests of what the project itself decides (copy, wiring, which variant a screen uses).
   - **Name every change of look.** When the move changes how something looks or feels (a size, an edge, a colour, where a panel opens, what a screen reader hears), put it at the top of the PR as a numbered notice and add the same notice to the project's design document, marked as a proposal. The owner confirms or corrects each one on a running page, on a phone where it concerns one; a decision in chat is not yet a confirmation. The notices are how the owner sees what changed without reading the diff.
   - **Measure before and after.** Run a short script in a real browser that reads `getBoundingClientRect()` and the computed styles of the moved parts, at a phone and a desktop width, before and after the change. Any size or colour difference must be explained; an intended one becomes a notice, as in the bullet above.
4. **Audit the screens.** The list from step 1 covers the kit, not what screens draw themselves. Search the screens for local boxes, pills, notices and dialogs the rules now forbid, and plan them as follow-up tasks; repeat this at every Subfloor upgrade (see [Upgrade](#upgrade)).
5. **Finish.** When nothing is left on the list, remove the migration line. Search the code outside the kit for raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<dialog>` and `<details>`, and record every one that stays (a hidden honeypot field, a global error page that must not depend on the kit, a look Subfloor does not offer) with its reason in the decision that adopted Subfloor.

Start with the type whose hand-made version causes the most trouble (often modals or selects on phones). If a project pasted an older copy of Subfloor's rules into its `AGENTS.md`, replace it with the snippet.

## Upgrade

Follow the upgrading section of `consumer-rules.md`: bump the three packages together to the new exact version, read the changelog before every new minor version, and run the project's checks. The rules file updates with the package, so nothing in `AGENTS.md` needs to change.

Read `consumer-rules.md` again at every upgrade and compare it with the previous version. New rules arrive between minor versions (in the first pilot, for example, "never draw your own empty box" and notices and small notes only through Subfloor), and each one can turn up code in screens, not only in the kit: local boxes, pills or a hand-made dialog. Audit the screens against new rules and add what you find as follow-up tasks, so a migration plan grows during the move.

Before 1.0 the churn is manageable with exact pins and full checks: the first pilot went through twelve minor versions (0.3.1 to 0.15.0) in five days, read each changelog and ran every check, and nothing broke that the checks did not catch.
