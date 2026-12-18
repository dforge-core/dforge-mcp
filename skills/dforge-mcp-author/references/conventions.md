# Module Conventions Reference

Rules that apply across the entire module package. Violating these produces technically-valid but non-idiomatic modules, and in several cases breaks the installer.

## Naming

| Thing | Convention | Example |
|---|---|---|
| Module `code` | lowercase, letters/digits/underscore | `crm`, `my_module`, `wms_fin` |
| Entity keys / `dbObject` | `snake_case`, singular | `contact`, `opportunity_line` |
| Column codes | `snake_case` | `first_name`, `account_id` |
| Data view codes | `snake_case` | `contact_list`, `deal_kanban` |
| Report codes | `snake_case` | `sales_pipeline` |
| Action codes | `snake_case` | `change_stage`, `send_welcome` |
| Menu codes | `snake_case` | `sales`, `pipeline` |
| Role codes | `snake_case`, domain-specific | `sales_rep`, `sales_admin` |
| Setting codes | `snake_case` | `vat_rate`, `invoice_prefix` |
| Trait names | lowercase single word | `identity`, `audit` |
| Seed data files | numbered prefix | `01-countries.json`, `02-currencies.json` |
| Action DSL files | `<action_code>.dsl` | `change_stage.dsl` |
| Reference keys | `FK_<FromEntity>_<Purpose>` | `FK_Contact_Account` |

Everything is **case-sensitive**. Don't mix snake_case and camelCase.

## File layout

Standard module directory structure:

```
my_module/
├── manifest.json
├── README.md                    # storefront page: what it is and why (no lists of entities/actions/roles: the Features tab generates them)
├── changelog/
│   └── <version>.md             # release notes of that version, shown on the Changelog tab
├── CHANGELOG.md                 # version history
├── MODULE-INFO.md               # user-facing intro (shown in module picker)
├── entities/
│   └── <entity>.json
├── logic/
│   └── actions/
│       └── <action>.dsl
├── ui/
│   ├── data_views.json
│   ├── menus.json
│   ├── actions.json
│   ├── folders.json
│   └── reports.json
├── security/
│   └── roles.json
├── settings.json
├── seed-data/
│   ├── 01-<first>.json
│   └── 02-<second>.json
├── translations/
│   ├── de-DE.json              # IETF tags, one file per non-English locale
│   └── README.de-DE.md         # the README in that language (warning when missing)
├── print_templates/
│   └── <template>.scriban
├── migrations/                  # upgrade data scripts, <version>.sql
├── files/                       # static assets
└── webhooks.json                # optional
```

Only include what your module actually uses — not every module needs `print_templates/` or `webhooks.json`.

## The FK+Reference pattern (again, because it's critical)

**Every reference to another entity is two columns**:

1. Hidden FK column with `flags: "E"` — `"EM"` when the relation is genuinely required — and `dbDatatype` matching the target PK type
2. Visible Reference column with `columnType: "R"`, `fieldTypeCd: "lookup"`, `flags: "VE"` / `"VEM"` **matching the FK**, and a `link` object pointing at the target

`M` resolves to `isNullable: false` at install, so it is what makes the FK column `NOT NULL` — keep the two halves in step. `dforge_entity_reference_add({ required })` emits both correctly.

Plus the actual FK constraint declared in the entity's `references` block.

See `column-types.md` for the full example.

## Bridge modules

When two core modules need to integrate (e.g. CRM and Finance), create a **bridge module**:

- Name it with a hyphen: `crm-fin`, `wms-fin`, `crm-pricing`
- Depends on **both** core modules
- Owns the integration: extension entities, cross-module actions, cross-module data views
- Core modules stay independent and don't know about each other

Extension entities in a bridge module have `"extends": "fin.invoice"` at the top. Physical columns in the extension go into a 1:1 ext table.

An extension file may also declare `reactions` on its host's entity, calling the bridge's own `logic/functions` library: `crm-pricing` prices a quote line as it is edited. The host columns a rule names go in `deps/<host>.json` as `reaction:<code>`. See `dforge://reference/reactions`.

## One table, several kinds of document

Acts in/out, receipts/issues, sales/purchase invoices in one table: one entity plus an **alias** per kind (`aliasOf` + `filter`), not copies of the entity and not data views alone. See `dforge://reference/aliases`.

## Seed data ordering

Seed files run in numeric prefix order. Put entities with FK dependencies **after** their targets:

```
seed-data/
├── 01-currencies.json          # no FKs, insert first
├── 02-countries.json           # references currency
├── 03-regions.json             # references country
└── 04-offices.json             # references region
```

Each seed file has two top-level keys: `"entityCode"` (NOT `"entity"`) and `"records"` (array). **Using `"entity"` instead of `"entityCode"` is a silent failure** — the installer reads an empty entity code and the INSERT fails.

Use explicit **numeric** PKs in seed data so cross-file references work. The `identity` trait creates `cuid` columns which are `int8` (bigint) — **NOT UUIDs**. Use simple integers like `1001`, `1002`:

```json
{
    "entityCode": "country",
    "records": [
        { "country_id": 1001, "code": "US", "name": "United States" },
        { "country_id": 1002, "code": "DE", "name": "Germany" }
    ]
}
```

**Common mistake**: using UUID strings like `"10000000-0000-0000-0000-000000000001"` — **wrong**. The `cuid` datatype is a numeric `int8`, not a UUID string. Seed data PKs must be numbers. Use a numbering scheme that avoids collisions (e.g. 1001-1099 for countries, 2001-2099 for regions, etc.).

**Seed data is re-applied on every install.** Reinstalling writes the seed rows back over rows a user changed and brings back rows a user deleted. Seed only reference data the module owns outright; a table users or a migration fill must not be seeded, or each install undoes their work.

**Seed data and settings ship in the package.** Both go into the `.dforge` file and the marketplace listing. Put only fictional or public reference data there — never a real company name, tax id, address or brand.

## Demo data

Sample records live in `demo-data/`, not `seed-data/`. `seed-data/` holds reference tables every install needs; `demo-data/` is loaded only on request, so a workspace for real work does not start full of fake customers and invoices.

- **Same file shape as seed data** (`entityCode` + `records`, numbered prefixes for FK order, explicit primary keys), and the same schema.
- **Loaded on request:** `dforge-cli module install … --with-demo-data`, the "Install demo data" checkbox in the install dialogs, or `dforge-cli data demo add` on an installed module. A module's dependencies' demo data loads first. Rows already there are left alone, so repeating is safe.
- **Workspace type gates it:** a `production` workspace refuses demo data; `staging` or an unset type needs confirmation (`--yes`).
- **A value can be a formula**, evaluated once at insert: `{ "$f": "DATEADD(TODAY(), -80, 'DAY')" }`. `[column]` reads another column of the same row, and `@name` reads a variable. `TODAY()`, `DATEADD`, `YEAR`, `FORMAT` and `CONCAT` exist. Relative dates keep a scenario intact whatever the install date.
- **`repeat`** builds several rows from one template, with `@m` in formulas.
- **`demo-data/vars.json`** declares the variables: a flat `{ "name": value }` map, where a value is a literal or `{ "$f": "formula" }` and may read other variables. It is not a data file; the loader skips it, and each module has its own.
- **References by text:** a reference column may name its target by its `toString` text instead of a numeric key; no match, or two, is an error.
- **Not re-evaluated:** a formula runs at insert; an upgrade never recomputes it.

Depth: the platform changelog entry "Demo data: its own folder, formulas, and a checkbox at install".

**`demo-data/` inserts rows; it does not post them.** For an accounting or stock module the demo must show posted documents — balances, postings, a closed month — so a demo built only from files shows documents and empty registers. Load such a demo through the API instead: insert the documents, then run the module's own actions (post, import, close) on them, waiting for a background action by its record's state flag. Make it idempotent (fixed `DEMO-` codes, skip what exists) so it can run again.

## README

The marketplace page has three tabs: **Details** (your `README.md`), **Features** (generated from the module: entities with fields, views, reports, print forms, actions grouped by entity with their description and icon, roles, settings; labels follow the reader's language from `translations/`) and **Changelog** (`changelog/<version>.md` of each published version). So keep the README short and do not list entities, actions or roles in it. To mark something important use a GitHub-style callout: `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]` or `> [!CAUTION]`. Diagrams in `assets/` are referenced relative to the package root.

`README.md` is the English module page. For each locale in `supportedLocales`, add `translations/README.<locale>.md` (`translations/README.uk-UA.md`): the marketplace, dforge.io and the installed module's own pages (its folder page and Administration → Modules) show it to a reader of that language and fall back to `README.md` otherwise. A module installed before core #1773 shows its translated README after a reinstall or an upgrade. A declared locale without one is a **warning** at `module pack` and `module validate`, never an error. Image paths stay relative to the package root in every language (`assets/x.svg`), so one set of pictures serves them all. `shortDescription` is not translated.

`module pack` draws the data model from the entity definitions into the package as `assets/data-model.svg` (none for a single-entity module; a module that ships its own file keeps it). Show it with `![Data model](assets/data-model.svg)`. The file exists only in the package, so the link resolves on the marketplace and in the app, not in a repo view. `dforge-cli module diagram <path> [--out file.svg]` writes the same SVG without packing.

## Translations

Translation files live in `translations/` and are named after the **IETF locale tag** (`de-DE.json`, `uk-UA.json`, etc.). Filenames are auto-discovered; declare which ones you ship in `manifest.supportedLocales`. English is the default — labels and descriptions live in entity/view JSON, so **don't** create `en.json` or `en-US.json` (they're skipped by the installer).

```json
// translations/de-DE.json
{
    "contact": "Kontakt",
    "account": "Kunde",
    "contact_list.label": "Alle Kontakte"
}
```

Missing keys fall back to the English value declared in the source JSON.

## Versioning — always bump before packaging

The manifest has **two version numbers** that must be managed:

| Field | When to bump | Example |
|---|---|---|
| `version` | **Every release** — any change at all (bug fix, feature, schema change) | `0.1.0` → `0.2.0` |
| `dbSchemaVersion` | **Only when the DB schema changes** — new entity, new column, removed column, changed type, new constraint, new index | `0.0.1` → `0.0.2` |

Both use **semver** (`MAJOR.MINOR.PATCH`).

**Rules**:

- If you added an action but no new columns → bump `version` only, keep `dbSchemaVersion`.
- If you added a new entity or column → bump both `version` and `dbSchemaVersion`.
- If you changed a view or menu → bump `version` only.
- If you changed translations only → bump `version` only.
- The installer uses `dbSchemaVersion` to decide whether to apply schema changes. Wrong version = skipped DDL.
- Data a new version reshapes (backfill, move rows, drop a table it no longer declares) goes in `migrations/<version>.sql`, named by `version`, run once on an upgrade from below it. See `manifest.md` § Upgrade migrations.
- **Never ship a package without bumping at least `version`** from the previous release. A re-install of the same version is **skipped and reported as a success** (`isEmpty: true`; only the server log says so), so a smoke test then runs against the old code. Bump the version, or pass `--force` while developing.
- For brand-new modules, start at `version: "0.1.0"` and `dbSchemaVersion: "0.0.1"`.

## `orderNum` — always set it

On every column, data view, menu item, setting, and action that appears in a list. Without `orderNum`, UI ordering is undefined. Use widely-spaced values (10, 20, 30, 40) so you can insert between them later.

## Consistency across the module

- All timestamps use the same trait (`audit`)
- All primary keys use the same trait (`identity`) with consistent PK type (`cuid`)
- All entities have `toString`
- All views use `dataSources` array
- All roles use `rights`
- All menus use nested dicts + `dataViewCode`
- All actions have `canExecute:` (even if it's just `true`)

## Do not invent

- Do not invent field types (`rating`, `geolocation`, `signature`) — not in the catalog
- Do not invent column types beyond `D` / `R` / `S` / `F`
- Do not invent role rights letters beyond `SIUDC` + `E`
- Do not invent view types beyond the registered ones
- Do not invent menu item types beyond `V` / `R` / `D` / `A`
- Do not invent DSL functions
- Do not invent formula functions

If you genuinely need something new, **say so** and ask the user how to work around it with existing primitives.

## Reference

This file summarises the key conventions. If you need to verify a pattern not covered here, ask the user or check the reference modules in the `examples/` directory.
