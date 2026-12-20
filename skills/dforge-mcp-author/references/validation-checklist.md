# Validation Checklist

Run through this checklist **before** declaring a module complete. Always start with `dforge_module_validate` when the MCP server is connected; if you are outside MCP, use the current CLI equivalent: `dforge-cli module validate <moduleDir>`.

## Top install-blockers (scan first)

These five have each caused a real install failure. Check them before the section-by-section pass:

- [ ] **DSL dates** — `execute:` blocks use lowercase `now()`, never `TODAY()`/`NOW()` (formula-only; otherwise install fails `'TODAY' is not defined`)
- [ ] **Roll-up totals** — a sum over a child set is a Generated (`G`) column with `SUM([set].[field])` (`dbDatatype` + `formula`, no `link`/`baseDatatypeCd`), **not** a Formula (`F`) column (an `F` set-aggregate silently renders empty). The aggregated child column must be physical (`D` or same-row `G`) — never a virtual `F`/`R`/`S` child (otherwise `db_error: column old.<field> does not exist`)
- [ ] **Rights keys** — actions/reports/stored procedures use a **colon** (`action:x`, `report:x`, `sp:x`); `folder:<code>` names a folder of the module (module code for the root, `<module>_<child>` below) and takes `E`; a role everyone holds is `grantedTo: "everyone"` with at least one `folder:` key (never `members`), and only such a role needs one; no `roles` map in `folders.json`; entities bare or cross-module-dotted; deny by omitting the key, never `""`
- [ ] **Manifest** — no `translations` key (auto-discovered; non-English locales go in `supportedLocales`)
- [ ] **Column defaults** — set via `formula` / `numberSequence` / DSL, never a `defaultValue` key on an entity field
- [ ] **Seed + traits** — seeded `audit-full` entities set `created_by`/`last_updated_by: 0` (System user) in every record (or use `audit` / don't seed them); otherwise install fails on the missing user columns

## Manifest

- [ ] `manifest.json` exists at the module root
- [ ] `packageFormat` is set (usually `1`)
- [ ] `moduleId` is a valid UUID and unique (not copied from another module)
- [ ] `code` is lowercase, snake_case, letters+digits+underscores only
- [ ] `version` is valid semver
- [ ] `dbSchemaVersion` is valid semver
- [ ] `displayName` and `description` are present
- [ ] `dependencies` lists only modules the module really uses; do not list `admin` or `metadata` unless a feature needs a minimum version of them (the `dforge_module_create` rule)
- [ ] Every `entities` entry points to a file that exists
- [ ] Every other content pointer (`dataViews`, `menus`, `security`, etc.) points to existing files

## Entities

For each entity:

- [ ] Has `description`, `dbObject`, `toString`
- [ ] Has `traits: ["identity", "audit"]` (or a justified exception)
- [ ] `toString` template uses only column names that exist on the entity
- [ ] Every column has `fieldTypeCd` (except for formula columns which use `baseDatatypeCd` + `columnType: "F"`)
- [ ] Every `fieldTypeCd` value is from the official catalog (see `field-types.md`)
- [ ] Every column has `flags` (valid letters: V, I, E, M, H only — no U, S, or P; see `flags.md` for meanings)
- [ ] Every column has `orderNum`
- [ ] Every column has `description`

### FK+Reference pattern

- [ ] Every reference column (`columnType: "R"`) has a paired hidden FK column
- [ ] The hidden FK column has `flags: "E"` — `"EM"` only if the relation is required (not `V`, not `I`)
- [ ] The reference column has `flags` **matching the FK** (`"VE"` / `"VEM"`), `fieldTypeCd: "lookup"`, and a `link` object
- [ ] No field declares `M` together with `"isNullable": true` — that combination fails the pack
- [ ] `link.entity` points to an entity that exists (in this module or a dependency)
- [ ] `link.thisKey` matches the FK column name on this entity
- [ ] `link.otherKey` matches the PK column name on the target entity
- [ ] The entity's `references` block declares the FK constraint

### Formula columns

- [ ] `columnType: "F"`
- [ ] Has `baseDatatypeCd` (required)
- [ ] Has `formula`
- [ ] Uses only known formula functions (see `formulas.md`)
- [ ] Does NOT have `dbDatatype` (formula columns are virtual)
- [ ] Flags is usually `"V"` (read-only)

### Field rules (`params.fieldOptions`)

- [ ] `foreColor` / `backColor` / `canEdit` each parse as a formula (not-equal is `!=`, never `<>`) and call only known functions — a column's rule and a column domain's rule alike (`dforge_module_validate`, pack and install refuse the rest)
- [ ] `$value` appears only inside a field rule, where it stands for the column itself; anywhere else it is a parse error

### Set columns

- [ ] `columnType: "S"`
- [ ] `fieldTypeCd: "grid"` (or another set renderer)
- [ ] Has `link` with `entity`, `thisKey`, `otherKey`
- [ ] `link.otherKey` points to a real FK column on the target entity

## Data views

- [ ] Every data view has `label` and `dataSources` (`viewType` is optional — omit for grid; it defaults to `grid` at runtime)
- [ ] `dataSources` is an array, not an object
- [ ] Each source has `entityCode` and `columns`
- [ ] `entityCode` points to an entity that exists
- [ ] Column codes in `columns` all exist on the entity
- [ ] No `columns` entry is a **set** (`columnType: "S"`) — a 1:N collection has no per-row value to put in a column; show it on the record card instead. **Rejected at validate/pack**
- [ ] No `columns` entry is a **dotted navigation path** (`owner.email`, `account.company_name`) — a view's column list is matched against the entity's own columns, so a dotted entry resolves to nothing. Add a Reference (`R`) or Formula (`F`) column to the entity and list that. **Rejected at validate/pack**
- [ ] A listed column does **not** need `V` in its flags — the renderer promotes anything the list names (that is how trait-contributed `created_by_user`, flagged `I`, appears). Listing a non-`V` column is valid intent, not a mistake
- [ ] The rendered entity has **at least one visible scalar column** (a field with `V` in `flags`, `columnType` not `S`) — a grid/list/kanban/etc. view over an entity whose fields are all hidden (or only sets) is **rejected** at validate/pack and would render "No visible columns configured for this entity." `diagram`/`matrix`/`library` are exempt
- [ ] If set, `viewType` is from the supported list (`grid`, `list`, `kanban`, `calendar`, `gallery`, `tree-grid`, `diagram`, `master-detail`, `library`, `matrix`)
- [ ] A `matrix` view has a `viewConfig` with `rowAxis`, `colAxis`, and `cell` (cell `entity` matches the primary `dataSources` entity; `rowKey`/`colKey` are real cell columns)
- [ ] A `grid`/`list` view's `groupByField` and every `groupByOptions` entry is a dropdown, flags, reference or user column; `groupByOptions` includes `groupByField`; `collapsedGroups` has a valid `groupByField` and, for a dropdown, lists only its option values. **Rejected at validate/install**
- [ ] Sort uses the view-def-root `order` key — a `string[]` like `["-created_date", "name"]` (leading `-` = descending), NOT `sort` / `[{column_cd, direction}]` (that object shape belongs to queries & reports, not data views)

## Menus

- [ ] Menus are **nested dictionaries** with `children`, NOT arrays
- [ ] Every node has `label`
- [ ] Leaf items have `itemType` (`V`, `R`, `D`, or `A`)
- [ ] Folder nodes do **not** have `itemType`
- [ ] Leaf items with `itemType: "V"` have `dataViewCode` (NOT `viewCode`)
- [ ] Every `dataViewCode` points to a data view that exists
- [ ] Every `reportCode` points to a report that exists
- [ ] `orderNum` is set on each node for deterministic ordering

## Reports (`ui/reports.json`)

- [ ] Params are declared in the report-level `parameters` block, or under `datasets.<cd>.params` — a param several datasets use belongs at report level (the installer merges both; report level wins on a collision)
- [ ] Params use `required` (not `isRequired`), and a lookup nests its binding as `params: { link: { entity } }` (not a top-level `link`)
- [ ] No param declares both `fieldTypeCd` and `domain`
- [ ] `layout` is an object (`{ "panels": [...] }`), and the chart kind is `config.chartType` with `vizType: "chart"`
- [ ] Record-report attachments (`entities`): every mapped param code is declared at report level or on a dataset; every source column is the PK, a reference (`R`) column, or a bounded scalar; cross-module `entityCd` is qualified and its module is a declared dependency
- [ ] A module with attachments declares `"metadata": ">=1.5.0"`
- [ ] No `check_…` / `calculate_…` action exists that a record report should be

## Security

- [ ] `security/roles.json` exists (at least one role)
- [ ] Every entity view (`views.<v>.columns` on an entity) lists the entity's **primary key**, names only real columns, and has at least one column — each of these fails the install
- [ ] Every `viewName` in `ui/folders.json` is either `"default"` (= no view) or a view that entity actually declares — an unresolved name fails the install rather than falling back
- [ ] Every role has `description` and `rights` (both required; no `label` field in `roles.json` — the `roles.schema.json` sets `additionalProperties: false`, so any extra field including `label` is rejected here). `description` is the English display-name fallback; **localized role labels live in the translation files** (`roles.<code>.label`) and are completeness-enforced — see Translations below.
- [ ] The field name is `rights`, NOT `entityRights`
- [ ] Rights strings use only valid letters: `SIUDC` for entities, `E` for actions/reports/folders
- [ ] Entity codes in `rights` all reference real entities (in this module or dependencies)
- [ ] At least one role has `SIUDC` on every entity (typically an admin role)

## Actions

For each action:

- [ ] Registered in `ui/actions.json` with `label`, `script`, `executionMode`, `entityCode`
- [ ] DSL file exists at `logic/actions/<script>.dsl`, where `<script>` is the bare filename in the action's `script` field (no path, no `.dsl` extension)
- [ ] DSL file has an `execute:` block; `params:` and `canExecute:` are optional (write `canExecute:` whenever the action starts from a status, `canExecute: false` for job-only actions)
- [ ] `canExecute:` is a valid formula expression
- [ ] `canExecute:` uses only constructs the server can evaluate — fields,
      literals, comparisons, arithmetic, `IN`, formula functions, a bare boolean
      field. `$[setting]` reads, `SUM` / `COUNT` / `AVG` and unknown function
      names are **refused at install**. `[ref].[col]` works on the
      server but the client throws and **enables** the button: denormalise it
      into a column, and count with a `G` column
- [ ] Anything that MUST hold is also checked in `execute:` with `error()` — a
      `canExecute` alone is never the authoritative guard
- [ ] `execute:` uses only documented built-in functions
- [ ] Referenced entities exist
- [ ] Referenced parameters are declared in `params:`

## Function libraries (`logic/functions/*.dsl`)

- [ ] Only top-level `function` declarations and `var` / `let` / `const`; no other top-level statement
- [ ] No `[field]`, `[ref].[target]`, `params[...]`, `old[...]`, and no `[name]` standing alone (use `Array.of(name)`); values come in as arguments
- [ ] No name that is a built-in, a JS global, `schema` or starts with `__`; each name declared once across the libraries
- [ ] No action keeps a local copy of a library function
- [ ] Every imported function is listed under `"functions"` in `deps/<module>.json`, exists as a top-level function in the provider, and is called as `<module_with_underscores>.fn()`
- [ ] A `ref` to another module in `params:` uses the module code (`ref cdy-hr.department`) and the module is a declared dependency

## Settings

- [ ] `settings.json` exists if the module has any settings
- [ ] Every setting has `fieldTypeCd`
- [ ] Every setting has a `defaultValue` (or is explicitly nullable) — note the field is `defaultValue`, not `default`
- [ ] Field types used are from the supported subset (no `lookup`, no `grid`)

## Seed data

- [ ] Seed files are in `seed-data/` with numbered prefixes (`01-`, `02-`, …)
- [ ] Seed files are ordered by FK dependency (parents before children)
- [ ] Seeded `audit-full` entities supply `created_by`/`last_updated_by` — `audit-full` adds these as required (cuid, NOT NULL) columns. Either set both to the System user `0` in every seed record, switch the entity to `audit`, or don't seed it. (The `audit` timestamps need no value — they default to `NOW()`.)
- [ ] Each seed file has `entityCode` and `records`
- [ ] Every record has explicit values for NOT NULL columns
- [ ] PKs are explicit **numeric integers** (e.g. 1001, 1002 — NOT UUID strings, `cuid` is int8)

## Translations

- [ ] **No** `translations/en.json` / `en-*.json` — install skips them. English is each definition's own short label (entity/field/role/setting `description`, view/menu/action/report `label`)
- [ ] Each `translations/<locale>.json` (one per `supportedLocales` entry) has an `entities` section with `label`, `desc`, and `fields` for every entity
- [ ] Every view, action, report, setting and register that has a description has a non-empty `desc` in each locale file — a missing one shows English, an empty one shows nothing; pack and validate warn, install does not (core #1832)
- [ ] Each `supportedLocales` entry has `translations/README.<locale>.md` (a warning, not an error, when missing)
- [ ] Every field (including trait-provided: `created_date`, `last_updated`, etc.) has a `label`
- [ ] Has `views` section with labels for every data view
- [ ] Has `menus` section matching the `ui/menus.json` structure
- [ ] Has `actions` section with labels for every action
- [ ] Has `roles` section with a `label` for **every** role in `security/roles.json` (completeness-enforced — a missing role label fails install; keys are the module-qualified role codes, e.g. `crm.admin`)
- [ ] (Optional) Constraint messages localized under `entities.<e>.constraints.<c>.message` — opt-in; a missing override for a declared `supportedLocales` entry warns (surfaced by `dforge_module_validate` and at install) but does not fail install
- [ ] Has `settings` section with labels for every setting (if settings exist)
- [ ] Has `folders` section with label for the root folder
- [ ] Manifest `supportedLocales` lists every non-English locale that has a `translations/<locale>.json` file (English is not listed)

## Versioning

- [ ] `version` in manifest is bumped from previous release (or `"0.1.0"` for new modules)
- [ ] `dbSchemaVersion` is bumped if any DB schema changed (new entity, new column, changed type)
- [ ] `dbSchemaVersion` is NOT bumped if only views/menus/actions/translations changed

## Cross-entity consistency

- [ ] No column / action param / report param restates a type or option list that exists elsewhere in the module — every repeat is a `domain` (grep for duplicate `params.options` value sets and `options=` lists).
- [ ] Every menu item's `dataViewCode` has a matching entry in `ui/data_views.json`
- [ ] Every data view's `entityCode` has a matching entity in the module (or a dependency)
- [ ] Every role's `rights` object codes match real entities/actions/reports
- [ ] Every action's `entityCode` matches a real entity
- [ ] Every FK constraint in `references` blocks matches a real target entity

## After validation

- [ ] Run `dforge_module_validate` and fix every `error` in `files["_validate.json"]`
- [ ] Run `dforge_module_pack` to build the `.dforge` file — it should succeed
- [ ] Run `dforge_module_install` against a real test tenant — this is the full server-side validator
- [ ] If `dforge_module_install` returns `ok: false`, read the returned `output`, fix the module defect it reports, then repeat validate → pack → install
- [ ] Stop and ask the user only for environment/tooling failures: missing CLI, missing/expired token, unreachable tenant/API, permissions, or a path outside the workspace

## Red flags during review

If you see any of these, stop and investigate:

- An entity with no `traits` and no explicit PK column
- A reference column without a paired FK column (or vice versa)
- A column with `fieldTypeCd: "integer"` / `"datePicker"` / `"money"` / `"autocomplete"` / `"boolean"` (wrong names)
- Flags containing `U`, `S`, or `P` (not valid flag letters)
- Menus with `children: [...]` (array, not dict)
- Roles with `entityRights` (wrong key)
- Data views with root-level `entityCode` (should be inside `dataSources`)
- A grid/list/kanban/etc. view over an entity with no field flagged `V` (or only set columns visible) — rejected at validate/pack
- Formula columns without `baseDatatypeCd`
- DSL actions with JavaScript/Python syntax
- Seed data files without numbered prefixes
- Seed data using `"entity"` instead of `"entityCode"` (silent failure — installer reads empty entity code)
- Seed data PKs as UUID strings instead of numeric integers
- Duplicate column codes in the same entity
- `orderNum` missing or duplicated across columns

## When the checklist passes

Tell the user what you built, summarize the entity model (e.g. "7 entities: contact, account, opportunity with its line items, quote with lines, activity, product"), list the data views and actions, describe the security roles, and run the Phase 6 install loop. The module is not complete until `dforge_module_install` succeeds against a real tenant.
