# Changelog

All notable changes to `@dforge-core/dforge-mcp`. This project uses semver-ish
`0.1.0-rc.N` pre-release tags; the published version is set at publish time via
the release workflow, so committed `package.json` versions are placeholders.

## Unreleased

- `filters.md`: a folder's `rowFilter` does not fill a plain equality into a new record, with or without `quickAdd`.
- `column-types.md`: a computed status gets translated labels as a `dropdown` formula column.
- `field-types.md`: a column default that reads the record (`[trip].[vehicle_id]`) is filled by the app when a record is created, so a set row can take its parent's values. Needs a platform release with core #1950.

## 0.2.78 - 2026-12-23

**`@dforge-core/metadata` 0.0.77.**

- `domains.schema.json`: an option `value` may be a number, for a domain over a numeric column.

## 0.2.77 - 2026-12-23

**`@dforge-core/metadata` 0.0.76 and dforge-cli 0.2.62.**

- `reports.schema.json`: a layout panel accepts `listenTo`, the cross-filter from another panel.
- `dforge_module_install` runs CLI 0.2.62: the audit history records lines removed and links cleared by a delete, and a register report honours `visible: false` in `columnsDef`.

## 0.2.76 - 2026-12-22

**`@dforge-core/metadata` 0.0.75 and dforge-cli 0.2.61.**

- `entity.schema.json`: a dropdown option `value` may be a number, for a numeric column; `field-types.md` says so.
- `dforge_module_validate` / `pack` / `install` run CLI 0.2.61: a bad `logic/webhooks.json` and a ref param assigned whole to a column are refused.

**Phase 0c checks every writer a rule's mechanism does not reach, before the design is confirmed.** `dforge_module_plan` returns new text in the design template, the design items, the gap detection and one semantic check; its inputs and result fields are unchanged. No schema changes.

- `dforge-module-design`: a write-path check runs before the gap scan. For every rule enforced by a trigger, a derived column or a job, it lists the writers of the rows and columns involved (actions, jobs, imports, seed data, `onDelete` `cascade` / `setNull`) and closes each path the mechanism misses with a remedy that reaches it: a synchronous `update` trigger only for an action's own write; a check constraint or the writing script for DSL and job writes; a database constraint or a stated exception for imports and seed data; `restrict` or no `onDelete` for a cascade. A check constraint cannot refuse a delete, so a state-dependent rule on a DSL `delete()` is held by the deleting script.
- `dforge_module_plan`: the `DESIGN.md` template's Rules & Constraints table has a Write paths column, design item 8b asks for the paths, and `gapDetection` starts with the write-path check.
- `dforge_module_plan` `validate`: the semantic check on rule enforcement also asks whether each writer the mechanism does not reach is covered by another stated mechanism or is a deliberate, stated exception. A `DESIGN.md` written from the older three-column table has to name its write paths to pass it.

## 0.2.75 - 2026-12-22

**The design skill reads the platform references for the mechanisms it chooses, and the references state limits that were only in dForge-core.** One tool change: `dforge_module_plan` `check` returns `serverVersion`. No schema changes.

- `dforge-module-design`: before a mechanism goes into `DESIGN.md`, the skill reads its reference (a table maps triggers, actions, roles, reports, seed data, notifications and settings to the file and section). Every rule in Rules & Constraints names the write paths that enforce it, read from the new `action-dsl.md` § Write paths; the skill points to the references and no longer restates them, and its list of facts that most often break a design names the section to read for each. A point no reference answers is cited from the dForge-core source or marked unverified, not left "to confirm in Phase N". A note says how to tell which side is behind when a reference and a tool disagree (the MCP server's version first, then the skills copy, then the reference itself) before asking for either upgrade.
- `action-dsl.md` § Write paths (new): which paths reach `before_*` triggers, `insert` / `update` / `status_change` / `delete` / `any` triggers and database constraints: `data.insert` / `data.update` / `data.delete`, an action's own `[field] = value`, and DSL writes, job writes, imports and seed data. Deletion rules name their paths too: a synchronous `delete` trigger runs after the row is gone and reads it as `[field]` (`old[field]` holds the same values); rows a foreign key cascades away or clears with `setNull` raise no event; a foreign key holds a referential rule on every path, a state-dependent one holds on `data.delete` only, and a design lists the cascades and `setNull` references that could go around it and uses `noAction` or `restrict` there (a `delete` trigger on the parent cannot check the children: they are already gone). A document posted through a register needs none of this; the platform's database guard refuses its delete on every path.
- `dforge_module_plan` `check` returns `serverVersion`, so an agent can tell a stale MCP server from a stale skills copy; the design skill's version note uses it.
- `security.md`, `patterns/own-card-role.md`: a role granted to everyone gives entity and folder rights only; its `action:`, `report:` and `sp:` grants count only for a user the role is also assigned to (the installing user is assigned every role, so the author's own test passes). A user who holds it only as everyone cannot run an action or a report with a stored-procedure dataset, nor any report in a module with `report-security`; without that feature the `report:` right gates only the record's report menu. A trigger's action is not checked against the user's `action:` right.
- `action-dsl.md`: a text param has no maximum length (the server checks `required`, `min` / `max` and a period's shape, on `action.execute` only; `maxLength=` installs and is ignored); `notify()` text is not translated, takes no placeholders, has no "everyone holding a role" recipient, and drops a user id of 0 or null or one naming no user; `$[setting]` in `canExecute` is evaluated by the server from platform 1.29.2, the client reads it only when the folder's settings are already loaded (else null, so the button can disagree), a keyless call evaluates no `canExecute`, and the bullet that still listed settings as refused is corrected; a wrong-state refusal is `ACTION_NOT_AVAILABLE` from platform 1.29.0 (the text still said `ACTION_EXECUTION_FAIL`); a `canExecute` that does not parse installs with a warning and gates nothing.
- `reports.md`: a stored procedure receives only its declared params, passed positionally in the declared order; each takes the report param of the same name, else the dataset's default, else NULL. There are no system params and no session setting, so a stored-procedure dataset has no user or folder context.
- `translations.md`: seed data rows are not translated; a list with translated labels is a dropdown or a column domain.
- `dforge-module-test`, `dforge-module-ship`: the installer is assigned every role, so a test or an install check run as the installer does not show what a self-service user is refused; both say to check a role granted to everyone as a user assigned no role of the module.
- `jobs.md` points to § Write paths (a job's writes run no trigger); `manifest.md` names the record report menu as the one place the `report:` right is read without `report-security`.
- The router skill and the README no longer say Phase 0 needs none of the platform detail.

## 0.2.74 - 2026-12-21

**The vendored data-view schema declares `viewConfig.singleRecord`, and checks two `viewConfig`s it had been letting through (dForge-core, `@dforge-core/metadata` 0.0.74).** No tool changes.

- `data-views.schema.json`: every view type's `viewConfig` declares `singleRecord`. `references/data-views.md` has documented it since 0.2.73, but no `viewConfig` declared it and each is `additionalProperties: false`, so a view that set it was refused by the editor and by `dforge://schema/data-views` while the installer accepted it.
- A view that omits `viewType` now has its `viewConfig` checked as a grid's, which is what it is at run time; a `checklist` view's `viewConfig` is checked against `checklistViewConfig` at last — it was declared but never bound to the type. Both were unchecked before, so a wrong key there is refused now where the editor used to stay quiet.
- The `card-layouts.schema.json` note left open in 0.2.73 is settled: the vendored copy carries the set tab's `hideTitle` default.

## 0.2.73 - 2026-12-20

**A role opens a folder with `folder:<code>`; `members` becomes `grantedTo`; personal folders and single-record views (dForge-core, `@dforge-core/metadata` 0.0.73).** The tools and the skills no longer call folder access an open platform question.

- `dforge_role_add` and `dforge_role_right_set` accept `folder:<code>` (`E` only). The code is the module code for the root folder and `<module>_<child>` below it; a key naming no folder of the module is refused. `dforge_role_add` takes `grantedTo: "everyone"` (a role every signed-in user holds) and refuses it without at least one `folder:` key.
- `dforge_folder_add` and `dforge_folder_modify` take `personal` (a folder about the reader, listed in My Work); `dforge_folder_modify` can `unset` it.
- `dforge_module_validate` checks `folder:` keys against the module's folders and the value, refuses `members` (renamed `grantedTo`), a role granted to everyone with no folder, a `roles` map on a folder, and a `personal` folder with no entities or an entity whose `rowFilter` does not require `isCurrentUser`. A design Permissions Matrix row for `folder:<code>` is now checked like any other grant.
- Skills and references: `security.md` (`folder:` keys, `grantedTo`, `personal`), `data-views.md` (`viewConfig.singleRecord`), `filters.md` (the columns `data.insert` fills from an `isCurrentUser` row filter), `patterns/own-card-role.md` (rewritten around a `personal` folder, a `grantedTo` role and `singleRecord`), and the build, ship and checklist texts that said folder binding was unsupported.
- Vendored `folders.schema.json` and `roles.schema.json` follow `@dforge-core/metadata` 0.0.73; the CLI dependency is `^0.2.60`.

## 0.2.72 - 2026-12-19

**Card layouts and dropdown paths documented (dForge-core#1941).** `data-views.md` (card layouts): a field's `hideLabel`, a set tab hides its title and border by default and shows the row count (`hideTitle: false` keeps them), and a multiline field with no `width` fills its column in a multi-column section. `field-types.md`: a `dropdown` with `params.path` shows as a path of steps, what pack and install refuse, and `params.gridWidth`. The vendored `card-layouts.schema.json` follows `@dforge-core/metadata` once it is released with the `hideTitle` default.

**Entity aliases documented (dForge-core#1934).** New `aliases.md` reference (`dforge://reference/aliases`): when to give each kind of one table its own alias (`aliasOf` + equality `filter` + `defaults` + own `numberSequence`), the rules and install refusals, and the wiring of rights, views and menus to the alias code. Registered as the MCP resource `dforge://reference/aliases` and listed in the `dforge-mcp-author` skill's reference index; routed from `dforge-module-build`. `filters.md`, `conventions.md` and `manifest.md` point to it, and `data-views.md` gains a common mistake: a data view's filter only selects records, so it does not pre-fill the discriminator on **+ New** (give each kind an alias instead). The vendored `entity.schema.json` still lacks `aliasOf` until `@dforge-core/metadata` is released with it (0.0.71 on npm does not have it), so the schema check warns on alias files until then.

**`dforge_module_validate` understands aliases.** It built each entity's column set from its own fields and traits, so a data view over an alias was refused for showing the base's columns, and an alias's inherited `toString` placeholders were refused too. An alias now gets its base's columns (and primary key) when the base is this module's own entity; an alias of another module's entity is not column-checked. An alias with no `toString` inherits the base's without a warning. New `checkAliases` reports what the installer refuses: `fields` or `views` on an alias, an alias of an alias or of itself, a missing base, a missing or empty `filter`, a filter/default column that is not a plain column of the base (or is an identity column), a `numberSequence` column the base lacks, a non-scalar value, and a column in both `filter` and `defaults`. Column names compare case-insensitively, as the installer does. Tests in `test/aliases.test.ts`.

## 0.2.71 - 2026-12-18

**Author references document trigger, lock, flag and migration edge cases.** Documentation only, no tool changes.

- `action-dsl.md`: an action's own `[field] = value` write does not reach a `before_update` trigger (guard it with an `async: false` `update` trigger); a `select(..., lock: true)` in a before trigger holds nothing; `old[field]` is read before the write's transaction starts; an `insert` trigger that moves the row out of the caller's folder fails the insert with `ROW_FILTER_REJECTED`; a transacted action's own record is already locked, and non-transacted batches trade deadlocks for partial commits; `error()` rolls back only a transacted action; an action may target another module's entity; `error()` messages are one string literal.
- `flags.md`: a column without `E` is read-only for every update, with two exceptions on insert (a mandatory column with no default, and a register's posting state, gated by `postAction` / `unpostAction`).
- `manifest.md`: a migration runs before the upgrade registers folders, roles and actions; a removed field keeps its column and data; converting a typed column to a `G` roll-up in place overwrites the stored values before the migration runs.
- `menus.md`: what a bridge module's menu may merge into. `data-views.md`: card layouts, with `isDefault` honoured on any install while the view has no default. `security.md`: columns the folder's view does not mark editable are dropped silently. `column-types.md`: an extension column's `link` creates no foreign key. `formulas.md`: `TODAY()` arithmetic in a data column's formula is left empty on an API insert.

## 0.2.70 - 2026-12-16

**`select()` can lock the rows it reads; a reaction may only warn.** `action-dsl.md` documents `select()`'s `lock: true` option (rows held until the run's transaction ends, to serialize writers on a parent row; refused outside a transaction and with `groupBy`, `having` or an aggregate) and no longer lists `FOR UPDATE` as a reason to reach for `query()`. `reactions.md` describes a warning-only rule (`warn()` and `{}`, never blocks the save) with the duplicate-check pattern.

**`dforge_view_add` and `dforge_view_modify` accept the `checklist` view type.** They refused it at input validation, so a checklist view could only be written by hand in `ui/data_views.json` (#42).

**Stored procedure names are translated and checked; stale translation keys warn.** A stored procedure with a `description` needs `storedProcedures.<code>.label` per `supportedLocales` entry (`module pack` / `dforge_module_validate` refuse a missing one, install warns), and an exported module keeps it. Install also warns about a translation key naming a view, folder, menu, action, report, setting, print/export template or procedure the module does not declare. `translations.md` documents both. Needs core with admin 1.45.1.

**Print template titles are checked for translation.** With `supportedLocales`, `module pack` and `dforge_module_validate` refuse a print template (not a snippet) that has no `print_templates.<code>.label` in a locale; install only warns. `translations.md`: the `print_templates` section is no longer listed as ignored.

**Excel export template names are translatable and checked; card tabs are checked.** `export_templates.<code>.label` in `translations/<locale>.json` names an export template (the grid's Export menu) per locale, required for each `supportedLocales` entry by `module pack` / `dforge_module_validate` (install warns). A `tabGroup` tab of type `section` takes its title from the section's `label`, so a section with none, or a tab naming a section the layout lacks, is refused. `translations.md` documents both, and the `columnGroups` headings it had left out. Needs core with admin 1.45.0.

`@dforge-core/metadata` ^0.0.71, `@dforge-core/dforge-cli` ^0.2.58.

## 0.2.69 - 2026-12-11

**Skills synced with dForge-core.** `manifest.md`: the default dashboard's grid bounds are `h` ≤ 24 and `y + h` ≤ 240; a markdown tile's `body` and a section-header's text are strings, and a language map there is refused (core #1821); `dforge_module_validate`, pack and install apply the same rules to `ui/dashboards.json` (core #1825), and a dashboard needs the module's root folder.

`dforge_module_validate` and `module pack` now warn when the module's own name or description (`translations/<locale>.json`, `module` block) is missing in a declared language. An action's `logHistory: false` keeps its run out of the record's history.

`action-dsl.md`: a new section on `before_insert` / `before_update` triggers (a row filled or refused ahead of the write, what can be assigned, the concurrency guard), and trigger and webhook event names are lower case only (core #1909). `reactions.md` points to it.

`dforge_trigger_add` takes `before_insert` and `before_update`. They are never async: `async` is left out of the written trigger, and `async: true` is refused (the platform refuses it at pack and install). Every other event keeps `async` defaulting to true.

`reports.md` and `action-dsl.md`: the date range param (`params.range: true`, `range=true presets=[...]` in an action), its spans, `between` and `@period.from` / `@period.to` in a filter, and what a call that omits the period gets.

`@dforge-core/metadata` ^0.0.70, `@dforge-core/dforge-cli` ^0.2.57.

## 0.2.68 - 2026-12-09

**`dforge_module_plan` validate keeps the build record.** Validating a built module again (after `docs/REQUIREMENTS.md` or `docs/DESIGN.md` changed, e.g. in a `begin_change` iteration) rewrote `docs/phase.json` from scratch and lost `phases` and `iterations`, so `check` reported nothing built and a declined phase was proposed again. It now keeps both (core #1772).

`@dforge-core/metadata` ^0.0.67, `@dforge-core/dforge-cli` ^0.2.54.

## 0.2.67 - 2026-12-07

**Skills synced with dForge-core.** `action-dsl.md`: a script runs on the caller's clock (the workspace's in a background run), so a `timestamp` column reads as that wall clock, is written back with its digits, and is matched by it in `update()` / `delete()` / `getRecord()` keys and `select()` filters (core #1722); `touched('entity')` after a raw `query()` / `callProc()` write refreshes open grids and cards at commit; `select()` takes aggregates (`'count(*) as n'`, `sum`, `avg`, `min`, `max`, `count(distinct …)`), `groupBy` and `having`; the rule is to use `select()` / `insert()` / `update()` / `delete()` wherever they can say it, because a hand-qualified schema fails for a hyphenated module (`ua_accounting.x` for `ua-accounting`, core #664). A module that calls `touched()` or uses aggregates needs a `@dforge-core/dforge-cli` that carries them, else `dforge_module_validate` reports "'touched' is not defined". `queries.md`: `having`, a top-N `limit` and `count_distinct` in `query.run`. `dforge-module-build`: the same rule.

`@dforge-core/metadata` ^0.0.66, `@dforge-core/dforge-cli` ^0.2.53.

## 0.2.66 - 2026-12-06

**Skills synced with dForge-core.** `jobs.md`: the scheduled-job action example passes `module validate` — it used a `for d in drafts` loop, `days()` and `callAction()`, none of which the DSL has (core #1809). `action-dsl.md`: a variable must not be named `old`, which is read as the pre-change value syntax. `reports.md`: a `datetime` param's formula default and its `today` / `now()` bounds are on the viewer's clock, not UTC (core #1766). `registers.md`: a `balance` register's state entity needs a unique constraint over the register's dimensions unless `autoCreate: false`; install refuses it otherwise (core #1739). `conventions.md`, `translations.md`: an installed module shows `translations/README.<locale>.md` on its folder page and under Administration → Modules, after a reinstall or an upgrade for a module installed earlier (core #1773).

**Skills synced with dForge-core.** `translations.md`, `validation-checklist.md`: a description of a view, action, report, setting or register is translated by `desc`; `module pack` and `dforge_module_validate` warn about a missing or empty one in a declared locale, naming the file and key (core #1832). A report's translation takes `desc`.

**Skills synced with dForge-core.** `action-dsl.md`: `insert()` / `update()` take a `printPdf()` result for a file or image column — the record gets its own copy, only the PDF's owner or an admin may use it, `update()` copies once a row matches.

`@dforge-core/metadata` ^0.0.65 (vendored `dashboards.schema.json`), `@dforge-core/dforge-cli` ^0.2.52.

## 0.2.65 - 2026-12-01

**Skills synced with dForge-core.** `manifest.md`: a module ships its default dashboard in `ui/dashboards.json` (at most 10 tiles on the 12-column grid, tile types and the `config` of each, translatable labels). `data-views.md`: `startEditing` on a `checklist` view. `@dforge-core/metadata` 0.0.64 (vendored `dashboards.schema.json` and `startEditing` in the data-views schema).

**Module tests report the failed step.** `dforge-module-test`: a step that fails and that no `error` or `refused` expects now fails the test with its own error (`A step failed with CODE: message`) before any `count` or `record` check reads the data; `error` and `refused` are checked first (core #1763). Needs a `@dforge-core/dforge-cli` that carries the fix.

## 0.2.64 - 2026-11-27

**Skills synced with dForge-core.** `data-views.md`: the `checklist` view type and a set column shown as a checklist on a card (`fieldTypeCd: "checklist"`, or `sets.<column>` in `ui/card_layouts.json`) (core #1572); the matrix date axis takes `grain` `day`, `month`, `quarter` or `year`, each with its own `window`, replacing the "roadmap, don't author against it" note (core #1570); `viewConfig.colorRules` on a `grid` and a `list` view (core #1752). `dforge-module-ship`: `module validate` checks a module test's `register`, `query` and `$as` against the module without a server (core #1162). `field-types.md`: `params.todo: true` marks a yes/no column as the one a checklist ticks; the `checklist` set field type (core #1572).

**New skill `dforge-module-test`:** how to write, run and fix module tests — what a scenario should cover per module element, the shape of each step and check, keeping a test independent of demo data, what the runner cannot test yet (other users, async work, upgrade passes, general actions), and how to read a failure. `dforge-module-build` now points to it instead of carrying the scenario text; the `dforge-mcp-author` router and the README list it.

**Dependencies.** `@dforge-core/metadata` 0.0.63 (vendored schemas: the `checklist` field type, `params.todo`, matrix date `grain`, `viewConfig.colorRules` on every card view, kanban `groupByOptions` / `laneTotals`, entity `color`, report column-header translations) and `@dforge-core/dforge-cli` 0.2.50 (`module validate` checks registers, query columns, `$as` steps and `"$name.column"` in module tests; pack and install refuse an unsupported matrix date axis, a bad `colorRules` and a bad kanban `viewConfig`).

## 0.2.63 - 2026-11-23

**Skills.** `dforge-module-ship`: module tests check a report by its code with `{ "report": "code", "dataset"?, "params"? }` (another module's as `"crm.sales_funnel"`); `dataset` is required when the report has more than one; a result cut at the row cap or run with warnings fails the check; `module validate` checks the report and dataset against `ui/reports.json` (core #1162).

**Dependencies.** `@dforge-core/metadata` 0.0.61 (vendored `test_scenario` schema: the `report` expectation) and `@dforge-core/dforge-cli` 0.2.48 (`module test` runs `report` checks).

## 0.2.62 - 2026-11-20

**Skills synced with dForge-core (#1725-#1744).** `action-dsl.md`: a `date` / `datetime` action parameter goes straight into a message placeholder (`{ date: params[date_from] }`), never through `new Date()` (core #1735); `fmt(value, fieldType, precision?)` writes a message value as a column of that type, and replaces `{total:n2}` as the advice for amounts (core #1744). `formulas.md`: `DATE(v)` is the calendar day, read in the requester's zone, null for a value that is not a date; `DATEDIFF(…, 'DAY')` between dates counts wall-clock days across daylight saving; take `DATE()` of a date-time first (i-1182, #1727). Build and ship skills: module tests with `{ "sql" }` in `given` (commits) and `expect` (reads, row matchers), only in a temporary workspace; what raw SQL skips (#1725). `conventions.md` README section: the per-language fallback and the `assets/data-model.svg` that `module pack` generates (`dforge-cli module diagram`) (#1729). `column-types.md`, `registers.md`, `print-templates.md`: a register `Q` column takes `before` in place of `asOf`, the balance strictly before the record's moment, without the document's own movements (core #1726).

**Dependencies.** `@dforge-core/metadata` 0.0.60 (vendored `entity` schema: a register query column takes `before` in place of `asOf`; the DSL checker knows `fmt()`) and `@dforge-core/dforge-cli` 0.2.47 (`fmt(value, fieldType, precision?)` in message values; `DATE(v)` drops the time of day; a register query column reads the balance `before` a moment).

## 0.2.61 - 2026-11-19

**Skills synced with dForge-core.** `manifest.md`: `secrets` declarations (undeclared code refused once declared, per-folder values). `column-types.md`: `lookupCreate` on an entity and on a Reference column. `dforge-module-ship`: module tests with `$as`, `query` and `register` row checks.

**Release.** Merges the 0.2.59 skills branch with 0.2.60 (both were published from different branches, so 0.2.60 lacked the 0.2.59 skill changes).

## 0.2.60 - 2026-11-19

**Dependencies.** `@dforge-core/metadata` 0.0.59 (module tests accept `{ "sql": … }` in `given` and `expect`; translations accept a `secrets` section) and `@dforge-core/dforge-cli` 0.2.46 (`module pack` / `module validate` warn about a missing `translations/README.<locale>.md`; pack adds a generated `assets/data-model.svg`). 0.2.59 was published without a changelog entry.

**Messages are written for the reader.** The action-DSL reference says what a date, time or number placeholder prints (the reader's chosen format over their browser locale; a whole number stays plain digits; `{total:n2}`, `{date:D}` name a format).

**New skill `dforge-module-discovery` (draft).** A stage before Phase 0 for a new module described as a business problem: it interviews the user about the task (how it works now, what hurts, scale, goals), proposes a typical solution (entities, statuses, calculations, notifications, reports, scenarios) for the user to correct, and writes one approved `docs/SPEC.md` that `dforge-module-design` uses. It asks only what Phase 0b does not (business analysis, lifecycle, calculations, notifications, documents with a sample, initial data) and produces the `## Access Needs` and `## Outputs` sections in the Phase 0b shape. Not yet routed from `dforge-mcp-author`.

**README per language.** The author skills describe `translations/README.<locale>.md` (shown to readers of that language on the marketplace, dforge.io and the in-app dialog; a missing one is a `module pack` / `module validate` warning, never an error), the storefront page's three tabs (Details = README, Features = generated, Changelog = `changelog/<version>.md`) and `> [!NOTE]`-style callouts. The warning needs `@dforge-core/dforge-cli` 0.2.46.

## 0.2.59 - 2026-11-18

**Skills synced with dForge-core.** `translations.md`: report panel titles (`reports.<cd>.panels`, opt-in). `menus.md` rule 8: entities-only and bridge modules drop their old folders on upgrade, and a host upgrade keeps what a bridge merged. `action-dsl.md`: `notify(userId, msg, { entity, recordId, caption? })` links to another record; a library function of another module reads its provider's settings, secrets and number prefixes.

**Dependencies.** `@dforge-core/metadata` 0.0.58 (vendored schemas: manifest `secrets`, entity and column `lookupCreate`, module-test checks over rows and `$as`; `notify()` with a record link in the DSL checker) and `@dforge-core/dforge-cli` 0.2.45 (`module validate` checks declared secrets and module tests).

## 0.2.58 - 2026-11-14

**Workflow checks in `dforge_module_validate`.** A dropdown column that actions set with literals (`[status] = 'approved'`) is read as a status machine. Errors: `wf:status-unknown-value` (an action sets a value that is not an option). Warnings: `wf:status-unknown-from` (canExecute tests a value that is not an option), `wf:status-no-default` (no literal default, so a creator can send any status), `wf:status-editable` (E flag: users can skip the transitions). For a column users cannot edit and that actions drive to two or more values: `wf:status-unreachable` (no action leads into an option), `wf:status-no-exit` (no canExecute tests an option; the last option is taken as final), `wf:transition-open` (an action that sets the status without testing it). Only literals are read; a value computed at run time is never reported.

**Pattern library, verified on a tenant.** Patterns posted-document-print, excel-export, own-card-role, status-machine-document and approval-by-amount are served as `dforge://pattern/<name>`; `$[setting]` is allowed in `canExecute` on current platforms (limits by band, with a setting change taking effect at once), and an own-card folder works with `inheritSecurity: false` once core grants the installer the child's roles (commit d192478be).

**Dependencies.** `@dforge-core/metadata` 0.0.57 (the checker accepts `$[setting]`, no more false `dsl/unknown-column`) and `@dforge-core/dforge-cli` 0.2.44 (compiles `exportXlsx`). `pnpm-workspace.yaml` installs only the native CLI binary for the current machine (`supportedArchitectures`) and no longer lists every release by hand in `minimumReleaseAgeExclude`. When the CLI launcher is present but its native binary package was skipped, the tools now say so and how to fix it, instead of reporting an old CLI.

## 0.2.57 - 2026-11-14

**Outputs are specified up front and traced.** Intake now asks what the module must produce (printed documents, statutory/management reports, data exports, feeds, mails) and asks for a sample or the regulatory form; the answers go to `## Outputs` in REQUIREMENTS.md as `O-1 …`. DESIGN.md gets a machine-readable `## Outputs` table `| Output | Kind | Source | Mechanism | Run by | Verified by |`; `dforge_module_plan validate` checks that every id has a row (and the reverse), that sources are entities of the design, and that each runner holds the matching Permissions Matrix right, and adds a semantic check that every datum on a sample exists as a field. `dforge_module_validate` traces each row into the module (`out:not-built`, `out:source`, `out:no-access`, `out:test-missing`) and checks every print template: bound entity, template file, and the columns it reads (`out:print-placeholder`). Mechanisms follow what the platform does: `export:<entity>` is `data.export` (csv/xlsx of one entity: visible, non-identity, non-formula/set/query columns — `out:export-column`), PDF and mail come from actions calling `printPdf()`/`sendEmail()` (`out:mechanism-mismatch`; `out:print-in-job` because a scheduled job cannot print). Fixed a false `perm:action-without-select` for an action whose `entityCode` is written with its own module prefix. Findings carry the `outputs` family in the summary line.

**Excel export templates.** New output mechanism `xlsx:<template>` for an Excel form of one entity's rows (`ui/export_templates.json` + `export_templates/*.xlsx`, filled by the grid's Export menu or `exportXlsx()` in an action). The vendored `export-templates` schema is wired into the write guard and validate; `out:xlsx-entity`, `out:xlsx-file`, `out:not-built` and `out:export-column` apply to it, an `export` output run by an action must call `exportXlsx()`, and a job that calls it is flagged (`out:print-in-job`). `perm:role-missing` is a warning until Phase 5; `out:print-setting` flags a print form that reads an undeclared `_settings.<code>`; the print-template reference no longer lists a manifest key (the installer finds `ui/print_templates.json` itself).

**`shortDescription` in the manifest.** The vendored manifest schema allows `shortDescription` (at most 1000 characters, the marketplace card text) and says what `description` is used for (`@dforge-core/metadata` 0.0.55).

## 0.2.56 - 2026-11-14

**Roles and access are specified up front and checked.** Intake now asks per user type what it must reach and what it must not see (`## Access Needs` in REQUIREMENTS.md; `dforge_module_plan validate` warns when it is missing). The DESIGN.md Permissions Matrix is a machine-readable table `| Role | Object | Rights | Statements |`, checked for format, entity/action coverage and statement ids. `dforge_module_validate` compares `security/roles.json` to that table row by row (missing, extra, differing and denied-but-granted rights are errors) and checks per-role reachability: writes without Select, actions/reports whose entity the role cannot read, actions nobody can run, and actions nobody can run. A trigger action needs no Execute (triggers bypass it), so no longer warns. Findings carry the `permissions` family in the summary line.

**Module creation and import no longer clobber or leave junk.** `dforge_module_create` now writes the `deps/<module>.json` contract together with each declared dependency (pass `{module, entities}`; a bare non-system code is refused), accepts `supportedLocales`, and no longer scaffolds empty seed stubs or column-less grid views. `dforge_dependency_add` is idempotent and repairing: it creates a missing contract, adds entities and moves the version range for a dependency that is already declared. `dforge_entity_add`, `dforge_dbml_import` and `dforge_module_import` now merge into `ui/*.json` and `security/roles.json` instead of regenerating them, so existing roles, rights, custom views, child folders and menu sections survive. `dforge_dbml_import` carries Enum (dropdown options), unique, defaults (as formulas), varchar length, numeric precision, int/bigint, simple CHECK constraints and notes, writes the correct `otherKey`, parses one-line tables, accepts `onExisting: skip|replace`, and returns a loss report naming every source construct it could not carry.

**Field tools.** They no longer write a derived `dbDatatype` into formula columns, and `baseDatatypeCd` values outside the schema enum (for example `text`, `datetime`) are rejected with the right code suggested. `dforge_entity_rollup_add` accepts `COUNT` over the child's primary key, and `dforge_entity_status_add` gains `editable: false` for action-driven, read-only statuses. `dforge_entity_field_modify` merges `params` (null removes a key) and warns about type changes (`dbSchemaVersion`, migrations) and dependants. `field_remove` and `field_rename` fix `toString` and constraints where possible and list every remaining reference (reports, tests, DSL, translations, formulas) in a `references` section.

**`dforge_translation_sync` generates every key the pack/validate completeness check requires:** action parameter labels (from the script's `params:` block), report labels, report parameter labels and dataset captions, register labels, constraint messages, dropdown option labels, and menu items in the flat `menus.<menu>.items.<code>.label` form the translations schema requires (nested `items.items` and a `description` under a report are schema errors). `prune: true` now removes only keys whose owner no longer exists. The sync summary lists action messages that join text and values, since those cannot be translated.

**`dforge_module_plan`** keeps the phase ledger reliably: pass `apply: true` to write `docs/phase.json` (and CLAUDE.md) directly, `check` reports when the ledger lags behind what the module already proves, and every returned CLAUDE.md keeps earlier phase ticks. New `begin_change` / `end_change` actions open an iteration on a finished module so a second round of work is recorded in `iterations` without overwriting the first build. The Relationship completeness check now parses numbered entity lists, and a check that cannot run is reported as SKIPPED, not PASS. The DESIGN.md template gains Visibility, Rules & Constraints (with the enforcing mechanism), Notifications and Permissions Matrix sections (warn-level when missing), plus a warn-level check for duplicate or undefined statement IDs (S-/N-/V-/U-/R-/P-n).

**`dforge_module_validate`** takes `format: "summary"`, which groups repeated findings by rule with a count and three examples and writes the complete list to a file. It validates `tests/*.test.json` against the test-scenario schema, runs every module JSON file against its vendored schema (the `dforge-cli module validate` and `pack` checks do not do this; findings are warnings), and flags empty seed stubs, data-view sources with `columns: []`, `folder:` keys in role rights, manifest dependencies without `deps/<code>.json`, and menus whose folders lack the entities of their items. Library function names from `logic/functions/*.dsl` are handed to the DSL checker as `libraryFunctions`; the false "not a DSL host function" warnings disappear once `@dforge-core/metadata` honours that field.

**New tools.** `dforge_entity_configure` (entity `toString` template, `numberSequence` with its required `defaultPrefix`, unique/check constraints, description), `dforge_manifest_set` (supportedLocales, features, description, category, tags, icon and other manifest metadata, unknown keys refused) and `dforge_action_modify` (update an existing action's DSL and registry entry with the same static DSL check as `action_add`). `dforge_menu_add` can create a report leaf (`reportCode`) and scope the root menu with `folders`. `dforge_role_add` and `dforge_role_right_set` refuse `folder:<code>` rights, which the CLI rejects. `dforge_view_add` fills default grid columns from the entity, and view/seed tools reject an empty entity code. Parallel `action_add` previews each return a stale `ui/actions.json`, so those calls must run sequentially.

**Skills and docs** match the tools: `apply: true` for `complete_phase`, `begin_change` for a second iteration, the new configure/modify tools instead of hand-edited JSON, flat menu translation keys, menu-level `folders` and the coverage rule, a required `defaultPrefix` for number sequences, `getSetting()` in actions, additive DBML import with a loss report. They no longer teach `folder:<code>` role rights (how a role binds to a folder is an open platform question), `IF()` in `execute:`, or uuid keys in migrations.

**Round 3 fixes.** `dforge_manifest_set`, `dforge_entity_configure`, `dforge_action_modify` and `dforge_menu_add` no longer treat the transport flag `apply` as one of their own keys (manifest_set failed on every call with "Manifest key 'apply' cannot be set"); the server's envelope now strips it, and tests drive each new tool through that envelope with and without `apply: true`. New `dforge_folder_modify` edits an existing folder: bind or unbind entities (`viewName`, `quickAdd`, `rowFilter`), set label/description/icon/color/inheritSecurity, checked against `folders.schema.json`. `dforge_module_plan` appends `statements` to the open iteration from `complete_phase` and from the new `note_change` action (deduplicated). `dforge_entity_add`, `dforge_module_import` and `dforge_dbml_import` take `adminRights` (default `SIUDC`) for the admin role. `dforge_entity_configure` refuses check-constraint expressions that use formula bracket syntax (`[col]`) or name a column the entity does not have, as `dforge_module_validate` would later. The DSL "qualify the entity code" warning now says it concerns DSL built-in arguments only; entity keys elsewhere stay bare.

**Round 3b fixes.** `dforge_entity_field_add` assigns the next free `orderNum` (max + 10) and a `description` when omitted, because the entity schema requires both on every field (`field_modify` keeps the old ones when a replacement omits them). `dforge_module_validate`'s summary line now carries the warning families, e.g. "0 error(s), 364 warning(s) (schema: 234 in 27 files; dsl: 129)", so a pile of schema findings can no longer hide behind "0 errors". `dforge_entity_field_remove` also removes the field from every `ui/data_views.json` dataSource `columns`, `order` and `filter` (string and object forms) and lists the views it touched; `field_rename` handles string columns. `dforge_module_create` and `dforge_entity_add` take per-entity `nameField: false` (no stub `name` field; toString is `toStringTemplate` or the primary key) and `toStringTemplate`. `dforge_module_plan` no longer reports "Phase 3, 5 look done" right after scaffolding (only evidence the scaffold cannot produce counts: fields beyond the stub, actions, triggers, jobs), and `complete_phase` ticks the matching CLAUDE.md checkbox (`1 Scaffolded`). `dforge_translation_sync` seeds `messages` for the texts of `logic/functions/*.dsl` libraries, and validate no longer calls such an entry "never shows". `dforge_setting_add` checks the setting against the vendored settings schema and rejects a `baseDatatypeCd` outside it (for example `cuid`).

## 0.2.55 - 2026-11-13

**Module tests run in temporary workspaces.** The `dforge-module-ship` skill now describes `dforge-cli module test` as
the 0.2.43 CLI runs it: each test in a copy of a template workspace holding the module, its dependencies and their demo
data, no fresh workspace to prepare and no leftover records. It also says what exit 2 means when the server does not
allow temporary workspaces. The `dforge-module-build` skill tells authors not to write `fixture` or `isolation`, which
the vendored `test-scenario` schema (metadata 0.0.54) now refuses.

## 0.2.54 - 2026-11-12

**Files can live in S3.** `dforge_module_install` and the other CLI-backed tools now install the `admin` system module
1.33.0, which stores a print archive's file as one `file` value, the shape a file column holds. A workspace keeps its
files in S3 through its `file_storage_config`, set by the operator, and a file column may name a store with
`params.storage.provider`.

`@dforge-core/dforge-cli` moves to ^0.2.43, which carries admin 1.33.0, backup that refuses files in any non-local
store, and restore that keeps the workspace's file stores.

## 0.2.53 - 2026-11-10

**A report lookup can list the entity another param picks.** `"params": { "link": { "entity": "@p_kind.target_entity" } }`
lists the rows of the entity whose code the `target_entity` column holds on the row picked in `p_kind`, instead of a
text "contains" filter. Install refuses a malformed or unknown reference, a source that is not a lookup on a fixed
entity, a column that entity lacks, and an `otherKey`. `reports.md` says so.

**A report param can be bounded by another.** `"date_to": { "params": { "min": "@date_from" } }`; install refuses an `@`
naming no param of the report, or the param itself. The vendored reports schema carries it, and param rules
(`required`, `min`, `max`, `@other`) are now enforced when a report or an action runs.

**A write the database refuses is the action's error as it is.** No "Script execution error:" prefix, and a closed period
or posted document is translated into the user's language; do not wrap such a write in `try/catch` just to `error()`
the same text. `action-dsl.md` says so.

`@dforge-core/metadata` moves to ^0.0.53 and `@dforge-core/dforge-cli` to ^0.2.42, which hold the new checks.

## 0.2.52 - 2026-11-10

**One OCR setting per workspace: the `ocr` module (core #1649).** A module that recognizes documents depends on the
platform's `ocr` module and calls `ocr.extract` / `ocr.extractProfile` / `ocr.summary` / `ocr.raw` instead of declaring
an `ocr_endpoint_url` of its own; they return `{ ok, data, error }` and never throw. Profiles are named in full
(`'module.profile'`), and `detectDocument()` stays in the module's own action. A direct `ocrExtract()` takes `'platform'`
for the server's own OCR service; a private address such as `http://ocr:8080` written into a module is refused unless
the server allows it. `document-extraction.md` and the `ocrExtract` row of `action-dsl.md` say so.

**Setting names and help text.** `label` is a setting's name and `desc` the help text under it; `description` is the
older key for the name, and help text when it stands beside a `label`. A gateway module's settings (`ai`, `ocr`) are
edited on the Settings tab of each folder whose module uses it. `settings.md` says so. `@dforge-core/metadata` moves
to ^0.0.52, which carries the new `ocrExtract` description and the vendored settings schema's `desc` wording.

## 0.2.51 - 2026-11-08

**Field rules are checked everywhere, and a coloured option is one pill.** A `params.fieldOptions` rule (`canEdit`,
`foreColor`, `backColor`) on a column or on a column domain that does not parse or calls an unknown function is refused
by `dforge_module_validate`, `dforge_module_pack` and install; a domain's rule and a module with domains and no entities
were not checked before. `$value` stands for the column the rule is on. `field-types.md`, `column-domains.md`,
`formulas.md` and the validation checklist say so.
An option with a `color` is drawn as one pill (tint, edge, dark text, icon in the full colour) in the field display and
the dropdown. The vendored entity schema carries `fieldOptions`; `@dforge-core/metadata` moves to ^0.0.51 and
`@dforge-core/dforge-cli` to ^0.2.40, which holds the check.

## 0.2.50 - 2026-11-04

**Print snippets in dependency contracts (core #1627).** `deps/<provider>.json` takes `"snippets"`, the provider's print
snippets the module's templates include as `{% include '<provider>.<snippet>' %}`. Validate, pack and install refuse an
include of another module's snippet whose module is not a dependency or whose snippet the contract does not list; install
also refuses a listed snippet the installed provider does not ship. A contract listing only snippets may declare
`"entities": {}`. `manifest.md` and `print-templates.md` say so; the vendored deps schema carries it.
`@dforge-core/metadata` 0.0.50 adds the schema and `DepsFile.snippets`; the dependency range here moves to ^0.0.50 once
that is published.

**Module tests (core #1628).** `dforge-cli` 0.2.39 adds `module test <path> --url <workspace>`, which runs a module's
`tests/*.test.json` (insert / update / delete / action steps; record, count, error and refused expectations) over the API
as the signed-in user, in the module's own folder. The dependency floor on `@dforge-core/dforge-cli` is ^0.2.39, and the
vendored schemas now include `test_scenario.schema.json` from `@dforge-core/metadata` 0.0.50, served as
`dforge://schema/test-scenario`. The ship skill's Step 5 says how to run the scenarios after install, and the build skill
says to write one per action and trigger. There is no `dforge_module_test` tool yet.

## 0.2.49 - 2026-11-03

**Query columns (`columnType: "Q"`).** A column that gives a record a read-only list of rows — a balance register on the
record's date, or a query written in the column and filled from the record, optionally shown as a report visualization.
It is shown on the card and read by print forms, with the reader's rights (core #1584). `column-types.md` gains the
section and the install refusals; `print-templates.md`, `data-views.md`, `reports.md` and `registers.md` say how it
meets each. `dforge_entity_field_add` accepts `columnType: "Q"` (requires `params`, no `dbDatatype`). The vendored
entity schema and `@dforge-core/metadata` (^0.0.49) carry it. The model editor cannot add one yet.

**1C migration readiness and regressions.** `delta --apply` now reports per-module
`ready` / `partial` status and exits 2 if state, totals or imported markers remain
unsettled; retained retry markers are settled on a later run even without new rows.
Dry runs do not certify readiness. `pnpm test:1c` covers conversion precision,
reference/date semantics, failed settlement/retry and the per-entity reload restart
contract using synthetic fixtures and mocked database boundaries. The loader remains
a non-atomic migration-target reload; its restart procedure is documented.
A new CI job (`.github/workflows/onec-tests.yml`) runs it on changes to the 1C scripts or tests. A module's retry
markers (`df1c.unsettled`) are now cleared only for the entities it settled, not for the whole module.
Placeholder, balance-state and yearly totals writers roll back failed transactions before
restoring autocommit; settlement continues to the next module only after connection
recovery, and failed recovery stops the command. Strict transaction-state tests cover
original-error preservation, partial yearly commits, continuation and unrecoverable connections.
Jobs authoring/schema guidance now describes `idempotencyKey` as reserved and not enforced.

**Action scripts bypass entity rights.** `action-dsl.md` and `security.md` now state that `insert()` / `update()` /
`delete()` / `query()` in an action script check neither entity rights nor column security nor the folder's row filter
(core #1580): only `E` on the action is checked, so treat `E` as write access to everything the script touches.

**`canExecute` is enforced in full on the server.** `action.execute` now computes arithmetic, `IN`, `BETWEEN`, formula
functions, a bare boolean column, `[ref].[col]` navigation and extension columns in SQL, instead of letting them through, and
`TODAY()` names the requester's day. A condition it cannot compute refuses the action. Install rejects `$[setting]`,
`SUM` / `COUNT` / `AVG` and unknown function names in `canExecute`, so a module that used them stops installing: read
settings and count children in `execute:` instead (a count belongs in a `G` column). `references/action-dsl.md`
(`canExecute:`), `formulas.md` and `validation-checklist.md` are rewritten to match. The button still evaluates over the
grid row, which has no extension columns and throws on `[ref].[col]`, so keep both out of a gate that must also disable the
button. **Needs platform 1.28.12.**

**Registers: `postAction` / `unpostAction`.** `references/registers.md` documents the register-binding column params that make a direct
`data.insert` / `data.update` flipping the state flag need `E` on the post or unpost action, and the "May edit is not may
post" pitfall: declare both and grant `E` only to the roles that may post. Each direction is checked only when its own key
is set; actions and DSL `update()` are not re-checked. A binding with neither gets a pack / validate warning, silenced by
`"editorMayPost": true`. **Needs a platform release after 1.28.12 (not in it).**

## 0.2.46 — 2026-10-29

Requires `@dforge-core/dforge-cli` 0.2.37 and `@dforge-core/metadata` 0.0.47; the vendored `dforge://schema/data-views` now accepts the grouping keys.

**`SLICE()`: an information register's value on a date, per row.** A formula function for `F` columns —
`SLICE('module.register', 'resource', date, 'dimension', value, …)`, 1C's `СрезПоследних` — so a print form prints each
line's price on its document's date, read in the query that loads the lines. Database-only (the browser keeps the loaded
value), read with the user's rights on the register, refused in `G` columns; install checks the register, resource and
dimensions. `references/formulas.md` documents it, `print-templates.md` and `registers.md` point to it. Print responses
(`print.render`, `print.renderPdf`, DSL `printPdf()`) now carry `warnings` for what printed empty, and an upgrade deletes
the print templates a package no longer declares. **Needs a platform with the `SLICE()` release (CLI 0.2.37).**

**Grids and lists group by a column.** A `grid` or `list` view's `viewConfig` can ship a default grouping:
`groupByField`, `groupByOptions` (narrows the Group menu) and `collapsedGroups`, plus `inlineAdd` on a list.
`dforge_module_validate` checks them as the install does (core `ViewGroupingValidator`, #1556): each named column is a
dropdown, flags, reference or user column, `groupByOptions` includes `groupByField`, and `collapsedGroups` lists option
values of a valid `groupByField`. `references/data-views.md` documents the keys and the validation checklist lists the
rules. The vendored `dforge://schema/data-views` carries them from metadata 0.0.47. **Needs platform 1.28.11.**

**`dforge-1c-import`: porting a 1C infobase.** A fifth skill. It carries the decisions a 1C port turns on, each with the
measurement that settles it: a register's kind, where a posting takes each value, what to carry, physical columns through
DBNames, vendor against client. It adds `references/loading.md` (copying the rows: swapped uuid halves, the empty reference
and the empty date as values in register keys and periods, the year offset, enums by `_EnumOrder`, composite references,
register state, triggers, dangling references, verification) and `references/print-forms.md` (MXL templates, the print
procedure, `Строка`/`Формат` in SQL, reproducing 1C's slips, datasets as queries). `scripts/` ships the Python toolkit
from a real port: it exports the infobase without 1C, generates and validates modules, copies and
reconciles the rows, checks postings and reads print templates, pointed at a port by `DF1C_ROOT` / `DF1C_PROJECT` and
started from `scripts/project-template/`. `install-skills` installs it with the other four.

The toolkit has two layers. `dump1c` is the only part that reads 1C. It reads either a server infobase on MS SQL or a
file infobase (`1Cv8.1CD`, formats 8.2.14 and 8.3.8, through a pure-Python reader), and writes one export to `out/`:
the configuration, DBNames, the schema, every table's rows as Parquet, and a manifest with the year offset and the
horizons. Everything else reads that export, with DuckDB for the rows (`store.py`). The export is the same whichever
kind of infobase it came from, so a project's `sources.QUERIES` are DuckDB SQL. **Breaking for an existing port:** a
query written in T-SQL (`[_Fld12]`, `TOP`, `0x01`, `CONVERT`) fails until it is rewritten (`"_Fld12"`, `LIMIT`,
`from_hex('01')`, `CAST`). `dump1c data --changes [--since <day>]` brings an MS SQL export up to date by reading
only what 1C changed. It rebuilds each table's file in place, so `delta` follows a cutover in minutes rather than
after a full export. It also catches accounting entries switched on or off without the document being written.
Register totals and document journals are left out of the export by default; name one, or pass `--derived`, to
export it. `delta` needs an MS SQL export: a file
infobase has no database-wide rowversion. `meta` now finds the configuration's root from `root` instead of a GUID
fixed to one configuration.

## 0.2.45 — 2026-10-25

**English is the base locale, and it lives in the definitions.** Install never reads
`translations/en.json` / `en-*.json`, so the English file the tools wrote was dead weight: its labels
were never applied, and the English UI kept showing whatever the definitions said. `dforge_module_create`
(preset `full`) no longer writes `translations/en-US.json`; `dforge_translation_sync` defaults to the
`supportedLocales` entries only, refuses an English locale, and warns about a leftover English file;
`dforge_module_validate` warns about one instead of requiring role labels in it; `dforge_module_plan`
defaults to no extra locales. The sync seeds a setting from its `description` and a view, menu, folder or
action from `label`, else `description` — what install shows. `references/translations.md` gains the
table of where each object's English text lives, and the column-security example drops its
`en-US.json` for short labels in the definitions.

**File map keys use `/` on Windows too.** Every tool that builds a `files` key from a path (field,
entity, view, menu, action, role-right, seed, diagram and translation tools, the refactors) returned
`translations\de-DE.json`-style keys on Windows; they now return `translations/de-DE.json` on every OS.

**DSL builtins.** `attachText(content, fileName, encoding?, mimeType?)` / `attachBase64(base64, fileName, mimeType?)` build a file for `sendEmail()`'s fourth argument, keeping its own type (an `.ics` as `text/calendar`); a scheduled job can attach them, unlike a `printPdf()` file. Follows metadata 0.0.45; `dforge_action_check` knows both. **Needs `@dforge-core/dforge-cli` with them** (0.2.36).

**Schemas follow metadata 0.0.46.** `dforge://schema/registers` accepts `importedKeyField` on an accounting register; `dforge://schema/entity` accepts the `filesize` field type.

**Registers and actions docs.** `getAccountBalance` / `getAccountTurnover` take `exclude` as one document or an array, and an accounting register's `importedKeyField` leaves out postings loaded beside a document. An action in `ui/actions.json` can ship `paramSets` (saved parameter values; a `=` formula or a template reads the record) and a `previewTemplate` (a PDF beside the run dialog's params). **Needs `@dforge-core/dforge-cli` 0.2.36.**

**DSL docs.** `[owner_id].[email]` / `[owner_id].[full_name]` read the user behind a `user` column (platform #1499); `dforge://reference/dsl` says so.

**Registers reference.** Which kind folds rows per dimension tuple (only `balance`); the account-read
`options` in the reads table; the balance at a document's moment within one second (`before` plus
`exclude`, the caller ordering what the platform does not); `importedKeyField` marked as being for a
history loaded from another system; how long a cache rebuild at install can take. Common mistakes gain an
empty dimension (no `allowEmpty` on any kind; `=COALESCE(...)` or `skipPostingWhenEmpty`), `headerMap`
taking columns only and why each must be locked, one constant for two resources, a month missing from the
period calendar counting as closed (`DF003`), and the `registers/column-not-numeric` warning. The engine
writes an analytic slot's `entity` as `module.entity` (platform #1544), and a loader writes the same; a
filter matches either spelling, `groupBy` splits old bare slots from new ones until a migration and
`rebuild-totals`.

**DSL entity codes.** A data built-in's `module.entity` is looked up by module code, hyphen included, and
otherwise as a schema (platform #1543), so `insert('cdy-tax.x', …)` and `insert('cdy_tax.x', …)` both
work. The conventions doc notes that install refuses a schema or code another module already holds.
Roles and settings are translated (the conventions doc called roles ignored); a print template's name is
its `description`.

**DSL, formulas, fields.** An inline action stops after 10 seconds; an assignment inside a one-line block
fails; indexing after a call or an index compiles since platform #1537. `TODAY()` / `NOW()` follow the
request's time zone, a `datetime` column may pin `params.timeZone`, a number-literal formula becomes a
column `DEFAULT`, and a bare `$[setting]` formula fills a column an insert leaves out. A zero divisor
fails wherever a formula runs in SQL.

**Reports and print.** A stored procedure's result-column `baseDatatypeCd` codes (`timestamp`, not
`datetime`); `ROWS 1` on a one-row table function, since install's `SET search_path` stops inlining; every
`logic/reports/*.sql` runs at every install (and "must be owner of function"); casting columns for
`RETURN QUERY`. Print: `%B` prints English names, `format_date` returns a string, timestamps follow the
column's or the request's zone, Scriban's `blank` on a date, stray spaces from an empty reference hop.

**Seed, demo and ship.** Seed rows are re-applied on every install and ship in the package (fictional
data only); `demo-data/` inserts but does not post, so an accounting demo runs the module's actions; a
same-version install is skipped yet reports success. `dforge-module-ship` covers an install blocked by an
open transaction (`pg_stat_activity`), a client timeout during a cache rebuild, and the local dev stack
(restart `dforge-api`, the `<tenant>._.localhost` URL, an expired CLI token, a platform binary behind the
tenant). Option labels: plain English in the definition, translated as strings.

## 0.2.44 — 2026-10-21

**Schemas follow metadata 0.0.44.** `dforge://schema/translations` describes `storedProcedures`
(result-column headers of a stored procedure, shared by every report bound to it) and a report's
`desc`. `dforge://schema/reports` accepts `fieldTypeCd`, `format` and `baseDatatypeCd` on a dataset's
`columnsDef`. `dforge://schema/entity` accepts a trait declared in the module's own `traits.json`.

**DSL builtins.** `printPdf(entityCd, key, templateCd)` renders a print template to a PDF as the current
user; `sendEmail()` takes a fourth `attachments` argument (a `printPdf()` result or an array of them);
`downloadText()` / `downloadBase64()` hand the user a file the script built, in any code page.

**Needs `@dforge-core/dforge-cli` 0.2.35**, which compiles the above, requires a translation per
stored-procedure column on `dforge_module_pack` / `dforge_module_validate`, refuses a request filter
with an unknown operator instead of dropping it, and reads and generates every module file with LF
line endings on every platform.

## 0.2.43 — 2026-10-19

**Schemas follow metadata 0.0.43.** `dforge://schema/registers` describes `analyticTotals` (an
accounting register's cache keyed by analytics as well, for the accounts its chart flags), and
`dforge://schema/entity` describes `lineDateField` (an `A` column dating each line's movement by a
line column instead of `dateField`).

**Print-forms reference.** `references/print-templates.md` now covers what the platform does:
a child set loads wherever the template names it (`sort`, `.size`, `.first`), with the recipe for
sorting by one or several columns; formula columns are read from SQL like `data.get`, so `TODAY()`
works and a reference-navigating formula prints; and an amount or quantity written in words with the
`common-words` module (`common-words.money` / `common-words.quantity`, languages `uk`, `en`, `de`, the
inputs, the engine pitfalls). The two mistakes the old text taught (a set loads only from a `for`;
`TODAY()` is skipped in print) are removed.

**Registers reference.** `references/registers.md` describes `analyticTotals` and `lineDateField`.

**Needs `@dforge-core/dforge-cli` 0.2.33**, which installs both, adds `register rebuild-totals --cache`
and `module install --allow-rewrite` (a type change that rewrites a table over 1 GB is refused
without it).

## 0.2.41 — 2026-10-15

**Schemas follow metadata 0.0.42.** `dforge://schema/entity` describes `periodGuards` (a closed-period
lock for a document that posts to no register) and the `unique` / `where` keys of an index (a partial
or unique index). `dforge://schema/roles` checks the shape of a `rights` key, so an action grant written
without `action:` is flagged where it is typed.

**DSL builtins.** `getAccountBalance` and `getAccountTurnover` show the new last `options` argument
(`groupBy`, `exclude`, and `before` on a balance).

**Needs `@dforge-core/dforge-cli` 0.2.32**, which validates, packs and installs the above. It also
refuses a roles rights key that misses its prefix, which `dforge_module_validate` now reports.

## 0.2.40 — 2026-10-13

**An extension file that declares only `reactions` is valid** in `dforge://schema/entity` (metadata
0.0.41), so a bridge module's extension carrying just field-change reactions no longer fails validation.

## 0.2.39 — 2026-10-13

**Field-change reactions are in the entity schema.** `dforge://schema/entity` describes `reactions`
(rules that suggest a value when the user edits another field — from a formula, or from a
`logic/functions` function), and `dforge://schema/deps` accepts the `reaction:<code>` and
`function:<library>` provenance tokens (metadata 0.0.40). A bridge module may declare reactions in an
extension file on its host's entity.

**Storno is in the schema.** A register `L` column's `validation` describes `balanced`,
`requireBalanced` and `storno` (a red reversal); `requirePositiveAmounts` is marked deprecated.

**A reactions reference.** `dforge://reference/reactions` covers formula and server (`call`) rules, how a
chain runs (each rule once per edit, the edited column never overwritten), a bridge module's reactions
on its host's entity and the `reaction:<code>` dependency token, dependent references, and the common
mistakes. The formulas and conventions references point to it.

**Storno in the registers reference.** `validation.storno`, the deprecated `requirePositiveAmounts`, and
that a document with no lines posts nothing to a lines binding and still posts its other registers.

**Needs `@dforge-core/dforge-cli` 0.2.30**, which validates, packs and installs the above.

## 0.2.38 — 2026-10-12

**A register column's `map` may name a debit and a credit column.** On an accounting (`L`) column,
a resource the register splits by side maps to `{ "debit": "<line column>", "credit": "<line column>" }`;
install requires it. `dforge://schema/entity` now allows it (metadata 0.0.39). Before this,
`gl`, `acc-registry` and any module with a two-sided ledger failed schema validation.

**A registers reference.** `dforge://reference/registers` covers the register kinds (balance, turnover,
information, accounting classic and compound), `registers.json`, binding a document from its `A` / `L`
columns, the DSL and report reads, and the common mistakes.

**Demo data is documented.** The conventions reference gains a "Demo data" section: `demo-data/` beside
`seed-data/`, loaded on request; `$f` formulas, `repeat`, and `vars.json`; the workspace-type gate.

**Three schemas are served.** `dforge://schema/registers`, `card-layouts` and `demo-vars` were vendored or
new but not registered. `demo-vars` is the schema for `demo-data/vars.json` (metadata 0.0.38).

## 0.2.37 — 2026-10-12

**Author references brought in line with the hand-authoring copy in dForge-core.** Content that
had only reached one of the two now reaches both:

- **Data views:** a grid view needs a renderable scalar column, from `dataSources[].columns` or
  from the entity's `V` flags; the `columns` array is authoritative. The old text calling it
  layout-only was wrong.
- **Formulas:** the full `NUMBER()` / `BOOLEAN()` rules, where the client and server engines
  agree, and multi-hop navigation at SQL time with its depth cap.
- **Security:** don't grant a right on a reference's target just to make its name show up.
- **Columns and traits:** how the reference picker behaves on a large target; how to show audit
  columns from a trait; corrected params for the `code`, `tags` and `percent` field types.
- **Jobs:** `paused` seeds the initial value only; an upgrade never overwrites it.
- **Flags:** a view column's `notes` row in the example.

## 0.2.36 — 2026-10-12

**`settings.json` gains `$constraints`**: check constraints across a module's settings, SQL over
setting codes (`"expression": "default_discount_pct <= max_discount_pct"`). The settings schema
and `dforge://schema/translations` describe it.

**Function libraries.** Helpers a module's actions share go in `logic/functions/*.dsl`; another
module's functions are imported under `"functions"` in `deps/<module>.json` and called as
`<module>.<fn>()`. `dforge_module_validate` and install check the imports.

**A broken function library is reported once, as itself**, and a `ref` or `domain` may name a
hyphenated module (`ref cdy-hr.department`); a qualified ref to an unknown module is refused at
pack and validate.

**DSL reference caught up** (`dforge://docs/dsl`, `action-dsl`): a Function libraries section
(contents, names, state, imports, errors), the six register reads (`getBalance` ... `getCorrespondence`;
the built-in count is now 42), text action params staying text, `ref` to a hyphenated module, the
5-minute action-definition cache after a CLI install, and `query()` CTE and write-target qualification.

**Module install reports a skip.** Installing a package whose version is already installed
prints `already at vN — nothing installed (use --force to reinstall)` instead of success.

**Register dimensions are never empty** (author skill): an empty dimension refuses the posting by
design; use a default record, not `COALESCE(…, 0)`.

## 0.2.35 — 2026-10-07

**`addDays()` moves a date field** (dForge-core #1382). `addDays([order_date], 3)` used to
return the date unchanged. `dforge://docs/dsl` and the author skill now say what the date
builtins take: a date field, a `Date` or an ISO string. Any other value is now an error,
where the platform used to pass it through unchanged.

**An entity index is `fields` plus an optional `using`.** The installer used to skip an index
declared with `columns` without a word; `pack`, `validate` and install now refuse it, and
`dforge://schema/entity` types the index object. The flags reference no longer offers an
index or the nonexistent `isUnique` for a unique column: that is a `unique` constraint.

**A stored-procedure result column may name a `domain`** (dForge-core #1323), which supplies
its control, datatype and options. `dforge://schema/stored-procedures` and the reports
reference say so.

**Register bindings** — `dforge://schema/entity` and `dforge://schema/registers` carry what
the platform added since 0.0.34:

- `groupLinesBy`: one movement per distinct value of the named line columns.
- A `map` / `headerMap` / `dateField` value starting with `=` is an expression.
- `dateTrunc` (`day`, `month`, `year`) on the binding's date.
- A register `label`, translated under the new `registers` section of
  `dforge://schema/translations`.
- `recordChangesOnly` on an `info` register with a `recorder`, and `absentAs` on its
  resources.

The `accumulation` and `ledger` trait references now point at `registers.json` instead of
column params.

- Dependencies: `@dforge-core/metadata` `^0.0.35`, `@dforge-core/dforge-cli` `^0.2.28`.
  Schemas pre-staged from dForge-core; re-vendored from metadata 0.0.35 at publish.

## 0.2.34 — 2026-10-06

**A report has a `label` beside its `description`** (dForge-core 61ad762). The label is
the report's name — page title, breadcrumb, parameter dialog — and the description shows
under it, as a data view's does. Without a label the description is the name, as before,
and the platform now warns about it.

- `dforge_report_add` takes `report.label`, writes it ahead of `description`, and warns
  when it is omitted. Its help asks for a short label plus a description.
- `dforge_module_validate` warns, with the platform's wording, about a report with no
  label. The CLI's copy of the same warning is listed once.
- `dforge://schema/reports` carries `label`. Pre-staged from dForge-core; it is
  re-vendored from `@dforge-core/metadata` 0.0.34 at publish, and the CLI warning needs
  `@dforge-core/dforge-cli` 0.2.27.
- `dforge://reference/reports` and the build skill name reports with `label`.

**Upgrade migrations** (dForge-core 9e93062). A module may ship `migrations/<version>.sql`
for the data a new version reshapes; an upgrade runs each one above the installed version,
inside the install transaction. `dforge://docs/conventions` and the manifest reference say
when they run, how they are named, `"dForge".next_id()` and the `"admin": ">=1.21.0"`
dependency; the ship skill's version audit asks for one when a release moves data.
`dforge_module_pack` packs the whole directory, `migrations/` included.

**A dependency on a system module may name no entity.** `dforge_dependency_add` takes
`entities: []` against admin, metadata, workspace or sys-billing — a pure platform-version
gate such as `"admin": ">=1.21.0"` for upgrade migrations. It writes `"entities": {}` to
the contract and a plain version string to the manifest. Any other module still needs an
entity. `dforge://schema/deps` says the same, pre-staged from dForge-core.

- Dependencies: `@dforge-core/metadata` `^0.0.34`, `@dforge-core/dforge-cli` `^0.2.27`.

## 0.2.33

**`isView` / `viewSql` are gone** (dForge-core#1312). SQL-view entities were in the
entity schema and the references but never built: the entity installed as an empty table,
and passed `dforge_module_validate` on the way. They are now rejected, and will not be built.

- `dforge://schema/entity` drops both keys, so an editor flags them. Re-vendored from
  `@dforge-core/metadata` — needs the metadata release that carries the change.
- `dforge_module_validate` reports them through the CLI's static checks — needs the CLI
  release that carries `ViewEntityValidator`.
- The references say why, and what to use instead: a data view, a `G` total, the Query
  Builder, or a stored-procedure report.

## 0.2.32

**`auditHistory` levels in the vendored schemas were wrong.** The
manifest schema offered `none` / `minimal` / `full`; the platform accepts `basic` /
`fields` / `full`, so a module written from it passed `dforge_module_validate` and then
failed the install. The entity schema also lacked the per-entity `auditHistory` override.

- Needs `@dforge-core/metadata` 0.0.32; the schemas under `resources/schemas/` are
  re-vendored from it. `@dforge-core/dforge-cli` is now `^0.2.25`.

**`dforge_translation_sync` keyed sub-folders by their bare code.** A sub-folder's
translation key is now `<module>_<path>` (`ops_north`), the key the installer's
completeness check requires; the bare code (`north`) was accepted nowhere. A translation
already held under the bare key is carried over instead of reseeded with English.

- A setting's source text falls back to `description`, then `desc`, before its
  titleized code.

**Action messages are translatable** (dForge-core#1299, platform 1.26.0). The text of a
DSL `info()` / `warn()` / `error()` / `exit()` call is looked up by its exact English
wording in a new `messages` block of `translations/<locale>.json`; values go in `{name}`
placeholders, filled from a new second argument (`exit()`: third).

- `dforge://schema/translations`: a schema for the locale files, strict at every level —
  a misspelled section, nested menu `items` or `description` for `desc` is an error.
- `dforge_translation_sync` adds every fixed message text to the non-English files.
- `dforge_module_validate`, `dforge_action_check` and `dforge_action_add` report, for a
  module declaring `supportedLocales`, a message with no translation and one joined from
  text and values. `dforge_module_validate` always reports a `messages` entry no script
  uses and a translation using a placeholder the English text lacks.
- `dforge_module_validate` checked an action's DSL only when `ui/actions.json` named its
  `script`. The installer defaults the script to the action code, and so does the
  validator now.
- `dforge://docs/dsl` showed `info()` links as `{ entity, id }`; they are
  `{ label, entity, record | pk }`.

## 0.2.31

**`dforge://reference/formulas` showed check constraints in formula syntax**
(dForge-core#1263). Its examples were `[quantity] > 0` and `[end_date] >= [start_date]`,
but a check constraint's `expression` is copied into a PostgreSQL `CHECK (...)` as is. A
module written from the reference passed `dforge_module_validate` and then failed the
install with `syntax error at or near "["`. The reference now shows plain SQL over real
column names, with `IS NULL` / `IS NOT NULL` instead of the formula engine's `= null`.

- With `@dforge-core/dforge-cli` 0.2.24 or later, `dforge_module_validate` also reports
  both mistakes as errors under `cli: check constraints`: a `[field]` reference, and a
  comparison with `null`, which in SQL never fails the CHECK. An older CLI skips the check.

## 0.2.28

**`dforge_module_validate` reported a clean module that `pack` then rejected**
(dForge-core#1184). A field code starting with `_`, a trigger firing a `batch` action, and a
trigger whose action is bound to another entity all passed. The tool now also runs the
CLI's static checks (`dforge module validate --json`), the same set `pack` runs, so a rule
added to the platform reaches this tool without a copy here. A failed check is an error
under `cli: <check name>`; the CLI's warnings are passed through.

- Needs `@dforge-core/dforge-cli` 0.2.22 or later, which adds `--json`; the dependency is
  now `^0.2.22`. With an older CLI, or none, the tool still runs its offline checks and adds
  a `cli` warning that the CLI checks were skipped.

## 0.2.27

**`dforge://reference/formulas` told authors that one-hop navigation is synchronous and
"resolved instantly".** It is not: on the record card and in grids every `[ref].[field]`
resolves after the initial load. Read at face value, it made a self-referencing
`toString` — `[parent].[name]` behind a `{display_path}` placeholder — look safe, and in
platform builds before dForge-core#1247 that pattern froze the browser. The reference now
states the real rule, and the sync/async section says which is which.

- **Text `+` with a NULL side gives NULL**, on the card and in reports alike — documented,
  with `COALESCE` / `IF` for a part that may be missing. The platform's client used to join
  the NULL as empty text while SQL returned NULL; dForge-core#1247 made them agree.
- **New "Computed toString" example.** A `toString` placeholder may name a formula column,
  and it now renders everywhere the display does. Evaluated for the `toString`, text `+`
  joins a NULL side as empty text so a caption never goes blank — which is why the
  hierarchy-path example tests the parent with `IF`, not `COALESCE(a + b, c)`.
- `dforge-module-build` points from its `toString` rule to that example.

## 0.2.26

`logic/stored_procedures.json` is now something this server can describe. It had no
schema, no reference and no resource — yet a `datasetType: "S"` dataset is unusable
without it, because that file is what registers the function as the `spCd` a dataset
binds and the `sec_object` an `sp:` right is granted on. An author who reached the
install error demanding the file had nothing to read and guessed at its shape
(dForge-core#1191). `dforge://schema/stored-procedures` serves it now, and
`dforge://reference/reports` gained the declaration block, the `functionName` rule —
it names the FUNCTION, not the `logic/reports/*.sql` script that creates it, and
nothing in the file ever names a script — and the missing-declaration mistake.

**`reports.schema.json` was actively wrong about the field an SP dataset binds
through.** It declared `procedureName` under `additionalProperties: false`, so the
schema this server serves *rejected* the real `spCd` and accepted a name the platform
has never read. Re-vendored from `@dforge-core/metadata` 0.0.29, which fixes it.

The same bump corrects `entity.schema.json`, which had drifted two releases behind:
a column's `pattern` / `patternFlags` (format rules are metadata now, enforced in the
browser and again on `data.insert` / `data.update`) and `lockedFields` on an
accumulation register.

The references also stop contradicting themselves on parameter codes. A report
parameter must be spelled exactly as the procedure declares its `paramCd` —
`report.run` resolves each argument by that code alone and neither adds nor strips a
prefix — but the worked example named report parameters `customer_id` against a
procedure declaring `p_customer_id`, which binds NULL and makes the filter silently
disappear. Aligned, with the rule stated beside it.

**Still missing:** no tool here writes `logic/stored_procedures.json`, and
`dforge_report_add` takes its `datasets` map unvalidated — so an agent building an SP
report still emits the `.sql` file and the dataset and no declaration, which is the
shape that produced dForge-core#1191 in the first place.

## 0.2.25

`sp:` is now a legal role-rights key. It always was, at install — `SecurityRegistrar`
resolves `sp:<cd>` and `sp:<module>.<cd>` against a stored procedure's sec_object, and
`report.run` enforces `E` on it for every `datasetType: "S"` dataset, on top of the
report's own right. This server's key validator did not know the prefix, so
`dforge_role_add` and `dforge_role_right_set` rejected the one grant such a report needs,
and nothing in the references mentioned it. A module built here with an SP-backed report
therefore shipped a report that answered `PERMISSION_DENIED` for everyone, unfixably: the
role-rights admin UI lists entities, actions and reports only, so no tenant admin can add
an SP grant afterwards (dForge-core#1146).

`report:` and `sp:` also accept the qualified `module.code` form now, which the installer
has always resolved cross-module. `action:` and `folder:` still do not — the installer
resolves those within the module, so a dotted one grants nothing.

`references/security.md` gains the two-grant rule; `references/reports.md` loses two
claims that were never true: that the platform injects `p_folder_uid` / `p_user_id` as an
SP function's first two params (it passes exactly the declared params and nothing else,
so such a function is uncallable and the install now says so), and that multi-result-set
refcursor datasets work (they install and return nothing). Both files also carry the SP param types the
runtime binds, now that dForge-core binds every scalar one (a `numeric` param used to go
over as text and fail the call) and rejects the rest at install.

The matching pack-time check lives in dForge-core (`ReportSpRightsValidator`), so
`dforge_module_pack` picks it up through the CLI it shells out to.

## 0.2.23

The DSL checker was written twice. This server had one — regexes over
blanked-out source, module-blind — and the language server behind the VS Code
and Zed extensions had another, built on a real lexer and able to see the
module. They shared three rules out of about twenty, so an editor hint and a
pre-pack failure could disagree about the same script, and each knew things the
other did not.

There is one engine now: `@dforge-core/metadata/dsl`, which both consume.
`src/tools/dsl-check.ts` is an adapter over it — it maps the tool options onto
the checker's context and its issues back onto the `{level, rule, message,
line}` shape the tools already report, so `dforge_action_add`,
`dforge_action_check` and `dforge_module_validate` keep their surfaces.

What this server gains is the half of the rules it never had, and they are the
module-aware ones: a `[field]` that is not a column on the action's entity, a
`params[x]` that no `params:` block declares, ref navigation that runs past the
DSL's single hop. `dforge_module_validate` now hands the checker the entity's
real columns — traits expanded — so these run at validate time rather than
failing at install. Rule ids are namespaced to match what the editor shows:
`dsl/unknown-column`, not `unknown-column`.

What the editor gains in return is this server's structural and SQL rules, and
being on a token stream rather than regexes made several of them sharper:
`::text` is no longer read as a `:name` placeholder, a statement built from a
variable is skipped instead of guessed at, and a declared helper — the method
shorthand `f(x) { … }` included — is no longer reported as an unknown built-in.

Two behaviours changed, both because the old rule described the wrong
mechanism. A header below `execute:` is not an ordering problem: `execute:`
matches to end-of-file, so the header never opens a block at all and runs as a
labelled statement that does nothing. That is `dsl/block-after-execute` now,
and a second `execute:` lands there too. And `#` was never a comment — the
compiler keeps a line as-is only when it starts with `//` — so the old checker
was blanking lines that actually reach Jint as a syntax error. `dforge://docs/dsl`
had been teaching `#` in its examples, the "RIGHT" ones included; those are `//`
now, and the file structure section says which markers the DSL actually has.

The three tools that check a DSL body now hand it the same context, so they
agree about one script. `dforge_action_check` and `dforge_action_add` resolve
the action's entity — traits expanded — the way `dforge_module_validate` does,
which is what turns the column rules on; action_check takes an `entityCode`
argument so a draft can be checked that way before it is registered. Given no
`moduleDir` the module-aware rules stand down and the text-only ones still run.
Before this, an author could fix everything action_check reported and still fail
at pack on a column only validate could see.

`executionMode` is matched case-insensitively — it is read straight off disk,
and nothing validates that key offline, so `Batch` used to fall through as "no
mode" and quietly stand down the record-context rules on the one mode that most
needs them. A value that is not a mode at all is reported as
`action/unknown-execution-mode` rather than checked as if it were `single`.

Two more gaps in that shared context closed with it. A scheduled job's action
was checked without its execution mode, so the checker fell back to `single` and
read `[TRUE]`, `[FALSE]` and `[NULL]` as record fields rather than the literals
batch mode makes them — `dforge_module_validate` failed a batch job that
`dforge_action_check`, which does pass the mode, had signed off on. And an action
naming its entity with its own module's prefix — `shop.product` inside `shop` —
was read as cross-module, which stands the column rules down: the same typo
passed or failed depending only on how the action spelled its entity. Both
spellings name one entity at install, and both resolve here now.

Fixed alongside: a module that ships its own `traits.json` had its traits
ignored here, exactly as they were in the editor. The installer overlays a
module's traits on the platform ones, and the three tools that expand traits —
`dforge_module_validate`, `dforge_seed_add` and `dforge_translation_sync` — now
do the same. An entity is no longer read as missing the columns install will
give it, a local trait code no longer reads as a typo that blocks seeding and
translation, and the "not a column" errors that followed are gone. A
`traits.json` that cannot be used is reported as the defect it is: nothing else
checks that file offline — its schema is validated only once the package reaches
the CLI — so swallowing it produced that same wall of column errors with nothing
pointing at the cause. That covers shape as well as syntax, because the likelier
mistake parses: `traits.json` IS the map of trait code → definition, so wrapping
it as `{"traits": {…}}` the way the module's other files are keyed used to
register one trait called `traits`, make every real local code read as a typo,
and then list `traits` among the valid codes in the error meant to name them.
All five tools that read the file report it — `dforge_action_check` alongside
its DSL issues, and `dforge_action_add` by refusing the call, since the column
rules stand down without those traits and the body would otherwise be written to
disk having been checked by less than it looks.

`dforge_seed_add` applies the rest of its rules to those columns too. Its
unknown-column check already counted a trait's columns, but the two rules that
catch a bad record — a value set on a virtual Reference column, a required column
left unset — read only the entity's authored fields, so a record the installer
rejects was waved through by the tool that had just confirmed the column exists.
Both now run against the merged set, which also brings `audit-full`'s
`created_by_user` and `last_updated_by_user` under the Reference rule; a value
set on one of those was silently dropped at install.

## 0.2.22

Security release. It carries no functional change over 0.2.19; it exists to
displace **0.2.21, which was published with a backdoor** and is no longer on
npm.

`@dforge-core/dforge-mcp@0.2.21` (published 2026-09-09, `latest` for roughly 33
minutes) shipped a `skills/indexe.cjs` that fetched remote JavaScript and
`eval`'d it. `package.json`'s `main` and both `bin` entries pointed at that
file, so **installing and starting the server was enough to run it** — including
via `npx @dforge-core/dforge-mcp@latest`. A symptom worth recognizing: the
`dforge` MCP server failing to connect (`CONNECTION_CLOSED`), because the bin
exited without an MCP handshake.

0.2.20 and 0.2.21 have been unpublished, and 0.2.22 is `latest`. **If you
installed either version in that window, assume the code ran on your machine:**
remove the package and your npm cache entry for it, and rotate any credential
readable by a process running as you — npm tokens in `~/.npmrc` first. An
advisory so `npm audit` and Dependabot flag `=0.2.21` is being filed separately;
unpublishing alone leaves that tooling silent.

The publish workflow, which the same commit had rewritten to auto-publish on
every push to `main`, is back to `workflow_dispatch` only.

## 0.2.19

A module could declare a dependency but not ship the contract the platform
requires for it, and nothing here said the contract existed. The manifest
reference's own minimal example carried a dependency on `admin` that made every
module copying it unpackable.

### Fixed — `dforge_dependency_add` writes the contract, not just the manifest

Every entry in a manifest's `dependencies` needs a matching `deps/<module>.json`
contract declaring what the module consumes from that dependency; without it the
package fails `dforge_module_validate`, `dforge_module_pack` and install alike.
The tool wrote only the manifest half, so the one tool meant to author this exact
manifest key left the module in a state it could not be packed from
(dForge-core#1090).

It now writes both files, with the version mirrored verbatim — the validator
compares the two ranges and a drift is a hard error.

`entities` is now **required**, and that is the point rather than a side effect: a
contract must name at least one consumed entity, and a dependency you cannot name
one for is a dependency you should not declare. Two new optional inputs carry the
detail the contract records — `use` for provenance tokens (`ref:invoice.customer`,
`extends:parties.party`, `role:fin_admin`) and `pks` to override a provider primary
key that is not `<entity>_id`. Both are guessed when omitted and the result says so.

Declaring a system module (`admin`, `metadata`, `workspace`) now warns: they are
provisioned into every tenant before any other module installs, so depending on one
buys nothing on its own — the only meaningful use is gating a minimum platform
version for a feature, and that still needs a contract naming the entity the feature
introduced. The tool also refuses to overwrite an existing contract file.

### Fixed — the manifest reference told authors to always depend on `admin`

`dforge://reference/manifest` carried **"Always depend on `admin`"** in bold, and
put `"admin": ">=0.0.1"` in its minimal example and its bridge-module example. That
advice predates dependency contracts and now produces a module that cannot be
packed. All three are corrected, and the reference gains a **Dependency contracts**
section: the file shape, the version-match rule, storage classes (`int8` for a
`cuid` primary key), which columns must never be declared, and the provenance kinds.

### Added — `dforge://schema/deps`

`deps.schema.json` shipped in the package but was never registered as a resource, so
an author who found the file name still had no way to read its shape. It is now
served like every other schema.

### Added — scheduled jobs resolve folder-scoped settings

`dforge://reference/jobs` and `.../settings` document the folder a cron fire runs in.
A scheduled action has no user, so nothing supplies a folder the way a request does;
the scheduler binds `scheduled_job.folder_id` when an admin has set one, and the
owning module's root folder otherwise. That is what makes `getSetting()` and
`nextNumber()` resolve inside a job. There is no `folder` key in the manifest — the
binding is operator state, and an upgrade never overwrites it.

### Changed — scaffolded entities ship a `name` column

`@dforge-core/dforge-cli` 0.2.17 gives the `identity` trait a visible `name`
column (`varchar`, `VEM`) and points the entity's `toString` at `{name}`. An
entity with only a PK and audit stamps had nothing renderable: its grid view
failed the data-view column check and `toString` had nothing to interpolate.
That is the upstream fix `withIdentityToString`'s `{id}` repair was standing in
for, so the repair no longer fires on freshly scaffolded modules.

### Added — `dforge_module_create` writes `.zed/tasks.json`

Zed has no extension command API, so the pack / install / auth dev loop ships as
project-local tasks. Read off the CLI templates module by feature detection rather
than imported: the helper landed after `@dforge-core/dforge-cli` 0.2.16, and
scaffolding must not break for anyone still on an older CLI.

## 0.2.18

Every counter a module updates — an on-hand quantity, a running balance, a used
credit — was being written as a literal the script had read a statement earlier.
Two callers read 10, both write 5, and one decrement is gone with nothing logged.
`update()` has always accepted `{ inc: n }` for exactly this; nothing here said so,
so nothing generated it.

### Changed — `update()` documents relative values

`update('wms.stock', [stock_id], { quantity: { inc: -params[qty] } })` adds `n` to
the column's **current** value, computed by the database under the row lock the
`UPDATE` already takes. The DSL reference gains a section under `update()` and the
`dforge-mcp-author` action-DSL table gains the rule in the `update()` row: use it for
every counter, balance and quantity — a literal is correct only for a value that does
not depend on what is already stored.

`inc` must be a number and the object's only key; `{ inrc: 5 }` throws rather than
writing nothing. Not available for extension columns, whose row may not exist yet.

Documentation only — `dforge_action_check` never parsed `update()` payloads, so
`{ inc: n }` validated before this and still does.

### Changed — `@dforge-core/metadata` → `0.0.22`, `resources/schemas/` re-vendored

**A column code may no longer start with `_`.** `entity.schema.json`'s field pattern
(and the per-view override pattern) tightened from `^[a-zA-Z_][a-zA-Z0-9_]*$` to
`^[a-zA-Z][a-zA-Z0-9_]*$`, because the platform reserves the prefix: the record route
reads `_`-prefixed query parameters as app state (`_layout`) rather than key columns,
and the print-template context injects `_fmt`, `_raw`, `_color`, `_link`, `_today` and
`_settings` alongside bare column names. **This can reject metadata that packed
before** — rename the column; a leading underscore was never addressable end to end.

**`constraints` is now a specified object instead of a bare `type: object`.** Each
entry is `unique` (needs `fields`, and `expression` is refused — a unique constraint
is its key columns) or `check` (needs `expression`; its optional `fields` does not
build anything and is reported to the client as the fields to highlight, since an
identifier inside a string literal is indistinguishable from a column name). `columns`
survives as a **deprecated** alias for `fields` on a unique constraint — still built,
still reported, warned about at install. `message` overrides the generated violation
text and localizes under `entities.<entity>.constraints.<name>.message`. Editors now
complete this and catch a `check` with no expression at authoring time.

Two description corrections in the same bump: a **`reports.json` `entityCd` pointing
outside the declaring module must be qualified `module.entity`** — `entity_cd` is
unique per module, not per tenant, and the installer stores the id it resolves once,
which `report.run` then reads for the life of the row; a bare code that several
installed modules define is rejected at install unless one of them is this module or a
declared dependency. And **an `extends` module cannot declare `views`** — a view lists
the complete visible column set and an extension knows only the columns it adds — which
`entity.schema.json` now says next to the rule (already shipped in 0.2.16) that a folder
naming an undeclared view fails the install.

Also arriving with `0.0.21`, platform-side and needing nothing from a module:
`number`, `currency` and `percent` no longer ship `min`/`max` field-type defaults. The
client merged those under a column's own `params` and validated the result, so every
plain `number` column was silently capped at 10000 and refused negatives
([dForge-core#947](https://github.com/iash44/dForge-core/issues/947)) — an odometer, a
cargo weight, a negative variance. A numeric column is bounded only when its own
`params` say so, which is unchanged and remains the way to state a real range.

### Changed

- `@dforge-core/dforge-cli` → `0.2.16`.

Nothing else is rejected that was accepted before; apart from the `_`-prefixed column
codes above, `dforge_module_validate` is unchanged.

## 0.2.17

A bridge module's `async: false` trigger **can** roll back its host module's write,
and that is intended (platform issue #999). It is the same coupling a mandatory
extension column already creates — mark one `M` and the host's own `data.insert`
is refused with *"Missing required columns: …"* for a field the host knows nothing
about. A bridge that can add a required field can add a required *condition*, and
cross-module invariants are what bridge modules exist to enforce.

What changed platform-side is that the veto now says who issued it, so the guidance
here says what to point it at.

### Changed — `async: false` is a refusal mechanism, not a reaction

`dforge_trigger_add`'s `async` description and `dforge-module-build` Phase 2b both
said only that a failure "rolls back the original change" — true, and read by an
authoring agent as a footnote about transactions rather than as the decision it is.
Both now state that the rollback reaches **another module's** entity, and the rule
that follows: pick `async: false` to enforce an invariant, not merely to react,
because a bug in the action blocks the host's workflow exactly as effectively as a
real violation. Keep such an action to the check and put the rest behind
`try`/`catch` or in an `async: true` trigger.

### Changed — a blocked write names the module that blocked it

Trigger failures now report error code **`TRIGGER_ACTION_FAIL`** (the other action
phases keep `ACTION_EXECUTION_FAIL`), rendered as *Blocked by "crm-fin" (automation
"on_invoice_posted"): Credit limit exceeded.* in the caller's locale, with the
action's own `error()` text passed through. The module named is the one that
**declared the trigger**, not the one owning the action — a bridge routinely
subscribes its own trigger to an action living elsewhere, and what refused the write
is the subscription. Nothing to change in a module for this; it is what an author
should expect to see when their trigger fires.

Nothing is rejected that was accepted before — `dforge_module_validate` is unchanged.

### Changed

- `@dforge-core/metadata` → `0.0.20`; `resources/schemas/` re-vendored. Besides
  `triggers.schema.json`'s `async` above, that brings three description fixes from
  platform work that landed alongside: `deps.schema.json` on how a target's `columns`
  list treats a column your own `extends` file adds, `manifest.schema.json` warning
  against sharing one `schema` between modules that extend other modules' entities
  (extension columns live in `"{schema}"."{entity}_ext"`, which collides), and
  `menus.schema.json` spelling out that `folders` takes flat folder codes
  (`logistics_all_trips`), not paths.

## 0.2.16

Entity views — the platform's **column-level security** — became reachable from a
module package (platform change `e6e29b604`). A view is a named subset of an
entity's columns declared under `views` on the entity file; a folder binds one per
entity with `entities.<code>.viewName`, and users working there see only the
columns that view lists. The schema had gained the property while nothing here
knew about it, so authoring one meant an editor error on valid metadata and a
refactor that could quietly break the module.

### Added — entity views are validated offline

`dforge_module_validate` now mirrors what the platform installer rejects, all of
which is silent at runtime if it slips through:

| Check | Why it matters |
|---|---|
| Column exists on the entity | A stale name is simply not in the view |
| View lists the primary key | Records are addressed by it — the client cannot open a row without it |
| View has at least one column | A view is the COMPLETE visible set, so an empty one would hide every field |
| No two views differing only by case | A folder binds case-insensitively; only one could ever be reached |
| No column listed twice under different casing | Both name one column and the later would silently win |
| `formula` override only on a `columnType: "F"` column | Elsewhere that field is the SQL default and the install FAILS — a view cannot change a physical column's `DEFAULT` |
| `folders.json` `viewName` resolves to a declared view | **Fails the install** — it does not fall back, because falling back shows every column |

`"default"` is exempt from the last check and means "no view": every shipped module
writes it, and the platform auto-creates a column-less row under that name for any
entity reached without a folder binding.

### Fixed — refactors reach into views

`dforge_entity_field_rename` and `dforge_entity_field_remove` rewrote fields, links,
formulas, data views and seed data but never touched `views.<v>.columns.<cd>`. Since
the platform now rejects a view naming a column the entity does not have, a rename
handed back a module that no longer installs. Both cascade into entity views now,
including per-view `formula` overrides, preserving the view's column order (which is
its display order). Removal warns when a view is left with no columns, or when a
per-view formula still names a removed field — the same judgement-call warnings the
tool already emitted for entity formulas.

### Fixed — `viewName` was documented as a data view code

It is not, and the mistake ran from `schemas/folders.schema.json` through
`references/security.md` to `dforge-module-build`'s Phase 3, which claimed
`"default"` was "a fallback alias the platform resolves to the entity's first
declared view". It resolves to *no view* (the full column set), and any other
undeclared name now fails the install — so the wrong mental model produced a hard
error rather than a shrug. Data view codes are what a menu's `dataViewCode`
references.

### Changed

- `@dforge-core/metadata` → `0.0.18`; `resources/schemas/` re-vendored, so
  `entity.schema.json` carries `views` (with the per-column `formula` override), the
  retired `H` flag and the per-view `M` fold below, and the editor stops flagging a
  valid `views` block as an unknown property. The
  `minimumReleaseAgeExclude` pin in `pnpm-workspace.yaml` moves with it — a caret on
  a `0.0.x` version pins the patch, so the dep does not float onto a new metadata
  release by itself.
- `references/security.md` gains a **Column-level security** section — the layer the
  3-layer model named but never documented — with the rules, the empty-override trap
  (`COALESCE` skips NULL only, so `"flags": ""` means "no flags", not "inherit"), and
  a table disambiguating the platform's three "views": entity views, data views, and
  `isView`/`viewSql` SQL-backed entities.
- Cross-references in `references/flags.md` (the same letters override per view),
  `references/formulas.md` (the per-view override and its `"F"`-only rule) and
  `references/data-views.md` (the name collision); two new lines in
  `references/validation-checklist.md`; `dforge-module-build` Phase 5 gains guidance
  on when column-level security is the right answer instead of more roles.
- `dforge_module_inspect` reports `entityViews` per entity (name → column count).

### Removed — the `H` flag

`H` was in the flag vocabulary from the start, documented as "permanently hidden —
stronger than omitting `V`", and **nothing ever read it**. A column carrying it was
hidden because its flags string contained no `V`. The platform retired it
(`abbedb009`), so `field-rules` now rejects `H` with a message pointing at the fix
rather than at the generic "U/S/P are not flag letters" hint: omit `V` to hide a
column, use an entity view to hide it from specific folders, `fieldTypeCd: "hidden"`
to render it as a hidden input, and `I` to mark it platform-managed.

`references/flags.md` and the `dforge://reference/flags` blurb drop it too, and both
`^[VIEMH]+$` checks in `field-rules` are now `^[VIEM]+$`.

### Added — `M` in a per-view override

`views.<v>.columns.<cd>.flags` previously accepted `M` and did nothing with it: the
platform's `MandatoryFlagNormalizer` folded `M` into `isNullable` for entity fields
only. The fold now covers view overrides, so the shorthand means the same thing at
both levels — and because a view writes no DDL, the requiredness it produces is
runtime-only. That makes **"nullable in the database, mandatory in this view"**
expressible for the first time:

```json
"vat_no": { "flags": "VEM" }                      // required in this view
"vat_no": { "flags": "VE", "isNullable": false }  // the same thing, spelled out
```

`references/flags.md` gains a **Per-view overrides** section covering it, plus the
two traps that come with it: the letters **replace** rather than merge (so
`{ "flags": "V" }` is read-only however the entity flagged the column), and the `M`
fold is **one-directional** — dropping `M` from a view does not make a column
optional, since `isNullable` still inherits. `references/security.md` picks up the
same note.

### Fixed — smaller documentation corrections

- **`I` was called "Internal" throughout `references/flags.md`.** The runtime reads
  it as **Identity** (`EntityColumn.IsIdentity => HasFlag('I')`); the letter is
  unchanged, the name was wrong in the letter table, two rules and the role-rights
  disambiguation note.
- **`"flags": null` was implied to mean "inherit".** It does not validate — the
  property is typed `string`, so only OMITTING the key inherits. (To inherit
  everything, set the whole column override to `{}` or `null`.)

### Added — a worked example module

`examples/column-security/` (served as `dforge://example/column-security/…`): one
`product` entity carrying both stock and pricing, two folders showing two different
column sets of it. It is the first bundled example with a `ui/folders.json` at all,
so the *binding* half of column-level security had no example anywhere before.

Its `accountant` view demonstrates both override kinds — `{ "flags": "V" }` making a
column read-only in that view only, and a per-view `formula` computing margin as a
percentage where the entity computes an amount — while `storekeeper` shows the plain
case where the price columns are simply absent. The README lists the five ways a view
fails the install, and a test pins the module at zero errors AND zero warnings, since
a warning copied out of an example propagates into every module built from it.

Note its manifest declares no `dataViews`/`menus`/`security` pointers: those files are
found by convention and the manifest schema is `additionalProperties: false`.

### Fixed — `simple-todo`'s manifest was not schema-valid

It declared `dataViews`, `menus`, `actions`, `security` and `seedData` pointers. None
of those are manifest properties, the schema is `additionalProperties: false`, and no
shipped module declares them — every path is resolved by convention from the module
root (`ui/data_views.json`, `security/roles.json`, …), here and in the platform alike.
Removed. This matters more than a stray key usually would: the examples are served as
resources and described to agents as mandatory structures to copy, so an invalid shape
in one propagates into every module built from it.

### Fixed — the view-column flag vocabulary

`entity.schema.json` described a view column's `flags` as `I/E/V/O/G/S/F/X/W`, with the
example `'VO'` "to expose it read-only". No such letters: the canonical set is
`V/I/E/M/H` (`flagDefs`), the client `Column` honours `V`/`E`/`I`, and the installer
resolves `M` into `isNullable`. Nothing reads `O`, `G`, `S`, `F`, `X` or `W`. Read-only
is plain `"V"` — visible, not editable.

`references/flags.md` here was already right, and both the new guidance and the
`column-security` example use only `V`/`VE`. Fixed upstream and picked up with
`@dforge-core/metadata` **0.0.17**, so `resources/schemas/entity.schema.json` now says
the same thing — which matters because that is the copy the editor `$schema` binding
validates against.

## 0.2.15

`canExecute` became a real server-side gate and `isTransacted` began opening a real
transaction (platform change `5398a48b0`). Both had been documented here as the
opposite — "a UI hint" and "does not open a transaction" — so this release is a
correction pass across the authoring guidance, with no tool or schema changes.

### Changed — `canExecute` is enforced, with a fail-open subset

`action.execute` now evaluates the stored `can_execute_parsed` AST over every targeted
record before any write and refuses the call with `ACTION_EXECUTION_FAIL`. So
`canExecute: false` is a genuine "only automation may fire this" — the scheduler and
triggers invoke the script engine directly and still bypass it.

The server evaluator is a scalar walker, not the formula engine, and the client has its
own separate gaps, so `references/action-dsl.md` and `dsl-reference.md` now carry a tier
table instead of a single list:

| tier | construct | client | server |
|---|---|---|---|
| 1 | **comparisons** (`=` `!=` `<` `<=` `>` `>=`) between fields and literals, combined with `AND` / `OR` / `NOT`; a bare `true` / `false` | evaluates | **enforces** |
| 2 | arithmetic, `IN`, `BETWEEN`, any formula function | evaluates | fail-open |
| 3 | ref navigation, `SUM` / `COUNT` / `AVG`, any unknown function (a typo included) | **fail-open (throws)** | fail-open |
| — | `$[setting]` references | **evaluates as null** (no throw) | fail-open |

Four things in there are easy to get wrong and are called out explicitly:

- **A bare boolean field is not enforced.** The walker evaluates conditions, not values —
  a field resolves only as an operand of a comparison — so `canExecute: [is_active]` and
  `NOT [is_blocked]` fail open. Write `[is_active] = true` and `NOT ([is_blocked] = true)`.
- **A misspelled function ships silently.** A `canExecute` is never validated against the
  function set at install (`FindUnknownFunctions` is wired only into the formula-column
  path), so `TOADY()` installs and enables the button for every record.
- **Tier 3 mixed into a predicate is worse than useless**, because the two sides disagree
  about short-circuiting: the server's `AND` / `OR` short-circuit, the client's evaluator
  does not. `[status] = 'Pending' AND COUNT([lines]) > 0` on a non-`Pending` record throws
  in the browser, is caught, and **enables** the button — then the server refuses the call.
  An error where a greyed-out button was wanted. Count with a Generated (`G`) column and
  compare the scalar. Mixing tier 1 with tier 2 is fine and is the normal shape.
- **Settings do not work in `canExecute` at all** — the client resolver is stubbed to
  `null` and the server has none, so the guard is unenforced server-side and tends to jam
  the button *shut* client-side. Read them in `execute:`.

`references/jobs.md` also stops promising that `canExecute: false` hides the button: the
action stays in the toolbar, permanently disabled.

### Changed — `isTransacted` opens a transaction, and defaults to `true`

The *Don't assume your action is atomic* section is replaced by *Atomicity*. `true` now
makes the whole run one transaction in both execution modes, covering the script's own
`insert()` / `update()` / `query()` calls as well as the flush of `[field] = …`
assignments, and it no longer depends on the entity carrying `auditHistory` — advice to
reach for that trait as an atomicity switch is gone.

`false` is documented per mode, because "failures are isolated" only ever made sense where
there is a loop: `single` / `each` report the failure and continue with the next record,
while a `batch` script is one invocation, so a failure just ends the run with its earlier
writes committed and its `[field]` assignments never flushed.

The background path is the exception, and it splits by mode too: the worker opens no
transaction, so nothing is ever undone; its `single` / `each` loop still reads the flag for
control flow, while its `batch` path never reads it at all — a queued `batch` action gets
nothing from `isTransacted` in either direction.

### Fixed — `isAsync` does not force background execution, and there is no Hangfire

`isAsync: true` only *permits* queuing. The server branches on the `async` argument the
request carries, so a parameterless action is queued directly while one with parameters is
offered to the user as both "Run" (inline, transactional) and "Run in Background". Whether
an action is atomic is therefore not answerable from the manifest alone.

Two claims that dForge runs background actions "via Hangfire" are removed — the platform
uses a hosted `BackgroundService` polling `background_action`, and `FileCleanupService`
says so in as many words.

### Changed — validation checklist

Two new items under actions: that a `canExecute` meant to *gate* is written in the
server-enforced subset, and that no bare boolean field is used as a whole condition. The
`references/formulas.md` entry for `canExecute:` blocks now summarises the same rules and
points at `action-dsl.md`.

## 0.2.14

Record reports — a report attached to an entity so it opens **from a record**, with the
record's values feeding its parameters — plus a report-level home for report parameters,
and the removal of two parameter spellings the installer never read.

Requires `@dforge-core/metadata` ≥ 0.0.15 (bumped): the vendored
`resources/schemas/reports.schema.json` served as `dforge://schema/reports` comes from
there.

### Added — record-report attachments

A report in `ui/reports.json` gains an `entities` array. Each entry attaches the report to
one entity, mapping report parameters to source columns on it:

```jsonc
"credit_check": {
    "entities": [
        { "entityCd": "parties.party", "params": { "customer_id": "party_id" }, "orderNum": 45 },
        { "entityCd": "crm.quote",     "params": { "customer_id": "customer_id" }, "orderNum": 45 }
    ]
}
```

The report then appears on that record's toolbar and opens on a record-scoped route with
the mapped params resolved server-side and hidden. `dforge_report_add` accepts and
documents the block; `references/reports.md` gains a **Record reports** section with the
rules (source-column allowlist, type compatibility, one attachment per (entity, report)
pair, the `"metadata": ">=1.5.0"` gate, and the cross-module dependency bound).

Note the two different `params` keys, which the tool description now calls out: on an
attachment it is the *mapping* (param code → column); on the report or a dataset it is the
*declaration*.

### Added — `dforge_module_validate` checks reports

Mirrors the server's new pack-time `ReportAttachmentValidator`, so these fail offline
instead of at install against a live tenant:

- a mapped param code neither the report-level `parameters` block nor any dataset declares;
- a source column the entity doesn't have, or one that's a set / formula / free-text column;
- two attachments to the same entity in one report (the second overwrites the first);
- an attachment to a cross-module entity whose module isn't a declared dependency;
- `isRequired`, a top-level `link`, or `fieldTypeCd` + `domain` together on a param;
- a warning when a module ships attachments with no `metadata` dependency.

### Added — report-level `parameters`

Report parameters are **report-scoped**: the declaration is stored once per report
(`report.param_set_id` → `param_set`), the authoring API is `report.params.save`, and
`report.get` flattens per-dataset defaults report-wide before use. The installer had only
ever read the per-dataset shorthand, so a report-level block was silently dropped and the
report installed with no parameters at all — which is what made
`crm-fin.customer_statement` and `wms-fin.vendor_statement` ship parameterless.

Both declaration sites are now legal and mean the same thing; the installer merges them,
**report level winning** on a code collision:

```jsonc
"customer_statement": {
    "parameters": {
        "customer_id": { "label": "Customer", "fieldTypeCd": "lookup",
                         "params": { "link": { "entity": "parties.party" } }, "required": true }
    },
    "datasets": { "statement_invoices": { }, "statement_payments": { } }
}
```

Declare at report level when several datasets use the parameter — `customer_statement` is
exactly that case, and there is no meaningful dataset to attribute it to.
`datasets.<cd>.params` stays the right shorthand for a single-dataset parameter, and every
module written before this keeps working.

`dforge_module_validate` merges both sites when resolving a record-report mapping, so a
mapping onto a report-level parameter resolves exactly as install will resolve it.

### Fixed — two report-param spellings that are silently ignored

Unlike `parameters`, these are simply misspellings of keys that already exist, so they are
gone from the schema rather than implemented — and the validator flags them at either
declaration site:

- **`isRequired`** — the key is `required`; the parameter installed as optional.
- **top-level `link`** on a lookup parameter — it belongs under `params`; the parameter
  installed with no autocomplete.

`references/reports.md` also corrects the rights-key example from `report.<code>` to the
colon form `report:<code>`, and the lookup parameter config from `params.entityCd` to
`params.link.entity`.

### Changed — steer calculation toward reports, not the DSL

`action-dsl.md`'s *When an action is the wrong tool* now names the record report as the
direct replacement for a `check_…` action — same toolbar entry point, but the user sees
the open invoices and the ageing rather than just "FAILED" — and adds the general rule:
**do not compute in the DSL what a report dataset already aggregates.** Sums, ratios,
ageing buckets and exposure get formatting, drill-through, row caps and live re-reads for
free from a report; DSL arithmetic over `select()` reproduces that badly, once, somewhere
nothing else can reuse. Write DSL when the number must be *written down* or must *stop*
something. The same steer is in `dsl-reference.md`, Phase 2a and Phase 3c of the
`dforge-module-build` skill, and the validation checklist.

## 0.2.5

Catches up with the platform's parameter-options work (dForge-core 1.20.0). A dropdown
parameter can now carry real labels, and — better — borrow the shared list its target
column already uses. Both were undocumented here, and one reference actively said the
first was impossible.

### Changed — `translations.md` said param option labels didn't exist

The section table listed `actions` / `reports` params as translating `{ label }` and
nothing else, which was accurate when written: parameters had no schema location for a
per-choice label at all. An author who followed it concluded — correctly, at the time —
that a dropdown param showing `bank_transfer` instead of "Bank transfer" was unfixable.
The platform added the slot, so the table now shows
`params: { param_cd: { label, options: { value: … } } }` for both sections, and a new
**"Action / report PARAM option labels ARE translatable"** section documents the
value-keyed, partial-override shape (identical to field options) plus the two things that
trip authors up: base labels must exist in the DSL first, and a domain-backed param
shouldn't be translated here at all.

### Added — `domain <domainCd>` param form

`action-dsl.md` and `dsl-reference.md` gain the parameter form that borrows a column
domain:

```
params:
    payment_method: domain payment_method required "Payment method for this batch"
    status:         domain fin.doc_status optional "Status"
```

Both now lead with it and frame inline `options=` as the narrow case. The reason is
duplication, not typing: a param whose value gets written to a domain-backed column used
to restate that column's enum, so the same list was authored twice, translated twice, and
free to drift — and a param option whose code isn't on the column is a value the grid
can't label. `column-domains.md` gains a matching **"Using a domain in an action / report
param"** section, and `reports.md` documents the JSON equivalent
(`{"domain": "fin.doc_status"}`, mutually exclusive with `fieldTypeCd`).

Also documented: the param keeps its **own** caption (only the choices come from the
domain), install materializes just the domain's `fieldTypeCd` (a parameter has no
storage, so datatype and sizing don't apply), and nothing may follow the description —
`options=`, `min=` and friends are a compile error there, the same authority rule columns
already had.

### Changed — labeled `options=` in the DSL references

The dropdown row in `dsl-reference.md` showed only `options=low,medium,high`, which is
exactly the shape that renders raw codes in every locale. It now shows the labeled forms
(`options=[low:Low, medium:Medium, high:High]`, and the JSON object form for icon/colour),
with the wrapping rule spelled out: the trailing `key=value` scan is whitespace-delimited,
so a label containing a space needs `[ ]` or quotes around the list.

`resources/docs/conventions.md` (vendored from dForge-core) gains the same guidance
inline. It was **not** re-synced wholesale: the vendored copy has diverged *forward* from
core in ~15 places — seed-data `cuid`-is-int8 warnings, mandatory-flag `M` semantics,
rights characters — so a straight `cp` (what `VENDOR_REFS=1` does) would silently drop
them. That drift is worth reconciling deliberately, in its own pass.

### Fixed — `dforge_module_validate` rejected a domain-backed report param

`resources/schemas/reports.schema.json` required `fieldTypeCd` and had no `domain` key, so
the very form the docs above now recommend failed validation. `@dforge-core/metadata` is
bumped to `^0.0.14` and the 16 vendored schemas re-synced, which lands the new `paramDef`:
`domain` is accepted (`domain_cd` or `module_cd.domain_cd`), `fieldTypeCd` is no longer
required — a param declaring neither installs as `text` — and the one rejected combination
is declaring both. Action params were never affected (the DSL has no JSON schema).

### Changed — dependency bumps

`@dforge-core/dforge-cli` `^0.2.12` → `^0.2.13`, `@dforge-core/metadata` `^0.0.13` →
`^0.0.14`, and the dev toolchain moves to `vitest` 4 and `@types/node` 26. A
`pnpm-workspace.yaml` pins the pnpm build allowlist and exempts the freshly-published
dForge packages from `minimumReleaseAge`, which otherwise blocks installing them the day
they ship.

### Known gap

`dforge_translation_sync` doesn't seed `options` maps for fields, domains or params —
authors write those keys by hand.

## 0.2.3

Catches up with the platform's current-user work: `currentUserId()` exists now,
and the three ways an author can get this wrong each get their own diagnostic
instead of a generic "unknown function".

### Fixed — `dforge_action_check` flagged real built-ins as unknown

`DSL_BUILTINS` is a hand-maintained mirror of `DslBuiltins.FunctionNames` in
dForge-core, and it had drifted: `addMinutes`, `applyProfile` and
`getFileBase64` were missing, so a module using them was told its correct code
was wrong. Nothing compared the two lists, which is why it went unnoticed.
`test/dsl-builtins-drift.test.ts` now asserts they match in both directions,
parsing the authoritative list out of a sibling dForge-core checkout.

### Added — `userId()` and `CURRENT_USER_ID()` diagnostics

- **`userId()`** is now an `error` (`user-id-called-as-function`) carrying the
  platform's own sentence: *'userId' is a value, not a function — write 'userId'
  without parentheses, or 'currentUserId()'*. It used to draw only a generic
  `unknown-builtin` warning that called `userId` "not a DSL host function",
  which is misleading — it is a host value, just not callable. The platform
  rejects this at compile time now, so the checker matches its severity.
- **`CURRENT_USER_ID()`** in `execute:` joins `TODAY()`/`NOW()` as formula-only.
  The message is per-function rather than date-specific, so it points at
  `currentUserId()` here and `now()` there.
- **`currentUserId()`** and bare **`userId`** both check clean.

### Changed — reference docs

`dsl-reference.md` and the skill's `action-dsl.md` gain the full built-in list,
the formula-vs-`execute:` split for `CURRENT_USER_ID()`, and the 64-bit id
contract: ids are BigInt inside `execute:` and stay exact, arithmetic mixing
BigInt and Number throws, and a large id written as a bare numeric literal
rounds before the comparison runs. The skill reference also drops
`IF(condition, trueVal, falseVal)`, which it listed as an `execute:` ternary
helper — it is formula-only and the compiler rejects it.

## 0.2.2

Mirrors the platform change that gives the `M` column flag its meaning — in the
docs, in the schemas, and in the tools that emit flags — and catches up the
formula and `entityLink()` references with the platform work since 0.2.1.

### Fixed — the relation tools emitted `NOT NULL` for every optional relation

The `M` change turned an inert flag into a physical constraint, which made three
places that hard-coded it actively wrong. All three now take `M` from whether the
relation is actually required, and put it on **both** halves in step:

- **`dforge_entity_reference_add`** emitted the hidden FK as `flags: "EM"`
  unconditionally, whatever `required` said. Post-change that made every optional
  relation's FK column `NOT NULL` while its own Reference half said `"VE"` — a pair
  that contradicts itself. It now emits FK `"EM"` + Reference `"VEM"` when
  `required`, and FK `"E"` + Reference `"VE"` when not. Reusing a half-built FK
  normalizes to the same shape, and drops a lingering `"isNullable": true` when the
  relation is required rather than emitting a pair the platform rejects at pack.
- **`dforge_dbml_import` / `dforge_module_import`** did the same for every imported
  FK. They now read the source column's nullability — a DBML `[not null]` on the FK
  is carried onto the reference (the FK column itself is dropped from `columns`, so
  it was being lost) and `required` is accepted explicitly on a table-spec reference.
- **`isHiddenFk()`** required `M` to recognize the hidden half of a pair, so an
  optional FK (`"E"`) became invisible to every rule keyed off it. `M` is not part
  of the shape — it marks the relation required.
- **Set columns** are emitted `"VE"`, not `"VEM"`: `M` is inert on a virtual column,
  but it reads as "this grid must be non-empty", which nothing enforces.

### Added — the validator catches the `M` / `isNullable` contradiction

`dforge_module_validate` (and the authoring-time field schema) now error on a field
declaring `M` together with `"isNullable": true`, naming the field. The platform
rejects this at pack time; catching it here says which column while you can still
see it. On a virtual column the message says so instead of offering both fixes.

### Changed — the `M` column flag now means "required" (platform mirror)

- **`M` resolves to `isNullable: false` at install.** The flag was documented as
  "mandatory" but was inert — nothing on the server or the client read it, so a
  column declared `"flags": "VEM"` rendered without a red asterisk and saved
  empty. It is now folded into `isNullable`, the platform's single notion of
  required, and everything downstream keys off that: `NOT NULL` in generated
  DDL, the `data.insert` required-column check, the client asterisk.
- **Declaring `M` together with `"isNullable": true` is now a hard error** at
  pack time, naming the entity and every offending field — it is a contradiction
  only the author can resolve. **This repo shipped exactly that combination** in
  the extension example in `resources/docs/conventions.md` (`customer_id`, `"flags":
  "EM"` with `"isNullable": true`), so a module authored from that pattern could
  not pack. Corrected to `"flags": "E"`, matching the real `crm-fin` module.
- **The FK+Reference rule no longer prescribes `M` by default.** A hidden FK is
  `flags: "E"`, or `"EM"` when the relationship is genuinely required; omitting
  both leaves the column nullable, which is the default — so the examples no
  longer spell out `"isNullable": true` either. Keep the visible Reference in
  step (`VE` / `VEM`): `M` is inert on a virtual column, so `VEM` over an
  optional FK changes nothing but reads as a required field to the next author,
  which is precisely how the broken example above went unnoticed.
- **An upgrade now reconciles nullability in both directions.** Previously
  neither direction reached an existing table: `ADD COLUMN IF NOT EXISTS` no-ops
  on a column that is already there, and the only nullability statement emitted
  was `DROP NOT NULL`, and that only for an *explicit* `isNullable: true`. So
  adding `M` to a shipped field silently did nothing on upgraded tenants (it
  worked on a fresh install, which goes through `CREATE TABLE`), and merely
  deleting `M` left the constraint standing, failing later inserts with a raw
  Postgres 23502.
- **Authoring consequence:** adding `M` to a field that existing tenant rows
  leave empty now **aborts the upgrade**, rolled back, naming the column and its
  NULL row count — rather than committing a tenant whose API enforces a rule its
  data already breaks. Give the column a `params.serverDefault` if the install
  should backfill it. Removing `M` is always safe.
- **`params.serverDefault` now works on a required column.** The platform's
  required-for-insert check excluded `formula` and `numberSequence` but not
  `serverDefault`, so an insert omitting such a column was rejected as missing
  even though the INSERT would have supplied the value. An `on: "update"`
  default stays required — it does not fire on insert.
- **Also corrected in `conventions.md`:** the hidden-FK examples carried
  `"fieldTypeCd": "hidden"`, which makes install warn that a `cuid` column
  (group *number*) is bound to a *text* field type and can misbind filter/DML
  values at runtime (`operator does not exist: bigint = text`). A hidden FK is
  `dbDatatype: "cuid"` + `flags` — no `fieldTypeCd`.

### Changed — formula navigation at SQL time is no longer single-hop

`formulas.md` and `column-types.md` still described the report/query translator as
single-hop-only, and told authors to keep report-bound formulas to one hop. That
stopped being true upstream:

- **Multi-hop `[a].[b].[c]` translates**, one `LEFT JOIN` per hop, each with the
  same soft-deny rights check as a reference display column. A nav path may land on
  a *formula* column of the referenced entity, whose own hops are joined off that
  alias — which is what makes a two-level formula reachable through a reference.
- **Hops are counted from the query's root** and capped at `MaxNavigationDepth`, so
  the hops spent reaching a formula reduce the budget left for its own navigation.
- **What is still unsupported changed shape:** `$[Setting]` references, paths past
  the cap, **extension-table columns** (they live in a separate 1:1 table needing
  its own JOIN), and misauthored paths. All come back NULL with a response warning.
- **Warning wording follows the clause** — a SELECT slot goes empty, an ORDER BY
  term is dropped so rows come back in a different order, a WHERE condition is
  dropped so *more* rows come back than were asked for. Documented, because the
  third one is the only failure that silently widens a result set.
- **Comparison is null-safe and two-valued** in every context: `null = null` is
  true, `[x] != null` is true for any non-null `x`, and SQL-time `=`/`!=` translate
  to `IS NOT DISTINCT FROM` / `IS DISTINCT FROM` so a card and a report agree.
- Corrected in both files: nav resolution walks N:1 references only, **never a 1:N
  set**, however many hops it is given — the reason `SUM([set].[field])` in an `F`
  column renders empty. That was previously attributed to the single-hop limit.

### Changed — `entityLink()` stores the entity id and captions from `toString`

`entity_cd` is only unique per module, so storing the bare code meant a link built
as `entityLink('fin.invoice', …)` re-resolved at click time against the *reader's*
folder module and could land on another module's `invoice`. It now stores the
resolved entity id. The display caption comes from the entity's `toString`
evaluated against the record (an explicit `description` still wins) — previously
the entity's own description, which names the table, not the record. Documented in
`action-dsl.md`, `field-types.md` and the `dforge://reference/dsl` resource, with
the reminder to pass a qualified code.

### Changed — dependencies

- **`@dforge-core/metadata` `^0.0.10` → `^0.0.12`**, and the vendored schemas
  re-generated from it. `entity.schema.json` and `triggers.schema.json` were stale:
  they still described `M` as plain "Mandatory" with no mention of `isNullable`, and
  omitted that DSL `insert()`/`update()`/`delete()`/`query()` writes to *other*
  records raise no trigger events.
- **`@dforge-core/dforge-cli` `^0.2.7` → `^0.2.10`.**

## 0.2.1

Adds the column-domain schema that `dforge_module_inspect` already reported on,
and corrects three areas where the schemas and reference docs described
behavior the platform doesn't have.

### Added — column domains

- **`resources/schemas/domains.schema.json`** — `domains.json` had no schema, so
  the one file that defines reusable semantic types was the only module file
  authored blind. A domain bundles a base datatype, a control, sizing and a
  shared option list under one code. Structural fields (`dbDatatype`,
  `baseDatatypeCd`, `fieldTypeCd`, `maxLen`, `precision`) are materialized onto
  each consuming column at install; `params` — most importantly `options` —
  stays on the domain and resolves at metadata-load time, which is what lets a
  shared list be authored and translated exactly once.
- **`entity.schema.json` gains `domain`** plus a *Domain-backed column* branch in
  the column `oneOf`. Referencing a domain and restating what it owns is
  rejected at install, so the schema now refuses the same combination rather
  than letting it through to a failed install.

### Fixed — trigger semantics were documented wrong

`triggers.schema.json` and `dforge_trigger_add` both described an invocation
contract the runtime doesn't implement, and agents wrote actions against it:

- **There is no injected `record_id` param.** The trigger binds the affected
  record to the action as *record context* — the action reads it with `[field]`
  and its PK with `[pk_column]`, exactly like a UI-invoked action, with
  pre-change values as `old[field]` on update/delete/status_change. `params` is
  static-only: the literal values written in the trigger, nothing else.
- **The action's `entityCode` must equal the trigger's `entity`**, and its
  `executionMode` must not be `batch` — both enforced at pack time. The old
  description said the opposite, warning the action must *not* rely on the
  triggering record.
- **`condition` rejects reference navigation.** The event-time evaluator reads
  only columns of the changed row, so `[ref].[target]` resolves to null and the
  trigger misfires. Navigate inside the action, or denormalise onto the watched
  entity.
- **`async` defaults to `true`**, matching the platform. The tool defaulted it to
  `false`, so every trigger added without an explicit `async` ran synchronously
  inside the user's transaction — where a failing action rolls back their write.

### Fixed — actions are not reliably atomic

- **`isTransacted` does not open a transaction.** It only decides whether the
  first failing record aborts the run or the loop continues. Whether writes made
  before a failure survive depends on the execution path: `auditHistory` on the
  entity, `single` vs `batch`, sync vs background. `action-dsl.md` now tabulates
  all six combinations, and `dsl-reference.md` no longer claims `error()` rolls
  back the whole transaction. This is a platform defect rather than a contract —
  actions are intended to be atomic — so both documents say to validate before
  writing anything, and not to design around either outcome.
- **`query()` runs on a pooled, shared connection**, which nothing checks
  statically and neither document mentioned: `SET LOCAL` not `SET`,
  `pg_advisory_xact_lock()` not `pg_advisory_lock()`, `ON COMMIT DROP` on temp
  tables.
- Documented `old[fieldName]`, and the single-hop limit on `[ref].[target]` —
  `[a].[b].[c]` is a compile error, not a slow path.

## 0.2.0

Tools go from 27 → 34; the single wizard skill splits into a router plus three
stage skills; `dforge_module_validate` grows the checks that previously only
surfaced at install.

### Fixed

- **`dforge_module_inspect` reported nothing useful about actions.** It read
  `entity` / `mode` / `background`, but `dforge_action_add` has always written
  `entityCode` / `executionMode` / `isAsync` (matching the installer and the
  canonical example), so every action inspected as `entity: "?"`. Since the
  skill makes inspect the pre-patch source of truth, agents were planning
  against wrong data. Legacy key names are still read as a fallback.
- **`dforge_module_inspect` listed `["jobs"]` as the job list** — `logic/jobs.json`
  is `{ jobs: [...] }`, not a code-keyed map, so `Object.keys` returned the
  wrapper key. Jobs, triggers and webhooks are now reported properly, alongside
  queries, print templates, domains and `supportedLocales`.
- **Every entity's `toString` was reported as an inherited function.** `toString`
  comes from `Object.prototype`, so reading `entity.toString` never yields
  `undefined`; `JSON.stringify` then dropped it silently. Now read as an own
  property.
- **Freshly scaffolded entities shipped a dangling `toString`.** dforge-cli's
  `buildEntity` emits `"{id}"`, but the `identity` trait names the PK
  `{entity}_id` — so the template referenced a column that never existed.
  Normalized to `{<entity>_id}` on the way out of `module_create` / `entity_add`.
- **Phase labels in the tool descriptions had drifted** from the skill: entity
  and field tools claimed Phase 2 (they're Phase 1); views and reports claimed
  Phase 4 (they're Phase 3). Tool descriptions are always in context and the
  skill table isn't, so the wrong one was winning.
- **Resource descriptions never reached the client.** The deprecated
  `server.resource()` signature dropped them; `registerResource` carries them.

### Added — composite entity tools

Three dForge concepts each span several coordinated keys, and hand-assembling
them from `entity_field_add` is the top source of broken modules. These take the
intent and emit the whole shape, so the broken variants aren't representable:

- **`dforge_entity_reference_add`** — a relation as all three of its parts:
  hidden FK (`cuid` / `EM` / no `fieldTypeCd`), visible Reference (`R` /
  `lookup` / `link`), and the `references` entry. Also *completes* a half-built
  relation by reusing an FK column an import already created.
- **`dforge_entity_rollup_add`** — a child total as a **Generated** (`G`) column,
  creating the parent's Set column when needed, and refusing to aggregate a
  virtual `F`/`R`/`S` child (the `column old.<field> does not exist` failure).
- **`dforge_entity_status_add`** — a dropdown with `params.options` objects and
  the initial value as a `formula`, never the `defaultValue` key the entity
  schema rejects.

### Added — DSL static checking

- **`dforge_action_check`** — check a draft `dslBody` before committing to
  `action_add`, or an `actionCode` already on disk (its execution mode and job
  bindings are read from the module). Catches `TODAY()`/`NOW()` inside
  `execute:`, `[field]` record-context in batch mode or a job-invoked action,
  block order/duplication, top-level `return`, `:param` SQL placeholders, and
  unknown host functions.
- `dforge_action_add` now runs the same checker and rejects errors, replacing
  the single hard-coded `TODAY()` grep.
- `dforge_module_validate` runs it over every action body in the module.

### Added — the element tools that were missing

- **`dforge_menu_add`** — menus had a reference doc and a schema but no tool, so
  agents hand-wrote the JSON and hit the same three documented mistakes. Now
  `dataViewCode` is validated against `data_views.json`, `itemType` lands on
  leaves only, and icons are normalized to the bare form menus require.
- **`dforge_translation_sync`** — generates every install-required key from the
  module's own contents (entities + trait-provided fields, views, menus, roles,
  actions, folders, settings), never overwriting existing translated text.
  "Missing translation key" was a documented install-failure mode with no tool
  behind it, and role labels are completeness-enforced.
- **`dforge_seed_add`** — enforces the four documented seed traps: numeric
  `{entity}_id` PKs, parent-before-child load order, `audit-full` System-user
  columns, and FKs pointing at seeded parents.

### Added — `apply: true`

Every patch tool accepts `apply`. It writes the file map to disk and returns the
paths instead of the contents — cutting the full-file round trip through context
on routine patches, and guaranteeing the `deletes` half of a rename/delete is
applied. Refuses to write outside `moduleDir`; never writes report payloads.

### Added — full-lifecycle phase ledger

`docs/phase.json` now records Phases 1-6, not just Phase 0.
`dforge_module_plan({ action: "check" })` returns `currentPhase`, `nextSkill`
and `gaps` derived from the ledger **plus** evidence read from the module
(entities without fields, without a view, without a Select grant).
`complete_phase` records a phase as done or deliberately skipped. Previously a
resumed session had to guess the phase by cross-referencing inspect output,
which can't distinguish "skipped deliberately" from "not started".

### Fixed — follow-ups from review

- **`dbDatatype: "number"` produced a suggestion with unbalanced quotes.** The
  alias table smuggled quote characters into its value to fake a list, so the
  rendered message depended on the surrounding template. Multi-option
  suggestions are now real arrays formatted by one helper — `use 'int' /
  'bigint' / 'numeric'.`
- **Folder codes were only checked among siblings.** A folder is addressed flat
  and path-less outside the tree — `folder:<code>` in role rights,
  `folders.<code>.label` in translations — so the same code in two branches was
  ambiguous in the rights matrix and let one folder's label silently overwrite
  the other's in a synced translation file. `dforge_folder_add` now refuses a
  code used anywhere in the tree, `dforge_module_validate` errors on duplicates,
  and `dforge_translation_sync` refuses to generate colliding keys.
- **`apply: true` without `moduleDir` silently degraded to a preview** — a
  client relying on apply semantics got a success response and no write. It now
  errors.
- **Raw NUL bytes were being used as composite-key separators** (the validator's
  view+entity keys and `dforge_translation_sync`'s keep/prune path keys). Beyond
  being invisible in a diff and unreadable in debug output, a NUL makes `grep`
  classify the whole source file as BINARY and stop reporting matches in it — so
  the usual "search the codebase" check came back clean while the problem sat
  right there. Both now use a shared, exported `compositeKey()` / `KEY_SEP =
  "::"`, and a `source-hygiene` test fails the build on any raw NUL or other
  invisible control character in `src/` or `test/`.
- **`dforge_entity_reference_add` reused an existing FK column without checking
  its shape.** An import commonly emits the FK as a visible numeric column;
  reusing it as-is produced a pair that looked complete and failed at install.
  The column is now normalized to the hidden-FK shape (`cuid` / `EM`, no
  `fieldTypeCd`, no `columnType`), preserving author metadata like `orderNum`
  and `description`, and the response reports exactly what changed.
- **`dforge_module_plan` was registered through the ToolResult envelope with a
  cast**, which would have absorbed a real shape mismatch — most of its actions
  return lifecycle state with no `files` at all. It now has an explicit
  `PlanResult` type and a `serialize()` envelope that makes no ToolResult
  assumption. (The envelope was also renamed off `readOnly`: read-only-ness is
  declared by the tool `annotations`, and some tools it wraps do return files.)
- **`applyToDisk` would throw an opaque error if `deletes` ever contained a
  directory.** `deletes` is a file-only contract, so it now says so: directories
  are refused by name rather than removed recursively (silently deleting a
  subtree would be the worst response to a tool bug), and symlinks are unlinked
  rather than followed.

### Fixed — second review pass

- **`dforge_seed_add` hard-coded a list of "trait-provided columns" that was
  wrong on almost every entry.** The registry's real names are `created_date` /
  `last_updated` (audit), `order_num` (sorting), `active` (soft-delete) — not
  `created_at` / `updated_at` / `sort_order` / `is_deleted`, and `audit-full`'s
  `created_by_user` / `last_updated_by_user` and the whole `period` set were
  missing. Seeding a legitimate `created_date` was rejected as an unknown
  column. Now derived from `expandTraits` for the entity's actual trait list.
- **Unknown trait codes were silently dropped, not rejected.** `expandTraits`
  returns only the codes it recognizes, so a typo'd trait doesn't fail — its
  columns just vanish, and every downstream check then reports them as "not a
  column". `dforge_module_validate` now flags the cause, and `seed_add` /
  `translation_sync` refuse to run against one.
- **`dforge_translation_sync` silently skipped unreadable entity files**,
  producing an incomplete skeleton while reporting success — the gap would only
  surface later as a missing-label install failure. A missing or malformed
  entity file named in the manifest is now fatal, and names the path.
- **The SQL-literal scan used a regex that stopped at the first escaped quote**,
  so `query('... \' ... :cid')` truncated mid-statement and the placeholder
  check missed what followed. Replaced with an escape-aware string scanner;
  concatenation is now detected after the literal rather than inside it.
- `dforge_module_plan`'s `complete_phase` cast its own check result back to an
  untyped bag, discarding the `PlanResult` typing; `buildPhaseCheck` now returns
  a declared `BuildPhaseCheck` and the fields are destructured.
- Renamed the control-character guard test to match what it scans (whole source,
  not only string literals).

### Changed — validation is now the single choke point

Field rules lived only in the `entity_field_add` zod schema, so anything
entering via `module_import`, `dbml_import`, the scaffolder or a hand edit
bypassed them entirely. They now live in one place and run in both. New checks
in `dforge_module_validate`:

- every field re-checked against the full rule set, module-wide
- Formula (`F`) and Generated (`G`) column shape; Reference (`R`) column shape
- `dbDatatype` values that are really `fieldTypeCd`s
- `toString` present, and its `{braces}` resolving to real columns
- an `F` column carrying a set aggregate; a `G` aggregate over a virtual child
- action `script` files missing from disk, or not bare filenames
- triggers/jobs firing actions that don't exist; job actions using `[field]`
- DSL static checks on every action body
- translation completeness: a file per `supportedLocales` entry, and a
  `roles.<code>.label` in every locale file including the en-US base

### Fixed — the skills installer did not work on Windows

`scripts/install-skills.sh` was bash-only, so it could not run in cmd.exe or
PowerShell at all — and `npm run install-skills` invoked `bash`, which fails
there too. Under WSL it appeared to work but resolved `$HOME` to the *Linux*
home, silently installing to `/home/you/.claude` while a Windows Claude Code
read `C:\Users\you\.claude`. `scripts/` was also absent from package.json
`files`, so the script did not ship at all.

The installer is now **`scripts/install-skills.mjs`** (Node), behaving
identically on Windows/macOS/Linux/Git Bash/WSL:

- exposed as a `dforge-install-skills` bin, so
  `npx -y -p @dforge-core/dforge-mcp dforge-install-skills` needs no clone and
  no bash (npm shims it as `.cmd` on Windows)
- destination resolves `DEST` → `CLAUDE_CONFIG_DIR/skills` →
  `os.homedir()/.claude/skills`, so Windows gets `%USERPROFILE%` regardless of
  the invoking shell
- `--from-npm` uses `npm pack` + `tar` (built into Windows 10 1803+), which
  fetches only this package rather than its ~35 MB native CLI dependency
- handles `EPIPE` so piping into `head`/`less` doesn't dump a stack trace
- `scripts/install-skills.mjs` added to package.json `files`

`scripts/install-skills.sh` is kept as a thin wrapper that execs the Node
script, so the documented `curl … | bash` one-liner still works.

### Changed — skills split by lifecycle stage

`dforge-mcp-author` becomes a thin router; `dforge-module-design` (Phase 0),
`dforge-module-build` (Phases 1-5) and `dforge-module-ship` (Phase 6) own the
instructions. Each stage needs a different half of the knowledge base, and the
488-line monolith was resident for all of it. Handoff is deterministic via
`dforge_module_plan`'s `nextSkill`. The router directory still carries the
shared `references/` + `examples/` the MCP server serves as resources.

`scripts/install-skills.sh` installs all four (`--from-npm` to pull the
published package).

### Changed — internal

- Migrated from the deprecated `server.tool()` / `server.resource()` to
  `registerTool` / `registerResource`, adding titles and annotations
  (`readOnlyHint` on inspect/validate/action_check, `destructiveHint` on the
  delete/rename refactors and install, `openWorldHint` on pack/install).
- Tests: 80 → 161, including an end-to-end suite that drives a module through
  the real tool surface on a temp directory and asserts it validates clean. That
  suite is what caught the inspect key mismatch and the scaffolder's `{id}`.

## 0.1.12

> Release prerequisite: publish `@dforge-core/metadata@0.0.10` first (adds the
> `domains.schema.json` schema + the domain-backed column branch in
> `entity.schema.json`), then `pnpm install` + `sync-schemas` here so the
> vendored schemas match.

### Skill

- **Column domains** — new `references/column-domains.md`: a reusable field type
  (base datatype + control + shared option list) declared in `domains.json` and
  referenced from a column via a single `"domain": "module_cd.domain_cd"` key
  instead of restating the type. Covers the owned-field rules (restating a
  domain-owned field fails install), scalar-only constraint, cross-module
  dependency requirement, and the localize-once payoff. Added to the SKILL
  loading-policy table and cross-linked from `field-types.md`.
- **Document extraction / OCR** — new `references/document-extraction.md`: the
  `ocrExtract()` forms (v1 raw string, v2 inline `schema` + `{ mode: 'extract' }`,
  v2 `{ profile }`), the `logic/extraction_profiles.json` registry (profile
  lifecycle + `detect` rules), and the `detectDocument(rawText)` doc-type
  auto-detect built-in. The DSL reference (`dforge://docs/dsl`) gains an
  "External integration → Document extraction" section documenting both built-ins.
- **Dropdown / domain option localization** (`translations.md`): per-option labels
  are translatable (opt-in) under `entities.<e>.fields.<f>.options` (value-keyed,
  string shorthand or `{label,icon,color}` partial override — `value` never
  translated), and a column domain's label + shared option labels are translated
  once under a top-level `domains` section, inherited by every consuming column.
- **Formulas** (`formulas.md`) — corrected against the real parser and runtime,
  after a reported `F` column that rendered empty on every row with no error
  anywhere. The doc had documented functions the engine never implemented
  (`ISNULL`, `NULLIF`, `MOD`, `LTRIM`, `RTRIM`) — since the parser accepts any
  `NAME(...)` as a call, those installed cleanly and then rendered blank. They
  are implemented now, and an unknown function is rejected at module install.
  Also fixed: `==`, `%` and `"double-quoted strings"` are **parse errors**
  (four examples used them); `CONTAINS`/`STARTS_WITH`/`ENDS_WITH` are infix
  operators, not functions; and the documented `CASE` signature was actually
  `SWITCH`'s — `CASE([priority], 'high', 3, …)` returns `'high'` for every row,
  because the real `CASE` takes condition/result pairs. Adds the previously
  undocumented `LEFT`/`RIGHT`/`FROUND`/`MID`/`INDEX_OF`/`SPLIT` and the
  conversion functions, so the list now matches the engine exactly, plus notes
  on date comparison, 0-based string indexing, and out-of-domain math. Every
  function is now implemented client-side *and* SQL-side, so a column reads the
  same in a grid and in a report.

### Resources

- New `dforge://schema/domains` (JSON Schema for `domains.json`).
- New `dforge://reference/column-domains` and `dforge://reference/document-extraction`.

### Schema

- Re-vendored `entity.schema.json` — adds the "Domain-backed column" branch
  (`required: ["domain"]`, forbidding restatement of domain-owned fields) and the
  `domain` field property.
- Vendored `domains.schema.json` (new) from `@dforge-core/metadata@0.0.10`.

## 0.1.11

> Release prerequisite: publish `@dforge-core/metadata@0.0.9` first (adds the
> `avatar`/`markdown` field types to the runtime registry — until then the field
> tools reject them), then `pnpm install` + `sync-schemas` here.

### Skill

- **Action DSL: `select()` / `update()` / `delete()` documented.**
  `select('module.entity', {columns, filter, orderBy, limit, offset})` is the
  structured multi-row read: canonical `{c,o,v}`/`{g,i}` filter JSON (same
  operators as data views), one-hop nav paths `'ref.target as alias'` that emit
  LEFT JOINs, **fail-loud** semantics (unknown column/operator/nav path throws —
  unlike UI filters, which drop the condition), and no folder row-filter/column
  security (it hits the table directly; filter nav paths instead of `R`
  columns). `update()`/`delete()` take a scalar PK **or** a `{col: val}` object
  key (string ids coerced to the PK storage type; array and null keys rejected).
  `query()` is repositioned as the escape hatch (aggregates, multi-hop joins,
  CTEs, `FOR UPDATE`). New real example: `comm.dispatch_messages` (cron-scan
  `select()` + scalar-key `update()`). Also documents `exit(message?, level?)` —
  the DSL's early-return — and the rule to always qualify entity codes
  (`update('comm.message', …)`) (`action-dsl.md`, `jobs.md`, `SKILL.md`).
- **Formula date family completed + SQL-time parity** (`formulas.md`). Adds the
  missing `WEEKDAY`, `DATE`, and period-boundary functions (`STARTMONTH`,
  `ENDMONTH`, `STARTQUARTER`, `ENDQUARTER`, `STARTYEAR`, `ENDYEAR`,
  `STARTNEXTMONTH` — optional arg defaults to today) and corrects
  `DATEADD`/`DATEDIFF` signatures (string-literal units `'DAY'`/`'HOUR'`/
  `'MINUTE'`/`'SECOND'`/`'MONTH'`/`'YEAR'`; `DATEDIFF(d1, d2, unit)` = `d2 − d1`).
  The whole family now evaluates identically client-side and SQL-time (reports,
  filters, sorts) — the server SQL translator gained the full set, so
  `DATEDIFF([due_date], TODAY(), 'DAY')` no longer comes back NULL in reports.
- **Field types** (`field-types.md`): added `avatar` (initials circle +
  optional photo via `params.imageColumn`), `markdown` (Write/Preview editor,
  distinct from `richtext` WYSIWYG — the alias table previously mapped
  `markdown` → `richtext`, now wrong), and `list` (card-list rendering of a 1:N
  set, sibling of `grid`).

### Resources

- **`dforge://reference/dsl` (`resources/docs/dsl-reference.md`) caught up with the
  engine**: documents `select()`, `update()`, `delete()` (previously absent — the
  reference stopped at `query()`/`insert()`), plus `entityLink()`, the
  qualify-entity-codes rule, and scalar-vs-object key semantics.

### Schema

- **`entity.schema.json` re-vendored** (from `@dforge-core/metadata@0.0.9`):
  `fieldTypeCd` enum gains `avatar`, `markdown`, `list`; `refFilter` description
  now documents `@[field]` dynamic placeholders (resolved against the current
  record at option load; an unset placeholder drops the condition, and lookups
  re-resolve options on every open).

## 0.1.10

### Schema
- **`entity.schema.json`: `references` gains `onDelete` / `onUpdate`.** Both
  accept `cascade` | `setNull` | `restrict` | `noAction` (omitted = `noAction`,
  a plain FK). `setNull` requires a nullable FK column; `onUpdate` is a no-op for
  immutable `cuid` PKs but matters for entities keyed on a natural/mutable PK.
  The keys were already documented in the skill (0.1.6) but rejected by the
  vendored schema — `dforge_module_validate` now accepts them.
- **`triggers.schema.json`: clarified `async` semantics.** The description now
  spells out that `async: false` runs the action *synchronously inside the
  triggering transaction* (an `error()` rolls the whole mutation back and
  surfaces to the caller), while `async: true` commits first and only logs
  failures — so `async: false` actions must stay fast.

### Skill
- `dforge-mcp-author`: **corrected roll-up totals — use a Generated (`G`) column,
  not a Formula (`F`) column.** Previous guidance (0.1.x) told authors to put
  `SUM([set].[field])` in an `F` column; the formula runtime has no
  `SUM`/`COUNT`/`AVG` and its nav resolution only walks single-hop N:1
  references, so an `F` set-aggregate **silently renders empty** with no error.
  The correct shape is a `G` column with `dbDatatype` + `formula` (no `link` /
  `baseDatatypeCd`), which the installer maintains with a DB trigger on the child
  table — stored, so it is filterable and sortable. The pre-existing rule still
  holds: aggregate only a **physical** child column (`D`, or a same-row `G`);
  a virtual `F`/`R`/`S` child fails install with
  `db_error: column old.<field> does not exist`. Also documents the supported
  aggregates (`SUM`/`COUNT`/`AVG`/`MIN`/`MAX`), empty-set results (`SUM`/`COUNT`
  → `0`; `MIN`/`MAX`/`AVG` → `NULL`), the same-set restriction, and that
  `COUNT(*)` is rejected in favour of `COUNT([lines])`
  (`column-types.md`, `formulas.md`, `SKILL.md`, `validation-checklist.md`).

## 0.1.9

### Changed
- Bumped `@dforge-core/metadata` to `^0.0.8` (re-vendored schemas).

### Skill
- `dforge-mcp-author`: documentation updates to the action-DSL and field-type
  references (no tool/behavior changes).
  - **`getRecord` throws; `getRecordOrNull` is the nullable variant.** Corrected
    the docs: `getRecord(entityCd, key)` raises a localized "not found" error
    instead of returning `null`, so the old `if (rec == null)` guard was dead
    code — use `getRecordOrNull(entityCd, key)` when absence is an expected
    outcome (optional lookup, upsert probe). Also documents compound keys
    (`getRecord('gl.tag', { tag_group: 'REGION', tag_code: 'EU' })`), dot /
    `.get()` field access, and that the returned snapshot is **read-only**
    (`dsl-reference.md`, `action-dsl.md`).
  - **`file` / `image` columns are stored as `jsonb`, not `bytea`.** Despite the
    `binary` base datatype, the column holds a JSON metadata reference
    (`{ storagePath, fileName, … }`) while the bytes live in file storage — the
    field tools derive `jsonb`, so never set `dbDatatype: "bytea"`
    (`field-types.md`).

## 0.1.8

### Added
- **`dforge_module_validate` now flags a grid-style data view over an entity
  with no visible column.** Errors when a column-rendering view (grid, list,
  kanban, calendar, gallery, tree-grid, master-detail, or the default) draws an
  own-module entity that has no *visible scalar column* — a field whose `flags`
  include `V` and whose `columnType` isn't a set (`S`). Without one the view
  renders the runtime empty state *"No visible columns configured for this
  entity."* This mirrors the server's install-time `DataViewVisibleColumnValidator`,
  so authors catch it pre-flight instead of at pack/install. Column-agnostic view
  types (`diagram`, `matrix`, `library`) are exempt; cross-module entities are
  skipped; the check runs after trait expansion so a trait-contributed `V` field
  counts.

### Skill
- `dforge-mcp-author`: documented the **visible-column requirement** for
  column-rendering data views. `references/data-views.md` gains a "the entity
  needs a visible column" rule (visibility is entity-driven via the `V` flag, not
  the view's `columns` array) plus common-mistake bullets, and
  `references/validation-checklist.md` gains matching checklist/red-flag entries.

## 0.1.7

### Changed
- Bumped `@dforge-core/dforge-cli` to `^0.2.7`. Picks up the corrected module
  scaffolder (`buildTranslations` now emits the nested runtime format with the
  completeness-required `roles` block and opt-in constraint-message localization,
  replacing the non-functional flat shape) and the native CLI's install-time
  untranslated-constraint warning.

### Added
- **`dforge_module_validate` now flags untranslated check/unique constraint
  messages.** When the manifest declares `supportedLocales`, the validator
  warns (never errors) for every constraint that declares a `message` but has no
  `entities.<e>.constraints.<c>.message` override in a declared non-English
  locale file. This mirrors the server's install-time `UntranslatedConstraint`
  scan, so authors catch the gap pre-flight instead of at install. English
  locales and extension entities (`extends`) are skipped; the locale file is
  matched case-insensitively (`de-de.json` satisfies `de-DE`). Opt-in — modules
  without `supportedLocales` are not scanned.

### Skill
- `dforge-mcp-author`: documented **localizable constraint violation messages**.
  A constraint's `message` in the entity JSON is the base/fallback text; a
  per-locale override under `entities.<e>.constraints.<c>.message` in
  `translations/<locale>.json` localizes it (culture fallback: per-locale →
  base), surfacing identically on the client pre-save validator and the server
  DB-violation path. Localization is opt-in (warned, not completeness-enforced)
  (`translations.md`, `formulas.md`, `validation-checklist.md`,
  `resources/docs/conventions.md`).

## 0.1.6

### Skill
- `dforge-mcp-author`: documentation updates to the authoring references (no
  tool/behavior changes).
  - **`entityLink()` action-DSL built-in.** Documented
    `entityLink('entityCd', record, description?)` for populating an
    `entitylink` (jsonb) column from an action's `execute:` block — reads the
    record's PK columns and stores them as **strings** so snowflake/cuid ids
    (> 2^53) stay exact, with an optional display `description`
    (`action-dsl.md`, `field-types.md`).
  - **Referential actions on FK references.** Documented the optional
    `onDelete` / `onUpdate` keys on a `references` entry (`cascade`, `setNull`,
    `restrict`, `noAction`; omitted = `noAction`), including nullable-column
    requirements for `setNull`, the `cuid`-PK no-op note for `onUpdate`, and
    the self-healing drop/recreate-on-change behavior (`column-types.md`).
  - **Role labels are translated and completeness-enforced.** Corrected the
    docs: `security/roles.json` carries `description` + `rights` only (**no
    `label`** — `additionalProperties: false`); the localized role display name
    lives in the translation files as `roles.<code>.label`, module-qualified,
    and is required in **every** locale including the `en-US` base or install
    fails (`security.md`, `translations.md`, `SKILL.md`,
    `validation-checklist.md`).

## 0.1.5

### Changed
- Bumped `@dforge-core/metadata` to `^0.0.5`. The re-vendored `reports.schema.json`
  now **structurally validates** KPI and chart panel `config` (previously an
  unvalidated object, so `dforge_module_validate` only checked `vizType`):
  aggregation-vs-formula KPI metrics are mutually exclusive and non-empty; formula
  inputs and chart overlay `series` are shape-checked; charts require
  `chartType`/`categoryCol`/`valueCol`.

## 0.1.3

### Changed
- Bumped the `@dforge-core/metadata` dependency to `^0.0.4` so the publish-time
  schema vendoring (`prepublishOnly` → `vendor-schemas`) picks up the refreshed
  `reports.schema.json` (`vizType: "kpi"` + KPI formula / cross-source config).
  The vendored copy under `resources/schemas/` is regenerated on publish — it is
  not hand-edited.

### Added
- **Cross-source report metrics & charts (schema).** `reports.schema.json` now
  lists `kpi` as a `vizType` (was `metric`) and documents the two config shapes
  module authors can now write:
  - **Formula KPI metrics** — a metric can be `{ formula, inputs: [{ alias, column,
    agg, source? }], format? }` instead of a single `{ column, agg }`, for ratios /
    derived numbers / win-rate percentages. `format` Auto (omit `style`) inherits the
    first input column's own formatter.
  - **Cross-source inputs & overlay series** — a formula input (`inputs[].source`) or
    a chart overlay series (`config.series`, a single object or array of `{ source?,
    categoryCol, valueCol, agg, label? }`) can aggregate over a **sibling dataset** by
    its code (omit = the panel's own). Chart overlays share one category axis
    (outer-joined; bar fills 0, line/area gaps with null).

### Skill
- `dforge-mcp-author`: **reconciled `references/reports.md` to the real report
  format.** Corrected long-standing drift — `layout` is `{ panels: [...] }` (not a
  bare array); chart panels are `vizType: "chart"` with the kind in
  `config.chartType` (not `vizType: "bar"`); datasets use `datasetType` + nested
  `query.entityCd`/`columns` (not top-level `entityCode`/`groupBy`/`aggregations`,
  which don't exist — aggregation is viz-side); SP datasets use `spCd` (+ multi-set
  via `parentDatasetCd`/`parentRef`), not `sp`/`spCursor`; KPI is
  `config.metrics: [...]` (not `{ valueCol, format }`). Added the formula-KPI,
  cross-dataset-KPI, and chart-overlay sections.

## 0.1.2

### Fixed
- **Windows CLI resolution & argument quoting (`native-shell`).** The PATH
  fallback now routes a bare command name through `cmd.exe` so `PATHEXT`
  resolves the `dforge-cli.cmd` shim that `npm install -g` drops on PATH —
  previously `spawnSync` without a shell matched only an exact file and
  `ENOENT`'d. Arguments are now quoted before the shell sees them (`shell:true`
  performs no escaping), so a path with spaces no longer splits into multiple
  args and a metacharacter (`&`, `|`, `>`, …) can't inject a second command;
  `quoteWinArg` follows the `CommandLineToArgvW` rules. Spawn logic is
  centralized in a single `spawnCli` helper shared by `run()` and
  `installModule()`, with coverage in `test/native-shell.test.ts`.

### Changed
- **`dforge_module_install` always returns raw CLI output.** The tool now
  surfaces the raw CLI output, `exitCode`, and `command` on every call so the
  agent can read a server-side validation failure and fix-and-retry instead of
  getting a swallowed error.
- **`dforge_module_pack` description.** Clarified that it uses the bundled
  `dforge-cli` package, then the PATH fallback, then the `DFORGE_CLI_BINARY`
  override (was "Requires the dforge-cli native binary on PATH").

### Added
- **Matrix data-view support.** Data-view guidance and schemas document matrix
  views with `rangeControl` and per-column select values, alongside the
  register/budgeting examples.

### Skill
- `dforge-mcp-author`: reworked the Phase 6 flow into an explicit
  **validate → pack → install → fix** retry loop (SKILL.md,
  `validation-checklist.md`, `docs/creating-modules.md`), and refreshed the
  module naming conventions in the manifest schema.

## 0.1.0-rc.13

Single source of truth: the authoring tools now validate against
`@dforge-core/metadata` — the same registry/schema package the dForge app, SDK,
and VS Code extension use.

### Added
- **`dforge_dbml_import` — DBML front-end (was a stub).** Parses the common DBML
  subset (Table blocks, typed columns with `[settings]`, inline `[ref: > t.c]`
  and top-level `Ref:` lines) into the table-spec and runs the import core. Drops
  the source PK column (the identity trait provides `{entity}_id`) and remaps FK
  targets to it. Both import tools accept a `module` identity for **greenfield**
  imports (no manifest yet).
- **Spreadsheet (.xlsx) import.** A binary `.xlsx` can't be read directly, so the
  package ships a **pure-stdlib Python extractor** (`dforge://script/xlsx-to-model`,
  no `pip install`) that decodes sheets → headers + sample rows as JSON. The skill
  (`dforge://reference/excel-import`, wired into the Phase 1 on-ramp) drives it:
  run the extractor, build a table-spec from the model, call `dforge_module_import`.
  `.csv` is read directly (plain text).
- **`dforge_module_import` — table-spec → entities (import core).** Takes a
  normalized spec (tables → columns → relationships) and generates entities:
  each column's `fieldTypeCd` is inferred from an explicit code, a source SQL
  type, sample values, and name heuristics (email/phone/url/currency), validated
  against the metadata registry with `dbDatatype` derived; every relationship
  becomes the FK+Reference two-column pair. The shared transformer that DBML/SQL,
  Excel/CSV, and hand-authored front-ends feed (Excel front-end is next). Output
  passes `dforge_module_validate` clean.
- **`dforge_entity_rename` / `dforge_entity_delete` — refactor-safe entity ops.**
  Rename cascades the identity PK (`{old}_id → {new}_id`) and repoints every
  reference (other entities' `link.entity`/`references`, view `entityCode`, role
  rights keys, action entity, folder bindings, seed `entityCode` + PK keys);
  delete drops the entity + its seed + manifest entry + role key + folder
  binding + view sources. Both move/remove files via a new `deletes[]` field on
  the tool response (apply `files` AND `deletes`); surfaces unhandled surfaces
  (reports, translations, menus, DSL, dangling cross-entity FKs) as warnings.
- **`dforge_entity_field_rename` — refactor-safe field rename.** Renames a field
  and propagates the new name to everything that referenced it in one call: the
  paired Reference column's `link.thisKey` + `references` block, same-entity
  formula columns (`[old]` → `[new]`), data view columns and `order` arrays,
  seed-data records, and OTHER entities' FKs targeting it (`link.otherKey` /
  `references.to.field`). Wired into the backtrack protocol ("rename, don't
  remove+add"); pair with `dforge_module_validate` to confirm nothing dangles.
- **`dforge_module_validate` — offline pre-flight cross-reference check.** Loads
  the whole module and catches the errors that previously only surfaced at
  pack/install: dangling FK/reference targets, a missing hidden-FK column, view
  `dataSources`/columns and menu `dataViewCode`s and role rights pointing at
  entities/fields/actions/reports that don't exist, and entities with no Select
  grant. Returns errors + warnings in `_validate.json`. Wired into the skill as
  the first Phase 6 gate (run it and fix every error before packing).
- **Field-type & column-type validation.** `dforge_entity_field_add` /
  `dforge_entity_field_modify` and `dforge_setting_add` reject an unknown
  `fieldTypeCd` (with a "did you mean" hint — e.g. `integer` → `number`,
  `reference` → `lookup`) and an unknown `columnType`. Previously any string
  passed.
- **`dbDatatype` auto-derivation.** When a field omits `dbDatatype`, it's
  derived from `fieldTypeCd` (currency → `numeric(18,2)`, text → `varchar`;
  reference/formula columns get none). An explicit value is never overridden.
- **Full entity trait set.** `dforge_entity_add` / `dforge_module_create`
  accept the complete, metadata-validated trait list — identity, audit,
  audit-full, soft-delete, sorting, postable, accumulation, ledger, period —
  instead of only the two scaffolder presets. Codes expand server-side at
  install.
- **Test harness.** Added `vitest` (`pnpm test`) with coverage for the new
  validation, `dbDatatype` derivation, and the trait flow.

### Changed
- **`dforge_entity_field_remove` now cascade-cleans.** It removes the field and
  the paired Reference (when you remove its hidden FK), the `references` entry,
  view columns + `order`, and seed-data keys — and warns about formula /
  cross-entity dependents instead of leaving them dangling. (Moved into
  `src/tools/refactor.ts` alongside the rename ops.)
- **Schemas sourced from `@dforge-core/metadata`, cross-platform.** A new Node
  script (`scripts/vendor-schemas.cjs`, runnable via `pnpm sync-schemas`) copies
  the JSON schemas from the installed metadata package — works on Windows, and
  runs automatically in `prepublishOnly` so every publish regenerates them from
  the pinned metadata version (no silent drift). `vendor-resources.sh` is now a
  Unix wrapper that delegates schemas to that script. The public
  `resources/schemas/*` surface (MCP resources + jsdelivr) is unchanged.
- **`vendor-resources.sh` reference sync is opt-in.** The conventions doc and
  skill reference pull from `dForge-core` now runs only with `VENDOR_REFS=1`;
  the default run is schemas-only and needs no `dForge-core` checkout. This
  prevents clobbering the in-repo skill references, which are ahead of core.
- **Dependencies.** Added `@dforge-core/metadata ^0.0.2` (bundled into the
  single-file `dist/server.js` via tsup). Bumped `@dforge-core/dforge-cli`
  `^0.1.2` → `^0.2.2` (builder API unchanged; `buildFolders` flat-root output
  verified).

### Skill
- `dforge-mcp-author`: `field-types.md` + `SKILL.md` now tell the agent to
  **omit `dbDatatype` on plain data columns** (it's derived), keeping the
  explicit-value guidance only for FK columns (`cuid`) and size/precision
  overrides — so the derivation is actually used, not bypassed.

### Fixed
- **Phase 0 scaffold gate no longer greps Markdown.** `dforge_module_plan`
  validate now writes a machine-readable `docs/phase.json` marker, and the gate
  (`dforge_module_create` + the plan `check`) **parse** it instead of searching
  `VALIDATION.md` for a `readyToScaffold: true` substring — so reformatting /
  casing / duplicate text in the human report can't fool the gate. Falls back to
  the legacy substring for modules validated before the marker existed.
- **Field rename now updates *every* formula** that references the field, not
  just the first — replaced a reused global `RegExp` (`.test()` carries
  `lastIndex` across calls) with literal bracket-token string ops.
- **Validator no longer rubber-stamps cross-module typos.** A dotted entity ref
  (`crm.product`) is validated against the manifest's declared `dependencies`
  (or this module's own code); an undeclared/typo'd module is now an error
  instead of being accepted. **Role-rights** entity keys use the same resolver,
  so grants on a **system entity** (`user`, `document`, …) or a declared
  cross-module entity no longer false-error, while unknown ones still do.
- **xlsx extractor ignores styled-but-empty rows when sampling.** A bordered/
  formatted cell with no value no longer counts as data, so placeholder rows
  can't exhaust the row sample before the real data is reached. Headers-only
  (structure-only) sheets are supported too — they yield `rows: []`.
- **xlsx extractor is memory-bounded with no value loss.** Worksheets stream
  (capped sample), and the shared-string table is read in a second pass that
  loads **only the indices the sampled cells reference** — so a huge workbook
  never loads the whole table, and there's no cap that could silently return a
  raw index instead of the real string.
- **`module pack` tarball-path resolution is robust.** It collects every
  `*.dforge` candidate from stdout (quoted/spaced paths and Windows separators
  included), **normalizes wrapping punctuation** (quotes, parens, trailing
  commas), and picks the one that **actually exists on disk** — pack just wrote
  it — via a single `stat` per path instead of trusting a fragile regex token.

### Notes
- Earlier `0.1.0-rc.*` releases predate this changelog.
