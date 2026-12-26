# Local validation and CI strategy

Choose when validation runs without reducing what must pass before merge. This policy works with any CI provider; the optional examples below use GitHub Actions and the existing Next.js/pnpm and Playwright recipes. They are adaptations, not additional workflows to install alongside existing ones.

For an existing setup with slow feedback, costly execution or recurring failures, optionally use [Test and CI efficiency review](../test-ci-review/README.md) before choosing optimizations. It invokes the external audit skill without switching strategy or changing workflows; implementation remains a separate task.

Use [CI execution performance](../ci-performance/README.md) for targeted execution improvements under **either** strategy. Worker tuning, safe caches and avoiding duplicate work do not require deferring draft checks or changing required coverage. Hosted versus persistent-runner handling is a separate choice.

## Choose a strategy

| Strategy | During development | Before merge |
| --- | --- | --- |
| Standard (default) | Relevant local checks and automatic cloud CI on PR changes, including drafts. | All required cloud suites pass for the current revision. |
| Budget-conscious (opt-in) | Agents create draft PRs and run relevant checks locally. Draft validation jobs are skipped until ready for review. Only explicit user permission allows the agent to mark a PR ready. | Ready for review triggers full CI. Every later commit to a ready PR triggers it again. The same required suites must pass. |

Keep the existing one-PR-at-a-time cadence. Ready permission does not authorize merge; leave merging to the user unless explicitly authorized. Neither strategy permits bypassing checks or substituting local results for independent CI.

The Production profile's `AGENTS.md` section records `CI strategy: Standard`. For Budget-conscious, replace that line with this recipe's [AGENTS snippet](AGENTS-section.md) once the workflows implement it. Keep the executable behavior in the provider's existing workflow configuration. No repository variables, strategy parser or generated configuration are needed. For another provider, implement equivalent draft/readiness events and a required result that only passes after actual validation.

## Local validation

- Prefer existing formatting, lint, typecheck, test and build commands. Run relevant checks during development and before handoff; use the full applicable local suite before requesting ready status.
- Add one verification command only if it simplifies a real sequence. For a pnpm project with those scripts, `verify` might run `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Omit nonexistent scripts; do not create placeholder tests. Existing required tests must not become optional when adopting this recipe.
- Keep E2E or integration commands separate when they need services or credentials. Run them locally when available and report any missing verification explicitly.
- In `docs/SPEC.md`, or `docs/DEVELOPMENT.md` when needed, document differences such as OS, runtime, database version, fonts, browser image, environment variables and unavailable credentials. Record actual results in the PR, including the revision and checks not run.
- Keep coverage and important failure cases unchanged. Optimize setup and scheduling before removing work. Local success does not prove that Linux, services or a production build will work in CI.

## GitHub Actions configuration

For Vercel-hosted projects, also offer the optional [deployment-budget recipe](../vercel-deployment-budget/README.md): after a preview-dependency review and user agreement, limit automatic Git deployments to production and an opt-in preview namespace. Draft CI skipping and self-hosted runners do not control Vercel preview creation. Keep production and independent CI verification intact.

Runner location is independent of strategy: optionally use the [self-hosted Linux runner recipe](../self-hosted-runner/README.md) with either Standard or Budget-conscious CI; it is offered at setup for private repositories. It includes a local VM on the owner's Mac, an Oracle ARM example, manual GitHub-hosted fallback and a combined-job variant that preserves draft and required-check rules.

The existing [Next.js CI](../next-fullstack/files/.github/workflows/ci.yml) and [optional Playwright container workflow](../playwright-e2e/files/.github/workflows/e2e.yml) implement Standard. Both use PR events, dependency caching and per-workflow/per-PR cancellation. They run again on `ready_for_review`, including when no new commit was pushed.

For Budget-conscious, adapt the [single-job CI example](examples/budget-ci.yml) and, if applicable, the [E2E example](examples/budget-e2e.yml). Save them as the target project's existing `.github/workflows/ci.yml` and `e2e.yml` only after reconciling configuration, commands, services and required check names. The examples require the same project setup as their original recipes. Keep the Playwright image tag aligned with the installed package, or retain a verified runner-based browser setup.

| PR event | Standard | Budget-conscious |
| --- | --- | --- |
| `opened`, `synchronize`, `reopened` | Full CI. | Full CI if ready; jobs skipped if draft. |
| `ready_for_review` | Full CI. | Full CI even without a new commit. |
| `converted_to_draft` | No additional run; existing run may finish. | New validation jobs are skipped; an existing ready run may finish. |

Do not gate on the event action alone: a `synchronize` event can belong to either a draft or a ready PR. Use the PR's draft state. Do not replace `pull_request` with privileged `pull_request_target` to run PR code. Keep read-only workflow permissions and existing fork/secret restrictions; a fork approval or merge conflict can legitimately delay execution.

Avoid duplicate PR and branch-push validation. Preserve post-merge, security, migration and deployment workflows that serve different purposes. Cancellation is appropriate for replaceable validation; do not apply it to migrations or deployments without evaluating partial execution and rollback.

Cache dependencies using the lockfile and runtime/platform as appropriate. Keep lockfile-based installs. Do not share secrets through caches or assume cached build/test results establish validation. Add browser or build caches only after measuring complete job times; see the [Playwright guide](../playwright-e2e/README.md).

### Draft and validation concurrency

Budget examples separate concurrency groups by workflow, PR/ref and whether the event skips validation as a draft. A delayed `synchronize` event can still carry draft state after `ready_for_review` has started real validation. With a shared group, that skipped run can cancel running validation or replace pending validation. Use the same draft-state decision as the job gates; splitting only by event action would also separate ready pushes from ready-for-review runs. Conditional `cancel-in-progress` alone does not prevent pending replacement.

The `draft`/`validate` suffix prevents this cross-group cancellation. Ready runs still supersede earlier validation in the same workflow/PR group. Returning to draft skips new jobs but deliberately leaves an existing ready run alone; this recipe does not automatically cancel it. Any stronger cancellation policy needs separate review of delayed events and the current PR state/revision. Avoid adding cancellation tokens or API steps just to recover that optional saving.

GitHub does not guarantee dispatch-order execution. Group separation does not prevent an older validation event from arriving later within the validation group, and does not prove that a green check validates the current revision. Keep the actual-run checks below. Other event types such as `merge_group` use the validation bucket and their own ref. Standard examples run drafts too and retain one workflow/PR group without the draft suffix.

## Required checks must represent real validation

GitHub can accept a skipped required job as successful. A workflow skipped by path filters or skip instructions can instead leave checks pending. Therefore the examples do not use workflow-level path exclusions or commit-message skipping. A ready docs-only PR gets the full suite by default; a draft docs-only PR follows the draft policy. To run less for documentation, use the option in [Documentation-only changes](#documentation-only-changes-optional). Introduce any other narrower suite only as a separately reviewed project decision with explicit coverage and required-result handling.

Budget-conscious skips validation jobs at job level while the PR is a draft, so no validation runner, container or failure-only job is started. The `ready_for_review` event starts full validation even without a new commit; every later ready-state `synchronize` event runs it again. Draft status means validation has not run, not that tests failed.

GitHub can accept a skipped job as satisfying a required check. Draft PRs cannot merge, but **a skipped draft check is not proof of testing**. Before merging, inspect the current revision's ready-state workflow run and actual suite results; a green summary alone is insufficient. Required checks alone cannot distinguish skipped validation from successful testing. If stronger automated enforcement is needed, use a separately verified merge-queue policy or project-specific protection that requires actual validation. This recipe does not provide that extra enforcement.

For multi-job workflows, skip both workers and the final result job on drafts. On ready or merge-group events, the final job still runs after worker failures using `if: always() && (github.event_name != 'pull_request' || !github.event.pull_request.draft)`. List every mandatory worker in `needs` and require every result to be `success`; `skipped`, `failure` and `cancelled` on those validation runs must fail the final result, except for jobs the documentation-only option skipped. Extend both dependency and result checks when adding a suite. Do not use `continue-on-error` for mandatory workers. Keep separate required outcomes for separate workflows; this example's `check` does not attest to E2E.

Configure branch protection or rulesets to require the actual final check names. The examples retain the original `check` and `playwright` names. In an existing project inspect the names GitHub reports, including matrix naming; use unique names and preserve any additional required security or deployment results. If renaming is necessary, generate the new result and coordinate the protection change before relying on it. Select GitHub Actions as the expected source when supported.

Require successful validation of the current revision before merge. GitHub PR workflows normally test the synthetic merge commit; keep that behavior rather than silently switching checkout to an unrelated branch or unvalidated head. Require an up-to-date branch or a merge queue when protecting against changes in the target branch. Restrict direct pushes and bypasses according to the project's policy. Review changes to workflow and validation scripts: a required check name alone cannot guarantee that its implementation has not been weakened.

For a merge queue, add this alongside `pull_request` in **every required validation workflow**, in either strategy:

```yaml
merge_group:
  types: [checks_requested]
```

Run the complete suites on that event. The budget examples' conditions allow non-PR events, so they validate the merge-group commit instead of trying to read a missing PR. The concurrency fallback separates merge-group refs from PR runs. Do not enable a merge queue until all required workflows support it.

Check the target repository's plan and rules: GitHub branch protection and rulesets for private repositories require an eligible paid plan. Without enforceable protection, the merge requirement remains a human/agent procedure; this recipe cannot provide the same technical enforcement. Organization-required workflows may also impose additional runs that this recipe must preserve. Recheck compatibility when repository rules change.

## Documentation-only changes (optional)

When the owner chooses it, a PR that changes only documentation skips the slow checks. It works with either strategy. Every required check still reports a result, and any other changed file runs the full suite.

1. **List the documentation paths.** The example uses `docs/` and Markdown files in the root. Include only files that no build, test, lint rule or page reads: Markdown or MDX that becomes website content is code. When a check starts reading a listed file, remove it from the list.
2. **Keep the checks that read documentation**, such as Prettier's format check or a link checker. Otherwise a mistake reaches the main branch unseen and fails the next code PR.
3. **Compare the whole PR, not its last commit.** The example compares GitHub's test merge with the target branch. A code PR whose latest commit changes only documentation therefore still runs everything. Moving a file into `docs/` counts as code. If the workflow checks out the PR's head instead, the example runs everything.
4. **Run everything for other events**, including merge queues. If CI also runs on pushes to the main branch and skips documentation there, first confirm that each push is one squashed PR, and give each push its own concurrency group (`github.sha`). Otherwise a documentation merge can cancel the full run of the code merge before it.
5. **Never use `paths` or `paths-ignore` on a workflow with a required check.** The check stays pending and blocks the merge.

**One job:** adapt the [documentation-only example](examples/docs-only-ci.yml), which is the Next.js `ci.yml` with this option. The required `check` job always runs, and only its slow steps have a condition. For Budget-conscious, add the same step and conditions to the budget example.

**Several jobs:** run the example's `files` step in a small first job with an output, and gate each slow job on it. In a separate workflow, such as Playwright's, add that first job there too:

```yaml
changes:
  runs-on: ubuntu-latest
  outputs:
    code: ${{ steps.files.outputs.code }}
  # Steps: the example's checkout and `files` step.
test:
  needs: changes
  if: needs.changes.outputs.code == 'true'
```

A failed `changes` job also skips the jobs after it, and GitHub accepts skipped required jobs. So a final job that always runs must be a required check. Add `changes` to its `needs`, require `changes` to be `success`, and accept `skipped` from the slow jobs only when `code` is `false`. In every other case, require `success`. A slow job that also has a draft condition needs both conditions.

Record the choice in `AGENTS.md`, after the CI strategy line:

```markdown
- Documentation-only PRs: when every changed file is in `<docs/ or a root Markdown file>`, CI runs only `<format:check>` and the required checks still pass. Any other file runs the full suite. If a check starts reading a listed file, remove it from the list in `<ci.yml>`.
```

## Retry and state changes

Use GitHub's rerun action on the failed **ready-state run for the current revision**. A rerun retains its original event and SHA; it does not validate new commits or refresh a draft event into a ready event. Rerunning a draft-state run can remain skipped after the PR becomes ready. Use the new `ready_for_review` run instead.

A new commit to a ready PR must obtain new successful checks. An older green run is insufficient. If the PR needs more development, the user can return it to draft. A stale rerun may still show a result based on its original state; verify the PR's current revision and readiness before any authorized merge. Do not repeatedly rerun failures without investigating their cause.

If a required run never started, inspect event configuration, fork approval, merge conflicts, Actions availability and branch rules. Do not solve a pending result by bypassing protections. Ready status must be changed by the user or by an agent with explicit user permission. This is an agent policy: GitHub permissions do not distinguish an agent from a human using the same account.

## Adopt or switch strategies

1. Inventory current CI, mandatory suites, services, security/deployment workflows, check names, rules and local commands. Keep the existing provider. Compare complete job times to identify what is expensive.
2. Choose the strategy with the user; default to Standard. Update `AGENTS.md` and workflow configuration together in one focused change. Preserve validation commands, coverage and required names. Returning to Standard removes draft deferral and restores automatic runs for drafts.
3. Run local checks and validate the YAML with `actionlint` for GitHub Actions. Coordinate any required-check changes with repository settings; do not disable protections just to merge the transition.
4. Exercise the acceptance scenarios below in a disposable test repository or a controlled PR, then confirm all required checks on the transition PR before merge. Check existing open PRs as well; workflow changes do not retroactively trigger all of them. Do not count old green runs as evidence that the new policy works.

## Acceptance scenarios

Static YAML validation checks syntax and expressions; it cannot prove GitHub event delivery or protection behavior. Test both strategies against the real provider. Use a controlled failing test and restore it before accepting the change.

| Scenario | Expected result |
| --- | --- |
| Open, update and reopen a draft | Standard runs all suites; budget validation jobs (including final results) are skipped without allocating runners/services. |
| Mark draft ready without a new commit | All suites run and required results pass only after real success. |
| Push after green ready CI | New revision runs all suites and cannot merge using only the previous revision's result. |
| Push on a draft, then immediately mark ready; inspect a delayed draft event | Budget's skipped draft run cannot cancel running validation or replace pending validation in the ready group; full validation still executes. |
| Return a running ready PR to draft | Budget skips new validation jobs; the existing ready run may finish. Do not count the skipped status as testing evidence. |
| Change ready → draft → ready rapidly without a new commit | The final ready event requests full validation; intervening draft events cannot cancel it. Inspect actual ready-state results for the current revision. |
| Fail, cancel or time out a mandatory worker | Required final result does not pass, including in multi-job CI. |
| Skip a mandatory worker in a ready/merge-group run | Required final result fails; the skipped worker cannot satisfy the final result. The only exception is a documentation-only PR when that option is on. |
| Rerun failed current ready CI | Uses the same revision and reruns validation; a stale revision or draft run does not substitute for the current ready run. |
| Change only documentation | Ready PR still runs the full configured suite, with no indefinitely pending path-filtered check. With the documentation-only option, the slow checks are skipped, checks that read documentation run, and the PR can merge. |
| With the documentation-only option: change documentation and code, or push a documentation commit to a code PR | The full suite runs. |
| With the documentation-only option: the step or job that lists changed files fails | A required result fails; the skipped jobs cannot satisfy it. |
| Push rapidly to two PRs | Obsolete runs of each workflow/PR are canceled; different PRs and CI/E2E do not cancel each other. |
| Test merge queue, if enabled | Every required suite runs against the merge-group commit. |
| Try merging with a failed/missing current check | Branch protection/ruleset blocks it for actors without bypass rights. |
| Switch each direction with open PRs | Instructions and workflows agree; current PR revisions receive the intended checks. |

Measure draft and ready runs, including confirmation that draft jobs allocate no runners and ready runs cover cold cache cases. Confirm that the savings come from scheduling and setup, with the same pre-merge test coverage.

## References

- [GitHub workflow events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows): PR activity types, merge groups and event revisions.
- [Required check troubleshooting](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks): latest revisions, skipped jobs, pending checks and protection availability.
- [Concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency): cancellation and grouping.
- [Rerunning workflows](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs): original event revision and permissions.
- [PR readiness](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/changing-the-stage-of-a-pull-request) and [rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets): permissions and enforcement.
