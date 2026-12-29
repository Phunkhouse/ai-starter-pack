# Next.js full-stack recipe

An optional profile for a new TypeScript application. This recipe was drafted against Next.js 16. Check the docs in the target project's installed `node_modules/next/dist/docs/` before writing Next.js code or adopting these configuration files; paths and APIs can change between versions.

## Foundation

1. Generate a fresh App Router project with `src/`, TypeScript, pnpm and no Tailwind. Keep the generator's `package.json`, lockfile, `tsconfig.json` and `next.config.ts` as the starting point.
2. Copy `template/core/` and the chosen profile's `files/` as described in the pack's root README. The generator already creates `AGENTS.md`, so the copy skips it: keep the generated `nextjs-agent-rules` block and add the pack's content below it. Inspect the optional files in this recipe's `files/` directory. To copy files that do not yet exist, including dotfiles, use `rsync -a --ignore-existing /absolute/path/to/ai-starter-pack/recipes/next-fullstack/files/ /absolute/path/to/new-project/`. Compare an existing ESLint config or CI workflow before merging. A Sprint project without CI leaves the workflow out; follow the [Sprint profile's copy step](../../template/profiles/sprint/README.md#set-up).
3. Set the new project's `packageManager` field to the exact pnpm version used to create its lockfile. This recipe includes `.nvmrc` with Node 26 LTS as its initial choice. The included CI workflows read that file, so local development and CI use the same major version. If the project's dependencies or deployment platform require another supported version, change `.nvmrc` and verify it in CI.
4. Install Prettier as a dev dependency at a deliberate exact version. This recipe uses `semi: false` and `singleQuote: true`. Change the preference before the first commit if needed. The generator should provide compatible `eslint` and `eslint-config-next` dependencies for its Next.js version.
5. Add scripts in the new `package.json`: `lint: eslint .`, `typecheck: next typegen && tsc --noEmit`, `format: prettier --write .`, `format:check: prettier --check .`. Add a `test` script when there are tests. Next.js 16 runs ESLint directly; `next lint` was removed.
6. Adapt the included pull-request CI workflow to the scripts actually installed. It runs format, lint, typecheck, optional tests and build. Add required services only when tests or the build need them. Keep branch protection aligned with the job name. CI is the required gate; a pre-commit hook is optional.

The included workflow uses Standard CI. For local verification commands, optional draft-based Budget-conscious CI and safe required checks, follow the [CI strategy recipe](../ci-strategy/README.md). Its budget example replaces this workflow; do not install both variants. Preserve the project's existing test suites when adapting either example.

## Testing on a phone

For local device testing, connect the phone and development machine to the same network, make sure the dev server listens on an interface the phone can reach, and open `http://<development-machine-LAN-address>:3000` on the phone. If the page cannot connect, check the server's hostname binding, local firewall and network isolation before changing Next.js configuration.

If Next.js rejects a request from that host as a cross-origin development request, add the development machine's host as seen by the phone to `allowedDevOrigins` in the target project's existing `next.config.ts`, then restart the dev server. For example, add `allowedDevOrigins: ['<development-machine-LAN-address>']` to the exported `NextConfig` object, replacing the placeholder with the actual hostname or IP address. Entries contain no `http://` or port. This setting affects development requests, not production access rules.

A fixed LAN IP may change. If that becomes a problem, use a stable local hostname or a narrowly scoped pattern supported by the installed Next.js version. Current Next.js docs say `*` matches exactly one dot-separated hostname label; for example, `192.168.*.*` can accommodate changing addresses on a `192.168` network, but allows that whole range. Do not copy one household's IP address or broad private-network wildcards into every project. Check that the intended LAN host works and an unrelated host remains blocked.

## Architecture

- Start with route files and components. Create `src/server/` when there is real business logic to isolate. If created, enforce its framework boundary with `no-restricted-imports` in ESLint.
- Keep route handlers and server actions thin: parse input, call services and return a result. Recompute trusted values on the server.
- Add database migrations and integration tests when the application has a database. The database and migration tool are project choices, not starter defaults. Offer the [seed data recipe](../seed-data/README.md) with the first migration.

## UI and CSS

- CSS Modules plus SCSS are a suitable default when the project needs component-scoped styles and a few Sass utilities. Install `sass` only if selected. Next.js supports `.module.scss` after installing it.
- Put design tokens in CSS custom properties. Keep global CSS to tokens, resets and document-level defaults; put component styles beside components.
- When people will open the app from the iPhone home screen, offer the [home screen app recipe](../home-screen-app/README.md).
- For overlays, menus, form fields and buttons, consider the [Subfloor UI recipe](../subfloor-ui/README.md) instead of building them; if adopted, its rules decide how the generated global CSS must change.
- Use semantic elements, visible `:focus-visible` states and responsive layouts. Decide whether the project needs i18n before placing interface text directly in components.

## Tests

- Add Vitest unit tests for business rules when they exist, component tests with Testing Library for interactive UI, and a few Playwright tests for critical end-to-end flows.
- When adding Playwright tests to CI, keep them in a separate E2E job and use the [Playwright E2E CI guide](../playwright-e2e/README.md) to choose between the runner and container. Do not run browser tests through the main job's `test` script.
- Test async Server Components via end-to-end tests; the Next.js Vitest guide does not support them directly.
- Add real database integration tests for transactional and concurrency risks.

## Visible version

The core asks for a visible version once an app is used day to day. For a web app that deploys on every merge, a line such as `Version 0.1.150 · 87c2868 · 28 December 2026` does that without release steps: the major and minor version from `package.json`, the merged pull request's number, the commit and the day it was built. Two Next.js projects of the owner chose this format in December 2026.

**Use it when** pull requests are squash-merged on GitHub, which ends the commit's first line with the pull request's number (`feat: … (#150)`), and the host gives the build its commit and message. Vercel does, as [system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables); check that the project exposes them. **Do not use it** for packages or apps people install: they need a real version number and a Git tag for each release.

1. Make the number in a function of its own, so it can be tested:

   ```ts
   // src/server/version.ts
   export function versionNumber(packageVersion: string, commitMessage = '') {
     const [major, minor] = packageVersion.split('.')
     const [subject = ''] = commitMessage.split('\n')
     const pullRequest = /\(#(\d+)\)$/.exec(subject.trim())?.[1]
     return [major, minor, ...(pullRequest ? [pullRequest] : [])].join('.')
   }
   ```

2. Write the values into the build in `next.config.ts`, so that a promoted older deployment shows its own version:

   ```ts
   env: {
     BUILD_NUMBER: versionNumber(
       packageJson.version,
       process.env.VERCEL_GIT_COMMIT_MESSAGE,
     ),
     BUILD_COMMIT: process.env.VERCEL_GIT_COMMIT_SHA ?? '',
     BUILD_TIME: new Date().toISOString(),
   },
   ```

3. Show them where a user can find them, such as at the end of the settings screen. When the repository is public, link the line to the commit. Without a commit, as in a local build, show only the number and the day; never guess.
4. Test the number with a squash commit (`0.1.150`), one with more `(#9)` references in its body (`0.1.150`), a revert, `Revert "feat: … (#150)" (#152)` (`0.1.152`), and a commit without a pull request or without a message (`0.1`).
5. Fill in "Versions" in the project's `docs/runbook.md`, and say there what the number does not tell. It can go down when an older pull request is merged after a newer one, so the day tells which build is newer. Numbers of pull requests that do not deploy are skipped. It promises nothing about compatibility. The owner changes the major or minor for a big step.

## References to check when applying

- The guide paths above were verified in an installed Next.js 16 package: `01-app/03-api-reference/05-config/03-eslint.md`, `01-app/02-guides/sass.md` and `01-app/02-guides/testing/vitest.md` under `node_modules/next/dist/docs/`. Find their equivalents in the target project; do not assume the same paths exist in a later version.
- Check the installed version's [`allowedDevOrigins` documentation](https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins) and [`next dev` hostname option](https://nextjs.org/docs/app/api-reference/cli/next) when enabling phone testing.
