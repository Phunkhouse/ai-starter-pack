# Subfloor UI foundation

Optional recipe for web projects in React 19 (including Next.js) or Astro 5 and later. [Subfloor](https://github.com/Phunkhouse/subfloor) ([documentation and demos](https://phunkhouse.github.io/subfloor/)) is the owner's kit of basic components (overlays, menus, form fields, choices and buttons) that already handle keyboard, focus, screen readers, scroll locking and touch, and have almost no look of their own. The project puts its design on top. A fix made in Subfloor reaches every project that uses it, so these behaviours are not rebuilt, and broken, project by project.

The rules for using it are not in this recipe. They ship inside `@subfloor/core` as `consumer-rules.md`, matching the installed version, and the [AGENTS snippet](AGENTS-section.md) points to that file. This recipe covers when to adopt Subfloor, setting it up and moving an existing project over.

## Status

Subfloor is before 1.0 and in trial: a new minor version can contain breaking changes. This recipe needs `0.3.1` or later, the first version that ships `consumer-rules.md`. It has not been tried in a project yet; the planned pilots are Job Assistant (Astro) and Systerna (Next.js). Update this recipe with what they find, and move it out of trial when both run on a current version.

## Use when

- The project has a web UI in React 19 or Astro 5 and later, and needs at least one of the components listed in Subfloor's README: a modal, side panel, sheet, phone menu, popover, menu, snackbar, select, form fields, date or time fields, checkboxes, radio buttons, switches, segmented controls or buttons.
- The browsers it must support are within Subfloor's support (its README lists them).

Do not use it for a project without a web UI, for another framework (the plain-script API in `@subfloor/core` works without React or Astro, but this recipe has not covered it), or as a reason to replace a component library the project already relies on (Radix, MUI and the like). Moving away from one is a product decision of its own: record it in a decision first.

Sprint adopts it when needed. MVP and Production offer it at setup when the project has a web UI in React or Astro; record a declined offer with its date like the other offers.

## Set up in a new project

1. Install the core and one framework package at `0.3.1` or later: `pnpm add @subfloor/core @subfloor/react` (React, Next.js) or `pnpm add @subfloor/core @subfloor/astro` (Astro). The three packages share one version; keep them equal.
2. Read `node_modules/@subfloor/core/consumer-rules.md` before writing any UI. Its reset rule applies right away to a project from the [Next.js recipe](../next-fullstack/README.md): fix the global CSS that `create-next-app` writes as that rule says, before the first component.
3. Import `@subfloor/core/base.css` once, in the root layout or the global stylesheet, as the rules say.
4. Paste the [AGENTS snippet](AGENTS-section.md) into the target `AGENTS.md` without its migration line, and add `subfloor-ui` to the recipes in the Governance section.
5. Build the first screen with Subfloor's components and check it against the checklist in the rules.

## Move an existing project

Move one component type at a time, so each PR is small and can be checked on its own. One PR at a time still applies.

1. **List what is there.** Find the project's own modals, side panels, menus, dropdowns, selects, form fields with labels and errors, date and time pickers, checkboxes, switches, segmented controls and buttons, and where each is used. Write the list into `docs/STATUS.md` or the backlog, and into the migration line of the AGENTS snippet. Note what Subfloor lacks; that goes to Subfloor, not into the project.
2. **Base PR.** Install the packages, import `base.css`, fix the global CSS as the reset rule says, and paste the AGENTS snippet with its migration line. Replace no components yet. Check the existing pages for changed spacing, colours and focus outlines, on a computer and a phone.
3. **One component type per PR.** Replace every use of that type, so no copy of the old one is left beside the new. Keep the project's own styling by customising Subfloor through its tokens and part classes, not by overriding its behaviour. Check the behaviour the old component had (the project's tests, and by hand what they do not cover) and the rules' checklist, then delete the old component and its CSS in the same PR, and shorten the migration line.
4. **Finish.** When nothing is left on the list, remove the migration line.

Start with the type whose hand-made version causes the most trouble (often modals or selects on phones). If a project pasted an older copy of Subfloor's rules into its `AGENTS.md`, replace it with the snippet.

## Upgrade

Follow the upgrading section of `consumer-rules.md`: bump the three packages together, read the changelog before every new minor version, and run the project's checks. The rules file updates with the package, so nothing in `AGENTS.md` needs to change.
