# Data Views Reference

Data views define how users see and interact with entity data. One entity can have many data views (grid, kanban, gallery, tree-grid, list, calendar, matrix, card).

Lives in: `ui/data_views.json`

> **Not to be confused with entity views.** An *entity view* (`views` on an entity file) is column-level **security** — which columns a folder may see at all — and is what `folders.json`'s `viewName` binds. A *data view* is a presentation of an entity, referenced by a menu's `dataViewCode`. See `security.md` → Column-level security.

## Structure

```json
{
    "contact_list": {
        "label": "All Contacts",
        "description": "Primary list of contacts",
        "viewType": "grid",
        "icon": "bi-people",
        "dataSources": [{
            "entityCode": "contact",
            "label": "Contacts",
            "columns": [
                { "column_cd": "first_name", "width": 150 },
                { "column_cd": "last_name",  "width": 150 },
                { "column_cd": "email",      "width": 220 },
                { "column_cd": "phone",      "width": 130 },
                { "column_cd": "account",    "width": 200 }
            ],
            "filter": null
        }],
        "order": ["last_name"]
    }
}
```

## Critical rule — `dataSources` array

**Always** put `entityCode`, `columns`, and per-source `filter` inside a `dataSources` array. Never at the root. The view-level `order` and `filter` sit at the view-def root, alongside `viewType`.

```json
// WRONG — will fail validation
{
    "contact_list": {
        "label": "Contacts",
        "viewType": "grid",
        "entityCode": "contact",        // WRONG — should be inside dataSources
        "columns": [ /* ... */ ]        // WRONG — should be inside dataSources
    }
}

// RIGHT
{
    "contact_list": {
        "label": "Contacts",
        "viewType": "grid",
        "dataSources": [{
            "entityCode": "contact",
            "columns": [ /* ... */ ]
        }]
    }
}
```

## Critical rule — the view needs something to draw

A grid-style view resolves its columns one of two ways, and **one of them has to produce a renderable scalar column** — anything that isn't a set (`columnType: "S"`, a 1:N collection with no per-row value):

1. **The source names its own columns.** `dataSources[].columns` wins outright — see [the section below](#the-columns-array-is-authoritative). Flags don't enter into it, so this route works even when every field on the entity is internal.
2. **It doesn't, and the entity's `V` flags decide.** With no `columns` array the view falls back to the entity's **visible scalar columns** — fields whose `flags` include `V` and whose `columnType` isn't `S`.

With neither, the view renders the runtime empty state *"No visible columns configured for this entity."* — a broken screen the user only hits when they open the menu item. `dforge_module_validate` / `dforge_module_pack` **reject** that before install.

```jsonc
// WRONG — grid falls back to flags, and no field has "V"
"fields": {
    "code": { "fieldTypeCd": "text", "flags": "EM" },   // E=editable, M=… but no V
    "lines": { "columnType": "S", "flags": "VEM" }        // visible, but a SET — doesn't count for a grid
}
// RIGHT (route 2) — at least one visible scalar field
"fields": {
    "code": { "fieldTypeCd": "text", "flags": "VEM" }     // V present, not a set → satisfies the grid
}
// ALSO RIGHT (route 1) — the entity's fields stay internal, the view says what it shows
"dataSources": [
    { "entityCode": "audit_log", "columns": ["created_date", "created_by_user"] }
]
```

Practical guidance: reach for route 2. Flags are what every other surface reads — the card, the Fields popover, quick-add — so an entity whose real business fields are invisible is usually a mistake, even when one view papers over it. Route 1 is for columns that are *deliberately* internal, audit columns above all.

This applies to every column-rendering view type (grid, list, kanban, calendar, gallery, tree-grid, master-detail, and the default). The column-agnostic types — `diagram`, `matrix`, `library` — draw from `viewConfig`/relationships instead, so they're **exempt** from this rule.

## The `columns` array is authoritative

A column you name in `dataSources[].columns` renders **even if its flags omit `V`**. The list is your statement of what this view shows, so it wins over the entity's default visibility — that's how the internal (`flags: "I"`) columns the `audit` / `audit-full` traits contribute get onto a grid:

```jsonc
{
    "entityCode": "trip",
    "columns": ["trip_number", "status", "created_by_user"]   // renders Created By, read-only
}
```

A promoted column stays **read-only** unless its flags also carry `E`, and it shows up in the Fields popover like any other column.

What `columns` can't do — each fails `dforge_module_validate` / `dforge_module_pack`, instead of dropping silently:

| Entry | Why it's rejected |
|-------|-------------------|
| A code the entity doesn't define | Nothing to render — usually a typo (`avatar` for `avatar_image`) |
| A set column (`columnType: "S"`) | A 1:N collection has no per-row value for a column |
| A nav path (`account.company_name`) | The list takes plain column codes — add a Reference (`R`) or Formula (`F`) column to the entity and list that |

The `matrix` / `diagram` / `library` types are exempt here too: their `columns` entry feeds axes and config, not a header row.

See [flags.md](flags.md) for the flag string, [column-types.md](column-types.md) for `columnType` (`R`/`S`/`F`).

## View types

| `viewType` | Description | `viewConfig` | When to use |
|---|---|---|---|
| `grid` | Spreadsheet-style table with sortable columns | `groupByField`, `groupByOptions`, `collapsedGroups` (all optional) | Default for most entities; bulk data |
| `list` | Compact list view | `groupByField`, `groupByOptions`, `collapsedGroups`, `inlineAdd`, `levels` (all optional) | Mobile-friendly, card-sized items |
| `kanban` | Columns grouped by a status field | `groupByField` | Workflow entities with stages (deals, tickets) |
| `gallery` | Image-forward card grid | — | Image-heavy entities (products, real estate) |
| `tree-grid` | Hierarchical grid with expand/collapse | `parentField` (the self-referencing FK column), `labelField`, `iconField` | Tree structures (folders, categories, org charts) |
| `checklist` | Rows with a done circle, the title and aligned columns; ticking the circle saves at once | `doneField` (an editable `todo` yes/no column, or a dropdown with `doneValue` and optional `undoneValue`), `titleField`, `groupByField`, `groupByOptions`, `collapsedGroups`, `inlineAdd`, `startEditing` | Task and step lists |
| `calendar` | Calendar display of date-based records | `dateField`, `titleField` | Schedules, due dates, events |
| `matrix` | Pivot grid: `rowAxis` × `colAxis`, one value-source record per cell | `rowAxis`, `colAxis`, `cell` | Cross-tab data: P&L (accounts × periods), timesheets (tasks × days), budgets (categories × months) |
| `card` | Single-record detail view | — | Record detail pages (implicit — every entity has one) |

A set column on a record card can also be shown as a checklist: declare `fieldTypeCd: "checklist"` on the set column, or choose it per card in `ui/card_layouts.json` with `sets.<column>` = `{"viewType": "checklist", "options": {"doneField", "titleField", "listColumns", "columnWidths"}}`. The switch is offered only when the set's entity has an editable yes/no column with `params.todo: true`; a status that should follow from ticking it is a trigger (core #1572).

## View config (`viewConfig`)

Some view types need additional configuration via the `viewConfig` property:

### Kanban

```json
{
    "opportunities_kanban": {
        "viewType": "kanban",
        "label": "Sales Pipeline",
        "dataSources": [{
            "entityCode": "opportunity",
            "columns": ["opportunity_name", "account", "total_amount", "owner_id"]
        }],
        "viewConfig": {
            "groupByField": "stage"
        }
    }
}
```

`groupByField` — the dropdown/status column to group cards by. Each distinct value becomes a kanban column.

### Grid and list grouping

A `grid` or `list` view can ship a default grouping. Rows split under a header per value (colour or icon, label, count),
and a header click folds its group away. Every key is optional; without them the view is ungrouped.

```json
{
    "tickets_grid": {
        "viewType": "grid",
        "label": "Tickets",
        "dataSources": [{
            "entityCode": "ticket",
            "columns": ["subject", "status", "priority", "assignee_id"]
        }],
        "viewConfig": {
            "groupByField": "status",
            "groupByOptions": ["status", "priority", "assignee_id"],
            "collapsedGroups": ["closed"]
        }
    }
}
```

- `groupByField`: the column the rows are grouped by. It must be a dropdown, flags, reference (`columnType: "R"`) or
  `user` column.
- `groupByOptions`: the columns the Group menu offers. Each follows the same rule, and the list must include
  `groupByField`. Leave it out to offer every groupable column.
- `collapsedGroups`: values of `groupByField` whose groups start folded. It needs a valid `groupByField`, and for a
  dropdown each entry must be one of its option values.
- `inlineAdd` (`list` only): an add row in each group, or at the top when ungrouped.
- `startEditing` (`checklist` only): the view opens in edit mode, where cells and title are changed in place and Save writes them.

The install refuses a view that breaks these rules, and `dforge_module_validate` reports it first. The default is a
single level. A user can stack more levels (priority, then status) from the gear menu; that choice lives in their
session, not in the module. A grouped grid loads up to 2,000 rows instead of paging and warns past that. Needs platform
1.28.11.

### Color rules (`colorRules`)

A `grid` or `list` view can paint records that match a condition. Each rule is a `when` filter (the same `{c,o,v}` /
`{g,i}` shape as the view's `filter`) plus `bg` and/or `fg`:

```json
"viewConfig": {
    "colorRules": [
        { "when": { "c": "status", "o": "eq", "v": "overdue" }, "bg": "#f8d7da", "wholeRow": true },
        { "when": { "c": "priority", "o": "eq", "v": "high" }, "fg": "#b02a37" }
    ]
}
```

- Later rules override earlier ones, and the colors follow the record as it is edited.
- `wholeRow: true` paints the whole row. Without it, a grid paints the cells of the columns `when` reads, and a list
  paints the inline fields of those columns (a list row itself is painted only by a `wholeRow` rule). Rows of a child
  level (another entity) get no color.
- A user can add their own rules from the gear menu (**Colors**); they apply after the view's and are kept in that
  browser per view and folder.
- The condition is read as the server reads a filter: an empty value matches no comparison, a reference compares its
  FK, `mask` is a case-sensitive `LIKE`.
- Pack and install refuse a column the entity does not define, an operator the server cannot translate, a rule with no
  `when` or with neither `bg` nor `fg`, and `colorRules` on any view type other than `grid` or `list` (core #1752).
  `dforge_module_validate` reports it first.

### Calendar

```json
{
    "invoices_calendar": {
        "viewType": "calendar",
        "label": "Invoice Calendar",
        "dataSources": [{
            "entityCode": "invoice",
            "columns": ["invoice_number", "customer", "total_amount", "due_date"]
        }],
        "viewConfig": {
            "dateField": "due_date",
            "titleField": "invoice_number"
        }
    }
}
```

- `dateField` — the date column that determines where records appear on the calendar
- `titleField` — the column whose value is shown as the calendar event title

### Matrix

A pivot grid. The view's primary `dataSources` entity is the **cell** entity (one record per row×column intersection). `viewConfig` declares the two axes and how the cell record maps onto them.

```json
{
    "income_statement_matrix": {
        "viewType": "matrix",
        "label": "Income Statement (Matrix)",
        "dataSources": [{
            "entityCode": "balance_register",
            "columns": ["account_id", "period_key", "pl_amount"]
        }],
        "viewConfig": {
            "rowAxis": {
                "kind": "dataset",
                "entity": "account",
                "labelField": "account_name",
                "filter": { "c": "statement", "o": "eq", "v": "IncomeStatement" },
                "sort": [{ "col": "account_code", "dir": "asc" }]
            },
            "colAxis": {
                "kind": "dataset",
                "entity": "accounting_period",
                "labelField": "description",
                "lockedField": "closed",
                "hideEmpty": true,
                "sort": [{ "col": "period_key", "dir": "asc" }]
            },
            "cell": {
                "entity": "balance_register",
                "rowKey": "account_id",
                "colKey": "period_key",
                "fields": ["pl_amount"],
                "editable": false,
                "drill": true
            }
        }
    }
}
```

**`rowAxis` / `colAxis`** — what the rows and columns are. Three `kind`s:

- `"dataset"` — axis values are an entity's records. `entity` + `labelField` required; optional `keyField` (defaults to the axis entity PK — what the cell's `rowKey`/`colKey` matches), `lockedField` (boolean column → that axis value's cells are read-only), `filter` (same `{c,o,v}` grammar as everywhere — scopes which axis records load), `hideEmpty` (**column axis only** — drop columns with no cell record in any row, e.g. periods with no postings; ignored if it would blank the whole grid), `rangeControl` (**column axis only** — show a From/To range control so the user can narrow the visible columns to a span; persists in view options; composes with `hideEmpty`), `sort` (`[{ col, dir }]`).
- `"dropdown"` — axis values are a dropdown/flags column's options. `kind` + `column` (an `"entity.column"` reference); optional `values` (`[...]` of option value codes — a subset + order of columns, chosen the way kanban lanes are; omit to show every option in field order). Codes line up by construction.
- `"date"` — generated date window, **column axis only** (not valid on `rowAxis`). `kind` + `grain` + `window`, the pair being one of `day`/`week`, `month`/`year`, `quarter`/`year`, `year`/`years`; any other pair is refused at pack and install, naming the view. Months, quarters and years need no entity of periods: a record is shown in the column of its period, a new cell inserts the period's first day, and a cell holding several records shows the sum of each summable field and a count, read-only (core #1570).

> **The matrix is source-agnostic.** A matrix is just config over generic entities: point the cell at *any* dated/keyed entity that fits your model — a pre-aggregated registry (e.g. `gl.balance_register`, fast but period-grained), raw dated movements (any-grain, heavier), or your own table. `gl` is a regular, replaceable module, not a platform requirement; nothing about the matrix knows or needs "gl". Choosing a pre-aggregated source vs raw rows (and the grain) is a per-view config decision, with the usual perf-vs-flexibility trade.

**`cell`** — the value-source record at each intersection. `entity` (must match the primary dataSource), `rowKey` / `colKey` (cell columns matching the row/column axis keys), `fields` (cell columns rendered in each cell). Optional: `cardinality: "one"` (v1 default), `editable`, `drill` (read-only cells become clickable → open the cell record and its child sets), `seedFromRow` (`{ cellField: rowAxisField }` copied into new cell records on insert), `seedCurrentUser` (cell fields set to the current user id on insert).

## Columns

Each column is either a simple string or an object:

```json
"columns": [
    "first_name",                                // just column code, default width
    { "column_cd": "email", "width": 220 },      // with width override
    { "column_cd": "account", "width": 200, "visible": true }
]
```

A query column (`columnType: "Q"`) is a list the record reads, not a value: a view that lists one is refused at validate/pack. It shows on the record's card instead (column-types.md § Query columns).

## Filters

Filters use dForge's canonical JSON filter format — see [filters.md](filters.md) for the full grammar. Keys are `c` (column), `o` (operator), `v` (value) for conditions, and `g` (group operator), `i` (items) for groups.

Single condition:

```json
"filter": { "c": "status", "o": "=", "v": "active" }
```

Group:

```json
"filter": {
    "g": "and",
    "i": [
        { "c": "status", "o": "=", "v": "active" },
        { "c": "created_date", "o": ">", "v": "2026-01-01" }
    ]
}
```

Do **not** use `op`/`args`/`column`/`value` — that format is rejected.

## Starting state of a new record (`newRecord`)

> **Draft, pending dForge-core#1934.** Do not use until core accepts it; the MCP schema lists it so the shape can be reviewed.

When one entity is shown as several kinds of document (same table, a `doc_kind` dropdown, one data view per kind, each filtered on it), **+ New** from a view opens a record with the kind empty. `newRecord` says what a record created from this view starts with:

```json
"act_work_out": {
    "dataSources": [{ "entityCode": "common_act",
        "filter": { "c": "doc_kind", "o": "=", "v": "WorkExecutedActOut" } }],
    "newRecord": {
        "fromFilter": true,
        "defaults": { "direction": "Out", "act_type": "Work" }
    }
}
```

- `fromFilter: true` copies the view filter's equality conditions (`=`, or `in` with one value, top level or in an `and` group) into the new record, the way a folder's `quickAdd` does. `or` groups, `!=`, ranges and `like` seed nothing.
- `defaults` is a field-code → value map for fields the filter does not pin. It wins over `fromFilter` and over the field's own default.
- A default does not know which view the user came from, and a save trigger runs after the form is filled in, so `newRecord` is the only place the kind can be known when the form opens.
- **Open, to settle against core before release:**
  - *Which filter seeds `fromFilter`.* Proposed: the filter of the data source the new record's entity comes from; its own `filter` if it declares one, otherwise the view-level `filter` (the same rule that applies the view filter to every source). With several data sources, which entity "+ New" creates, and what happens when two sources of the same entity carry different filters, is undecided.
  - *Precedence and validation.* `defaults` over `fromFilter` over the field's own default, and refusing an unknown field code in `defaults` at validate/pack, are intended behaviour, not yet checked against core.
- It sets a starting value only: the user can still edit the field, and it does not restrict what a saved record may contain.

## Sort (`order`)

Sort lives at the **view-def root** (not inside `dataSources[]`) under the key **`order`** — a `string[]` of column codes. Direction is encoded in the string itself:

- Bare column code → **ascending** (the default; no prefix needed)
- Leading `-` → **descending**

```json
"order": ["last_name", "first_name"]          // both ascending
"order": ["-created_date"]                     // descending (audit trait provides created_date)
"order": ["-created_date", "last_name"]        // primary desc, then asc tiebreak
```

The array order is the sort precedence: the first entry is the primary sort key, subsequent entries are tiebreakers.

This matches the shape the runtime persists and `data.get` accepts. **Do not** use `"sort"`, `[{ column_cd, direction }]`, or `[{ c, d }]` here — those shapes belong to `query.run` and `report.run` (see [queries.md](queries.md)), not `data_views.json`.

## Multi-source views

A view can show data from multiple entities (e.g. a dashboard-style view mixing contacts and activities). Each entry in `dataSources` is independent with its own columns/filter.

```json
"dataSources": [
    { "entityCode": "contact", "columns": [ /* ... */ ] },
    { "entityCode": "activity", "columns": [ /* ... */ ] }
]
```

Most views only have one source. Order is view-level and applies to the primary (level 0) source.

## Card layouts (`ui/card_layouts.json`)

Layouts are keyed by name; sections are `columnGroup` (1–3 columns of fields), `set` (an inline grid for a set column) and `tabGroup` (tabs that each hold a `columnGroup` or a `set`). A parent with several child collections is one `tabGroup` of `set` tabs: master/detail is a card layout, not a view type. The installer upserts and reaps the module's own layouts and never touches one a tenant drew in the card editor; a layout name already taken by a tenant or another module is skipped, not adopted. `isDefault` is honoured on any install, upgrades included, but only while the module's view has no default yet. **A second module's layout for a host entity is the default only in that module's own folders**; in the host's folders the host's layout stays. Translate a section `label` under `entities.<entity>.columnGroups` (`translations.md`).

## Common mistakes

- Putting `entityCode` or `columns` at the root — **wrong**. They go inside `dataSources[]`.
- Using `viewCode` or `view_cd` — **wrong**. The code is the dictionary key.
- Using `"sort"` for data view ordering — **wrong**. The field is `"order"` and it lives at view-def root (not inside `dataSources[]`).
- Object-array order like `[{ column_cd: "...", direction: "asc" }]` — **wrong shape for data views**. Use `string[]` with leading `-` for descending.
- `viewType` is **optional** — omitted or unknown values fall back to `grid` at runtime. Set it explicitly for any non-grid view (`kanban`, `calendar`, `matrix`, …); a `matrix` view also **requires** a `viewConfig` with `rowAxis`/`colAxis`/`cell`.
- `viewConfig.parentField` on a `grid` or `list` view — **refused** at validate, pack and install (core #1626): only `tree-grid` reads it, and elsewhere it silently showed a flat list. Set `viewType: "tree-grid"` instead of dropping the key.
- Expecting "+ New" in a filtered view (one `doc_kind` dropdown, one view per kind) to pre-fill the kind — **it does not**: a view filter only selects records. `newRecord` is the draft fix (pending core#1934, do not use yet); until it lands, the user has to pick the kind. A save trigger can fill it in only when the kind can be derived independently from the record's own data; it cannot know which view the record was created from, so never guess the kind from an empty record.
- Inventing view types like `"spreadsheet"` or `"table"` — **wrong**. Use `grid`.
- A grid-style view over an entity with **no visible scalar column** (no field flagged `V`, or only set columns) — **rejected** at validate/pack. Mark at least one non-set field visible. See the [critical rule above](#critical-rule--the-entity-needs-a-visible-column). `diagram`/`matrix`/`library` are exempt.
