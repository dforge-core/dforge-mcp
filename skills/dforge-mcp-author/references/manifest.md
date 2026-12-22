# Module Manifest Reference

Every dForge module has a `manifest.json` at its root. This file declares the module's identity, version, dependencies, and the list of files that make up the package.

## Minimal example

```json
{
    "packageFormat": 1,
    "moduleId": "10000000-0000-0000-0000-000000000001",
    "code": "my_module",
    "version": "0.1.0",
    "dbSchemaVersion": "0.0.1",
    "displayName": "My Module",
    "description": "A module that does a thing.",
    "author": { "name": "Your Name" },
    "license": "MIT",
    "category": "other",
    "tags": ["tag1", "tag2"],
    "icon": "bi-box",
    "dependencies": {},
    "created": "2026-04-08",
    "updated": "2026-04-08",
    "entities": {
        "my_entity": "./entities/my_entity.json"
    }
}
```

## Required fields

| Field | Type | Description |
|---|---|---|
| `packageFormat` | number | Package format version. Always `1` for now. |
| `moduleId` | UUID | Globally unique module identifier. Generate a fresh UUID for new modules; never reuse. |
| `code` | string | Short identifier, lowercase, letters+digits+underscores. **Becomes the DB schema name.** Cannot be changed after install. |
| `version` | semver | Module version. Bump on every release. |
| `dbSchemaVersion` | semver | Schema version. Bump when the DB schema changes (column add/remove, new entity, etc.). |
| `displayName` | string | Human-readable name shown in the UI and marketplace. |
| `description` | string | What the module does. A paragraph or more is fine. The marketplace card shows it cut at the last whole sentence within 1000 characters. When the package has no README.md, the module page shows the whole text. |

## Optional but recommended

| Field | Type | Description |
|---|---|---|
| `shortDescription` | string | The marketplace card text (at most 1000 characters). Use it when the cut `description` reads badly on the card. Publishing refuses a longer one. When it is set, the module page shows the full `description`, or README.md if the package has one. |
| `author` | object | `{name, email?, url?}` |
| `license` | string | SPDX identifier (e.g. `"MIT"`, `"Apache-2.0"`) |
| `category` | string | Marketplace category slug (e.g. `"sales"`, `"hr"`, `"other"`) |
| `tags` | string[] | Search tags |
| `icon` | string | Bootstrap icon name (e.g. `"bi-briefcase"`) or similar |
| `dependencies` | object | Map of `module_code → semver range`. Each entry also requires a `deps/<module_code>.json` contract — see [Dependencies](#dependencies). |
| `created`, `updated` | ISO date | Timestamps |

> **Schema discrepancy (unresolved).** The vendored `resources/schemas/manifest.schema.json` has `additionalProperties: false` and lists NEITHER `shortDescription` NOR `security`; the same holds for most content declarations below except `entities` (`dataViews`, `menus`, `actions`, `reports`, `settings`, `seedData`, ...). This page and the platform's publishing notes document both, so the schema looks stale or the keys are accepted only by a newer platform. `dforge_module_validate` reports schema findings as warnings, so expect a warning for these keys; keep them only when the target platform supports them, and ask the platform owners which is authoritative. `dforge-cli module validate/pack` do not run schema validation, so they will not catch it either way.

Both texts come from the package and are refreshed on every publish. To change a catalog description, edit the manifest and publish a new version. The developer metadata PATCH refuses `shortDescription` with a 400. A module published before this change keeps its old card text until its next version is published.

## Content declarations

The manifest lists every file in the package by logical key. The installer reads each path relative to the manifest.

| Key | Type | Shape |
|---|---|---|
| `entities` | object | `{ "entity_code": "./entities/entity.json" }` |
| `entityViews` | object | `{ "view_name": "./ui/entity_views/view.json" }` (optional) |
| `dataViews` | string | path to `./ui/data_views.json` (or object with per-view files) |
| `menus` | string | path to `./ui/menus.json` |
| `actions` | object | Actions defined in `./ui/actions.json`, DSL in `./logic/actions/*.dsl` |
| `reports` | object | `{ "report_code": "./ui/reports/report.json" }` |
| `settings` | string | path to `./settings.json` |
| `security` | object | `{ "roles": "./security/roles.json", "folders": "./ui/folders.json" }` |
| `seedData` | array | List of paths to seed files, in install order |
| `supportedLocales` | string[] | IETF locale tags that the module ships translations for, e.g. `["de-DE", "uk-UA"]`. Files are **auto-discovered** at `./translations/{locale}.json` — there is no per-file manifest entry. English (`en`/`en-*`) is the default and must not be listed. Each locale should also ship `translations/README.<locale>.md`; without it pack and validate warn and readers of that language get the English README. |
| `webhooks` | string | path to `./webhooks.json` |
| `secrets` | object | `{ "<code>": { "label", "description"? } }`: the secrets the module's code reads. See **Declaring secrets** below. |
| `features` | string[] | Opt-in platform behaviours this package was authored for, e.g. `["report-security"]`. Absent/empty = the pre-feature behaviour. See **Feature opt-ins** below. |

### Default dashboard (`ui/dashboards.json`)

A module may ship the dashboard its root folder opens with. There is no manifest key: the file is read from `ui/dashboards.json`. Schema: `dashboards.schema.json`.

```json
{ "parts": [ { "type": "kpi", "x": 0, "y": 0, "w": 3, "h": 2, "config": { "entityCd": "crm.opportunity", "query": { }, "metrics": [ ] } } ] }
```

- At most 10 tiles on a 12-column grid (a row is 80px). Tiles must not overlap, `x + w` must be ≤ 12, `h` ≤ 24 and `y + h` ≤ 240 (ten tiles of the greatest height, stacked). A `null` tile is refused; `"parts": null` counts as empty.
- `type` is `kpi`, `chart`, `pivot`, `markdown` or `section-header`. A data tile (`kpi`, `chart`, `pivot`) carries `entityCd` and the `query.run` body in `config`, plus its viz config: `metrics` for a KPI, `chartType` / `categoryCol` / `valueCol` / `agg` for a chart, a report pivot config for a pivot.
- A KPI metric's `label` and a chart's `title` are a string or a language map (`{ "en": "Open Pipeline", "de": "Offene Pipeline" }`). A header left out, or a language the map does not name, is generated from metadata in the user's language.
- Install replaces the module's default tiles and never touches a user's own copy. A bridge module has no folder, so it ships none.
- A markdown tile's `body` and a section-header's `title`, `subtitle` and `icon` are strings. A language map there (as a KPI label may be) is refused, naming the tile; before core #1821 it installed and the module folder opened as a 500.
- `dforge_module_validate`, pack and install apply the same rules to the file (core #1825): tile count, type, grid bounds, overlap, `config` shape and the text values above. A dashboard needs the module's root folder, so a module with neither `ui/folders.json` nor menus is refused.
- A data tile's entity, and the columns its query names, are not checked at pack. The entity is resolved at install against the tenant, so a wrong `entityCd` is refused only then; run the module test against demo data for the columns.

## Declaring secrets

A module whose code reads a secret (`getSecret('x')`, a webhook's `secretCd`, `fetchMail({ secret: 'x' })`) lists it under `secrets`. The admin Secrets page shows each as a slot to fill, and again under every module that imports this one's functions (`deps/<module>.json` `"functions"`).

```json
"secrets": { "anthropic_api_key": { "label": "Anthropic API key", "description": "Used by the summarise action." } }
```

- Codes match `^[a-z][a-z0-9_]{0,62}$`. Labels translate under `"secrets": { "<code>": { "label", "desc" } }` in `translations/<locale>.json`.
- **Once the key is present**, a fixed-string reference to an undeclared code fails `dforge_module_validate`, pack and install, and `secret.set` refuses a code not listed. A name built at run time cannot be checked, so declare every value it can take.
- Without the key nothing is checked (the old behaviour); `{}` declares that the module reads none.
- An admin may give a secret a value per folder; `getSecret()` takes the nearest folder value, then the module-wide one, as settings do.

## Feature opt-ins

`dependencies` answers "does the platform have this?". `features` answers "should this behaviour apply to **my** module?".

They exist for opposite failure modes. A dependency is a hard gate — the module will not install without it. A feature is the reverse: the platform already has the behaviour, but switching it on for every installed module at once would break every package written before it existed. So it stays off per module until the author asks for it.

```json
"features": ["report-security"]
```

| Feature | Effect |
|---|---|
| `report-security` | This module's reports require the `E` right on their security object — checked when running or opening a report and when reading or changing its saved presets and panel layouts. Without it, a report is reachable by anyone who can read the underlying data; the `report:` right then decides only whether a report attached to an entity is listed in a record's report menu. |

**Adopting one is two releases, in order:**

1. Add `"report:<report_code>": "E"` to every role in `security/roles.json` that should reach each report. Bump `version`, install.
2. Add `"features": ["report-security"]`. Bump `version` again, install.

Do it in the other order and every report in the module denies for every role until the grants land. Both steps need a version bump — a same-version install is skipped, so the tenant would keep the old manifest.

**Rules:**

- Unknown names are **rejected** at package load, not ignored. A misspelled `report-securty` would otherwise leave the old behaviour in place while the manifest claims the protection is on.
- Casing and surrounding whitespace are normalised; the canonical spelling is lowercase.
- Removing a feature genuinely removes it on the next install — an opt-in is a migration window, not a one-way door.
- Installing against an older platform that predates the feature is safe: unknown manifest keys are ignored there, so the module runs the old behaviour.

## Dependencies

Dependencies are a map of module codes to semver ranges. The installer checks that all listed dependencies are installed with compatible versions before installing your module.

```json
"dependencies": {
    "fin": ">=0.1.0 <0.2.0"
}
```

**Declare a dependency only on a module you actually consume something from** — an entity you reference with a link column, extend, grant rights on, or read in a view, report, formula or action. Every entry you write here obliges you to write a matching `deps/<module>.json` contract (below), so a speculative dependency is not free.

**Do not depend on `admin`.** It — like `metadata`, `workspace` and `sys-billing` — is a system module, provisioned into every tenant before any other module installs. Depending on it buys nothing. The one legitimate reason to name a system module is to require a **minimum platform version** for a feature you use, e.g. `"metadata": ">=1.5.0"` for record-report attachments. Its contract names the entity the feature introduced, or declares `"entities": {}` when the feature introduced none (`"admin": ">=1.21.0"` for upgrade migrations).

**For bridge modules** (`crm-fin`, `wms-fin`, etc.), depend on both sides:

```json
"dependencies": {
    "crm": ">=0.1.0",
    "fin": ">=0.1.0"
}
```

### Dependency contracts (`deps/<module>.json`)

Every entry in `dependencies` needs a contract file at `deps/<module_code>.json` declaring what this module consumes from that dependency. `dforge_module_validate`, `dforge_module_pack` and the installer all fail without it. `dforge_dependency_add` writes both files for you.

```json
{
    "module": "fin",
    "version": ">=0.1.0 <0.2.0",
    "entities": {
        "invoice": {
            "pk": "invoice_id",
            "use": ["ref:my_entity.invoice"],
            "columns": {
                "invoice_no": { "type": "varchar", "use": ["formula:my_entity.invoice_label"] }
            }
        }
    }
}
```

- `version` must be the same range as the manifest's dependency entry.
- `entities` needs at least one entry, except against a system module (where `{}` is a pure platform-version gate) or a contract that imports only `functions` or `snippets`. Each entry needs a `pk` and a non-empty `use`.
- `columns` is optional — omit it when you touch no specific column of that entity. Declare only real storage columns you read, write or join on, at their **storage class** (`int8`, `varchar`, `numeric`, `bool`, `date`, `timestamptz`, …; a `cuid` PK is `int8`). Never declare a virtual column (`R`/`S`/`F`) or a column your own extension adds.
- `use` tokens are `<kind>:<symbol>` where kind is `ref`, `extends`, `formula`, `action`, `view`, `report`, `print` or `role`. `extends` must be fully qualified: `extends:parties.party`.

- `functions` (optional) lists the library functions of that dependency you call: `"functions": ["roleOf"]`, called as `<module_with_underscores>.roleOf()`. Install checks each is a top-level function of the installed provider's libraries. A contract that imports only functions may declare `"entities": {}`. See *Function libraries* in `action-dsl.md`.
- `snippets` (optional) lists the print snippets of that dependency your templates include: `"snippets": ["money_uk"]` for `{% include 'common-words.money_uk' %}` (core #1627). Every include of another module's snippet — in a template or a snippet, either quote — needs the module as a dependency and the snippet listed here; validate and pack refuse it otherwise, and install refuses a listed snippet the installed provider does not ship. Codes have no `.`, no spaces, and are listed once. Your own module's snippets need no entry. Only a literal name is checked, so an include built at run time is not seen. A contract that imports only snippets may declare `"entities": {}`.
- `logic/functions/*.dsl` (function libraries) is detected by presence. No `manifest.json` key declares it, and `actions` does not list it.

Full schema: `dforge://schema/deps`.

## Extension entities

Modules can extend entities owned by other modules. Declare these in `entities` with dotted keys:

```json
"entities": {
    "my_extra_entity": "./entities/my_extra_entity.json",
    "fin.invoice": "./entities/fin.invoice.json"  // extends fin's invoice
}
```

The extension file has `"extends": "fin.invoice"` inside. See MODULE_CONVENTIONS.md for details.

An entity alias (`"aliasOf": "common_act"` plus a `filter`, see `dforge://reference/aliases`) is listed here under its own code like any entity: `"work_executed_act_out": "./entities/work_executed_act_out.json"`.

## What NOT to put in the manifest

- **Do not** add a `translations` key (e.g. `"translations": { "en-US": "..." }`). There is **no** such manifest field — translation files are auto-discovered at `./translations/{locale}.json`, and non-English locales are declared in `supportedLocales` (English is never listed). The manifest schema is `additionalProperties: false`, so a stray `translations` key fails install.
- **Do not** put entity definitions inline. Always reference external files.
- **Do not** list sample or test files — only content that ships with the module.
- **Do not** include `system: true` unless this is a dForge platform module (`admin`, `metadata`, `workspace`). Regular modules omit it (defaults to `false`).
- **Do not** hardcode absolute paths. Everything is relative to the manifest.

## Versioning notes

- Bump `version` on every release (bug fix, feature add, etc.).
- Bump `dbSchemaVersion` **only** when the DB schema changes. If you added an action but no new columns, `version` goes up but `dbSchemaVersion` stays the same.
- The installer uses `dbSchemaVersion` to decide whether to apply schema changes. Upgrade **data** scripts under `migrations/` are keyed by `version` instead — see below.

## Upgrade migrations (`migrations/`)

A table or column change needs no script: the installer generates the DDL. A script is for the DATA a new version reshapes — filling a new column from an old one, moving rows to a new table, dropping a table the new version no longer declares (the platform never drops one on its own).

```
migrations/
└── 0.11.0.sql      # runs on an upgrade from below 0.11.0 to 0.11.0 or later
```

- **Name** — the module `version` the file upgrades to, `MAJOR.MINOR.PATCH.sql`. Keyed by `version`, not `dbSchemaVersion`. A misnamed file, or one newer than the manifest `version`, fails the package at load.
- **When** — on an upgrade only: every file above the installed version and no higher than the package's, in ascending order. A fresh install or a same-version reinstall runs none.
- **Where** — inside the install transaction, after the new tables and columns exist and before `NOT NULL` is applied or a register's `totals` cache is rebuilt. It runs **before the upgrade registers folders, roles and actions**, so a script cannot read a row of those that the new version adds. A table the new version removed is still there to read. A failing script rolls the upgrade back and the module stays on the old version; refuse unconvertible data with `RAISE EXCEPTION '…'`, which the operator sees.
- **Ids** — `"dForge".next_id()` mints a row id in SQL. Declare `"admin": ">=1.21.0"` in `dependencies`; that is also what guarantees a platform that runs migrations.
- **A removed field keeps its column and data**, so a migration can still read it (the install makes the column nullable, drops its check constraints and lists it as an orphan column; `module drop-orphans` removes it later). Converting a typed column to a `G` roll-up *in place* does the opposite: the install overwrites every stored value with the recomputed one **before** the migration runs, so the figure the customer was shown is gone. To keep it, add the roll-up as a NEW column and drop the old field from the manifest.
- **Locks** — a script writing a posted document or its register journal wraps the writes in `SELECT set_config('registry.posting', 'true', true);` … `'false'`, so the post locks stand aside. Period locks do not; reopen a closed period and close it again.
- A `kind: "pack"` module cannot carry migrations.

Reference: `modules/gl/migrations/0.11.0.sql` in dForge-core.
