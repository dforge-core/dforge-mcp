---
name: dforge-module-ship
description: Phase 6 of dForge module authoring — the verify-and-release stage. Runs dforge_module_validate, the pre-pack self-review checklist, the version audit, then dforge_module_pack and dforge_module_install, and drives the install-fix loop until the module installs against a real tenant. Use when dforge_module_plan reports currentPhase 6, or when the user asks to validate, pack, install, deploy, or fix a failing install of an existing dForge module.
---

# dForge module — Ship (Phase 6)

Phase 6 is **required and non-skippable**. Its job is to find every defect
offline, then get a clean install against a real tenant.

**Preconditions:** Phases 0a–0d, 1, 3a and 5a complete. Optional phases (2, 4,
3b/3c, 5b) don't block — explicitly skipped ones are fine.

> **The platform validator at install is the only complete validator.** Every
> step before it exists to make that round trip succeed on the first or second
> try, because it is slow and tenant-bound.

## Step 1 — Automated validation (blocking gate)

Call **`dforge_module_validate`** on the module dir. It runs offline what
otherwise only surfaces at install:

- dangling FK / reference targets; a missing hidden-FK column
- view `dataSources`/columns pointing at unknown entities/fields; a grid over an
  entity with no visible column
- menu `dataViewCode` → missing view; role rights on unknown objects
- entities with no Select grant
- **field-spec rules re-run across every field** — catching anything that entered
  via `module_import` / `dbml_import` / a hand edit and never passed the
  authoring schema
- `toString` templates whose braces don't resolve
- **Formula-vs-Generated set aggregates**, and Generated aggregates over a
  virtual child column
- action `script` files missing from disk; triggers/jobs firing actions that
  don't exist; `[field]` record-context in a job-invoked action
- **DSL static checks** on every action body
- **translation completeness** — a missing `roles.<code>.label` fails install
- **the CLI's static checks** — the same set `dforge_module_pack` runs, reported
  as `cli: <check name>`. A `cli` warning means they were skipped (CLI missing or
  too old), so pack can still fail

Beyond the list above it also:

- runs every module JSON file against the **vendored schemas**; those findings are
  **warnings**. Neither `dforge-cli module validate` nor `module pack` (0.2.43) runs
  JSON-schema validation, so this is the only offline schema check: read them.
- validates `tests/*.test.json`
- flags empty seed stubs, views with `columns: []`, a `folder:` key naming no folder or carrying a right but `E`, a role granted to everyone with no folder, a `personal` folder whose entities are not narrowed by `isCurrentUser`,
  manifest dependencies with no `deps/<code>.json`, and menu / folder / entity
  coverage gaps (grouped per folder; fix by restricting the menu with `folders` or
  adding the entity to the folder)

Pass `format: "summary"` on a big module: repeated findings are grouped and the full
list is written to a file the result names. Read that file before dismissing anything.

**Known false warnings:** `X() is not a DSL host function` for a function declared in
`logic/functions/*.dsl` (the checker has no library-function list yet). Confirm the
function exists in `logic/functions/` and tell the user it is a known false positive;
do not "fix" the call.

Read `files["_validate.json"]`. **Every `error` must be fixed** (apply the
backtrack protocol in `dforge-module-build`) before continuing. Review the
`warning`s with the user. Re-run `dforge_module_validate` until `ok: true`.

**Outputs gate.** Findings in the `outputs` family (`out:*`) mean the module does not
yet produce what the design promised: `out:not-built` (a print template/report/job
named in DESIGN.md Outputs is missing), `out:print-placeholder` (a template reads a
column the entity lacks), `out:no-access` (a runner lacks the right), `out:test-missing`.
Treat them as errors for release: fix them, or change the design row with the user.
Then walk the Outputs table and, for each `manual:` row, tell the user what to open
and check against the sample — the validator cannot render a document.

If `dforge_module_validate` returns a tool error or is unavailable, halt and
tell the user: the automated gate cannot be bypassed; resolve the tooling issue
before continuing.

Structural only — it doesn't judge intent, so still do Step 2.

## Step 2 — Pre-pack self-review (blocking gate)

Load `dforge://reference/validation-checklist` and work every section.

**Top install-blockers — scan these first.** Each is a documented real failure
the platform validator rejects:

1. **DSL dates** — `execute:` uses lowercase `now()`; never `TODAY()`/`NOW()`
   (formula-only → `'TODAY' is not defined`). Verify with
   `dforge_action_check({ moduleDir, actionCode })` per action.
2. **Roll-ups** — a total over a child set is a Generated (`G`) column with
   `SUM([set].[field])`, never a Formula (`F`), and it aggregates a **physical**
   child column (`D` or same-row `G`). A virtual `F`/`R`/`S` child fails with
   `column old.<field> does not exist`.
3. **Rights keys** — actions/reports take a **colon** (`action:x`);
   `folder:<code>` keys name a folder of the module and take `E` (module code for the root,
   `<module>_<child>` below); no `members` (it is `grantedTo`) and no `roles` map in `folders.json`; entities are bare or cross-module-dotted; deny by
   omitting, never `""`.
4. **Manifest** — no `translations` key; non-English locales in
   `supportedLocales` (never `en`/`en-US`); `moduleId` a valid UUID; `version`
   and `dbSchemaVersion` set; `security` has both `roles` and `folders`.
5. **Column defaults** — via `formula` / `numberSequence` / DSL, never a
   `defaultValue` key on an entity field.
6. **Seed + traits** — a seeded `audit-full` entity sets
   `created_by`/`last_updated_by: 0` on every record, or uses plain `audit`.

Remaining checklist areas: entity traits + `toString` + the FK+Reference pattern;
formula column shape; flags letters (`V I E M H` only); every entity has a
default grid and `dataSources` at root with `"order"` as a string array; menu
leaves use `dataViewCode` and bare icon names; every entity in at least one
role's rights; no script checks the user's role (all access is rights in `roles.json`); action `script` values are bare filenames; seed PKs numeric with
parents first; a `translations/<locale>.json` for every `supportedLocales` entry,
each carrying a label for every trait-provided field and every role, and a
`translations/README.<locale>.md` (pack and validate warn when one is missing). No English
file — install skips `en*.json`; English is the definitions' own short labels.
`module pack` generates `assets/data-model.svg` unless the module ships its own.

If translations are thin, run **`dforge_translation_sync`** now rather than
hand-patching — it fills exactly the keys install requires.

## Step 3 — Translation deferral check

Read `_brief/changelog.md`. If a translation deferral warning is present
("Translation files for [locales] are incomplete"), **halt**: install will fail
completeness validation. Run `dforge_translation_sync`, confirm the non-English
values are really translated (the tool seeds English placeholders), and clear the
warning before proceeding.

## Step 4 — Final inspect + version audit

Run `dforge_module_inspect`. Show a one-line summary — entity / view / action /
role / trigger / job counts. Then confirm both version strings with the user:

- **`version`** — always bump (semver) before packing.
- **`dbSchemaVersion`** — bump only if entity fields were added, removed, or
  type-changed since the last install.
- **Data on upgrade** — if the new version moves or reshapes existing rows, or
  removes an entity whose table must go, ship `migrations/<version>.sql` named by
  the new `version` and declare `"admin": ">=1.21.0"`. The installer generates the
  DDL; it never moves data or drops a table on its own. See
  `dforge://docs/conventions` § Upgrade Migrations.

Get explicit confirmation on both before packing. This version confirmation
applies only to the initial pack. During the install-fix loop, re-pack without
re-asking unless the fix changes the version strings.

## Step 5 — Pack + install

1. `dforge_module_pack` → the `.dforge` tarball. Blocked if any entity lacks a
   role granting Select; fix security coverage and re-run.
2. `dforge_module_install` with `DFORGE_URL` / `DFORGE_TOKEN`.

### Install-fix loop (mandatory)

1. **Call `dforge_module_install` yourself.** Never ask the user to run the
   install command for you.
2. If `ok: false`, read the returned `output` **in full** — it's the raw
   CLI/server validator output and it is the input to the next fix.
3. If it's a module defect, **fix it yourself.** Use the table below to pick the
   phase, then apply the backtrack protocol with the smallest suitable tool.
4. Re-run Step 1 (`validate`) until `ok: true`, then re-run only the Step 2
   checks for the area you touched, then pack and install again.
5. Repeat until install succeeds, or the remaining failure is clearly
   environment/tooling.

Environment/tooling failures include: 401/403 auth errors, network connectivity
refused, server-side feature not enabled for the tenant, and CLI version
incompatibility. All other errors are module defects.

After 4 failed install attempts without progress, pause the loop, summarize all
outstanding errors to the user, and ask how to proceed rather than continuing
autonomously.

| Install error pattern | Backtrack to |
|---|---|
| "unknown entity code" / "unknown view code" | Phase 1 or 3 |
| "missing translation key" | Phase 4 (`dforge_translation_sync`) |
| "FK constraint violation in seed data" | Phase 1 (seed load order) |
| "role right granted on unknown object" | Phase 5 |
| "action script not found" | Phase 2a |
| "formula compile error" | Phase 1 (field def) or Phase 2a (DSL) |
| "duplicate code" | wherever the duplicate was introduced |

**Phase 6 sign-off exception:** when install fails with a clear module defect
(schema validation, missing file/key, translation completeness, DSL compile
error, dependency contract, FK/seed/import error), do **not** ask the user for
sign-off before the corrective patch. The server has already rejected the
package — fix the referenced files, report what changed, and immediately re-run
validate → pack → install. Keep sign-off for product/design choices or genuinely
ambiguous fixes.

**If install hangs, or fails with a bare HTTP 500 or 400 "deadlock":** look for
a lock before touching the module. An install's `ALTER TABLE` waits behind any
open transaction on the module's tables — an idle `psql` session, an ad hoc
read left open, a script that never commits — and waits without a message,
for an hour or more. Check `pg_stat_activity` for a blocked `ALTER` and the
session holding it. Never install while scripts hold transactions on the
module's tables; run ad hoc scripts in autocommit.

**If install times out on the client while rebuilding a register cache:** the
server goes on and finishes (an analytic cache over 1.5 million postings took
about 18 minutes). Check the server log or the cache before installing again.

**Same version installed "successfully" but nothing changed:** a re-install of
the same `version` is skipped (`isEmpty: true`). Bump the version, or pass
`--force` on a dev tenant.

**Local dev stack pitfalls:**
- After installing into a local docker setup, restart `dforge-api` if the UI
  still shows the old metadata; its cache can stay stale.
- The tenant URL is `http://<tenant>._.localhost:5179`. `<tenant>.localhost`
  and `<tenant>_.localhost` sign into **another** tenant.
- "no token for tenant X": the CLI session expired (a token lasts about an
  hour). Run `dforge-cli auth login --url <tenant url>`.
- "tenant at db_schema_version … is ahead of this binary" after rebuilding the
  platform: install through the server with `--url`.
- Don't keep scaffold copies of a module (same `code`, another `moduleId`)
  anywhere a folder publish can pick them up.

**If install fails on auth (401/403) or connectivity (refused):** that is
credentials/connectivity, NOT a module defect. Tell the user to verify
`DFORGE_URL` and `DFORGE_TOKEN`. **Do not backtrack** to earlier phases.

**Exit criterion:** install exits 0 against a real tenant.

**Scenarios, when the module has `tests/*.test.json`** (writing and fixing them: `dforge-module-test`): run
`dforge-cli module test <moduleDir> --url <server>` (sign in first with
`dforge-cli auth login --url <server>`). Every test runs in a temporary workspace of
its own, a copy of a template that holds the module, every module it depends on and
their demo data; the copy is dropped when the test ends, so tests cannot affect each
other and a second run finds no duplicates. Dependencies are read from the folder next
to the module (`--modules-dir` for another), as a folder with `manifest.json` or a
`{code}[-{version}].dforge` package; one that is missing or outside its version
constraint fails the run before anything is installed, and all of them are named at
once. Flags: `--filter <text>`, `--keep` (keep each workspace for a day),
`--no-demo-data`, `--shared` (run in the workspace you are signed in to, in the
module's own folder, for debugging: tests commit there and a rerun can fail on
"matched 2 records"; a test with SQL in `given` or `expect` fails there).
`given` with records or SQL. Steps `insert` / `update` / `delete` / `action` (any step but `insert` may name the one
record it added, through an action's `insert()` or a synchronous trigger, with
`"$as": { "<name>": "<entity>" }`; the test fails unless exactly one was added), expectations
`record`, `count`, `error`, `refused: "canExecute"`, and checks over rows: `query` (a
`query.run` query as the test's user; `agg` group/sum/count/avg/min/max; at most 1000 rows),
`register` (an accounting register's balances per account, `params` for its interval),
`report` (a report run by its code, another module's as `"crm.sales_funnel"`, with `params`;
`dataset` is required when the report has more than one; `module validate` checks the report
and dataset against `ui/reports.json`, a dependency's report is left to the run)
and `sql` (read-only),
`module validate` reads a test file without a server: a `register` check must name an accounting
register of `registers.json` in full (`gl.ledger`, not `ledger`) with a `resource` it declares; a
`query` check must name an entity of the module, and every column its `columns`, `filter` and
`sort` name (a `count`'s `where` too) must be one of that entity's, a reference path checked by
its first column; a step's `"$as": { "q": "quote" }` must name an entity the module has, and the
name is then checked as that entity in later `update` values and `record` checks. An `insert` with
an object `$as`, or any other step with a string one, is reported. A dependency's registers and
entities are left to the run (core #1162),
matched with `equals` / `contains` / `rowCount` and `precision` (a whole number 0 to 28);
a truncated register, a report cut at the row cap, or a query that returned warnings fails the test. A step or expectation it does not
support **fails** the test, it is never skipped. Exit 0 all passed, 1 a test failed,
2 the run could not start. Exit 2 with a message that temporary workspaces are not
allowed means the server does not set `ModuleTests__Enabled=true` (the local docker
stack does; production never does) or the signed-in user is not an instance admin:
that is the environment, not a module defect. Needs CLI 0.2.43 or later. A failing
scenario is a module defect: fix it, then re-install.

**A role granted to everyone: check it as someone else.** You, the installer, are
assigned every role of the module, so every action and report works for you, in the
tests and in the UI alike. A user who holds a `grantedTo: "everyone"` role only because
everyone does gets its entity and folder rights but not its `action:` / `report:` /
`sp:` grants (`references/security.md` § A role everyone holds). If the module has
such a role, run its self-service scenarios signed in as a user who has been assigned
no role of the module, or ask the user to; the install check alone does not show it.

## Step 6 — Record and close out

1. `dforge_module_plan({ action: "complete_phase", moduleDir, phase: "6", note: "installed v<x.y.z>", apply: true })` (one call at a time; never parallel).
   Coming back to a finished module for a second iteration: open it with
   `dforge_module_plan({ action: "begin_change", moduleDir, note })`, build, ship
   again, then `end_change`.
2. **Ask the user**: "Delete `_brief/` (session scratch), or move it to `docs/`
   as committed design rationale?" Wait for the answer — don't act unilaterally.
3. Suggest a `git commit` summarizing the module. **Do not commit unless the user
   asks.**
