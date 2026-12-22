# Reports Reference

Reports are **query-driven visualizations** — charts, KPI cards, pivot tables, tables — backed by datasets. Unlike data views (which target one entity), a report can combine **multiple datasets** and lay out several panels.

Lives in: `ui/reports.json` (map of `report_code` → report). Not listed in `manifest.json` — the install pipeline picks up `ui/reports.json` automatically.
SP files: `logic/reports/rpt_*.sql`

## Structure

A report has a `label`, a `description`, a `datasets` map, a `layout` object (`{ panels: [...] }`), optional per-dataset `params`, and an optional `entities` array (record-report attachments). Panels reference datasets by code via `datasetCd`.

**Name it with `label`, describe it with `description`.** `label` is the report's name: page title, breadcrumb and parameter dialog. `description` says what it shows and appears under the label, as a data view's does. Without a `label` the description becomes the name, so a sentence ends up as the page title. `dforge_module_validate`, `module pack` and install warn about it; install does not refuse it. Translate the name as `reports.<cd>.label`.

```json
{
    "sales_pipeline": {
        "label": "Sales Pipeline",
        "description": "Open opportunities by stage",
        "datasets": {
            "pipeline": {
                "caption": "Pipeline Data",
                "datasetType": "Q",
                "params": {
                    "min_amount": { "fieldTypeCd": "number", "label": "Min Amount", "required": false, "default": 0 }
                },
                "query": {
                    "entityCd": "opportunity",
                    "columns": ["stage", "amount", "lead_source", "customer.name"],
                    "filter": {
                        "g": "and",
                        "i": [
                            { "c": "stage", "o": "nIn", "v": ["Closed Won", "Closed Lost"] },
                            { "c": "amount", "o": "grEq", "v": "@min_amount" }
                        ]
                    },
                    "sort": [ { "c": "amount", "d": "desc" } ]
                }
            }
        },
        "layout": {
            "panels": [
                {
                    "vizType": "chart",
                    "datasetCd": "pipeline",
                    "title": "Pipeline Value by Stage",
                    "config": { "chartType": "bar", "categoryCol": "stage", "valueCol": "amount", "agg": "sum", "chartSize": "l" }
                },
                { "vizType": "table", "datasetCd": "pipeline", "title": "Pipeline Detail" }
            ]
        }
    }
}
```

**Aggregation happens in the viz, not the dataset.** A dataset selects raw columns; the chart/KPI config aggregates them (`agg`, `metrics`). There is no dataset-level `groupBy`/`aggregations` — do not use them.

## Dataset types

### Entity query dataset (most common)

`datasetType: "Q"` (the default) with a `query` object using the platform query builder. Filters use the standard JSON filter format (see `references/filters.md`).

```json
"sales": {
    "caption": "Sales Data",
    "datasetType": "Q",
    "query": {
        "entityCd": "opportunity",
        "columns": ["stage", "amount", "close_date", "customer.name"],
        "filter": { "c": "stage", "o": "!=", "v": "Closed Lost" },
        "sort": [ { "c": "close_date", "d": "desc" } ]
    },
    "columnsDef": { "amount": { "label": "Deal Value" }, "customer.name": { "label": "Account" } }
}
```

- `query.entityCd` — source entity code (**not** `entityCode`).
- `query.columns` — column codes; supports dot navigation (`customer.name`). Plain column codes and reference paths only: an `{ "c", "agg" }` or `{ "formula" }` object fails `report.run`. Grouping and ad-hoc formulas belong to `ui/queries.json`; in a report, aggregate in the visualization.
- `query.filter` — canonical filter (`{c,o,v}` or `{g,i:[...]}`); use `@param_code` to reference a parameter.
- `query.sort` — `[{ c, d }]` where `d` ∈ `asc | desc`.
- `columnsDef` — optional per-column display overrides (`{ label, fieldTypeCd, format, width }`; each key replaces the projected value). `label` is a literal and wins over a translated header. `visible` is accepted but read by nothing. `baseDatatypeCd` is read only where the dataset projects no columns of its own.

### Stored procedure dataset (developer path)

For SQL the query builder can't express — window functions, CTEs, cross-schema joins, conditional aggregation, multi-result sets.

```json
"aging": {
    "caption": "AR Aging",
    "datasetType": "S",
    "spCd": "rpt_ar_aging",
    "params": {
        "p_as_of_date": { "fieldTypeCd": "date", "label": "As of Date", "required": true, "default": "=NOW()" },
        "p_customer_id": { "fieldTypeCd": "lookup", "label": "Customer", "required": false, "params": { "link": { "entity": "account" } } }
    },
    "columnsDef": {
        "customer_name": { "label": "Customer", "fieldTypeCd": "text", "baseDatatypeCd": "string", "width": 200 },
        "current_amount": { "label": "Current", "fieldTypeCd": "number", "baseDatatypeCd": "number", "width": 120 },
        "total": { "label": "Total", "fieldTypeCd": "number", "baseDatatypeCd": "number", "width": 130 }
    }
}
```

Key differences from entity datasets:
- `datasetType: "S"`.
- `spCd` — the stored-procedure **code**: the key of an entry in `logic/stored_procedures.json`, never schema-qualified, resolved to `sp_id` at install. By convention it is spelled the same as the function it declares, but it is the code that is matched, not the function name. (**Not** `sp` or `procedureName`.)
- `columnsDef` — labels, widths and formats for the columns, keyed by column code. Optional
  since the registrar derives a procedure's columns from its `RETURNS TABLE (…)` signature;
  ship it when you want a label or a width rather than the bare column code. It is an
  **override** — `report.run` projects `dForge.sp_column`, and `columnsDef` only restyles it.
  A function returning an unnamed `SETOF <composite>` or a bare scalar declares no column
  names, so that one needs an explicit `columns` block in `logic/stored_procedures.json`.
  Leave `label` out of `columnsDef` to keep the column's translated header: result-column headers
  translate under the procedure, `storedProcedures.<sp_cd>.columns.<column_cd>.label`
  (see `references/translations.md`), and every dataset bound to the procedure shows it.
- Params work exactly as they do for an entity dataset, and `datasetType` makes no difference: declare them at report level (`parameters`) or on the dataset (`params`). Report level wins on a code collision.
- **The parameter code must match the procedure's declared `paramCd` exactly.** `report.run`
  resolves each argument by that code alone — no prefix is added or stripped — so a report
  offering `customer_id` against a procedure declaring `p_customer_id` passes NULL and the
  filter silently does nothing. Prefix the report parameter too (as above), or drop the
  prefix from `paramCd`; the SQL argument name is unconstrained either way, the call being
  positional.

**Multi-result-set SPs** map extra datasets to the same function via `parentDatasetCd` (the dataset that owns the SP call) + `parentRef` (the named refcursor). **Not wired at runtime**: both columns install, but `report.run` executes only datasets holding their own `sp_id`, so a child dataset returns nothing. Give each dataset its own function until that changes.

```json
"datasets": {
    "summary":  { "caption": "Summary", "datasetType": "S", "spCd": "rpt_department_overview", "columnsDef": { } },
    "by_role":  { "caption": "By Role", "datasetType": "S", "parentDatasetCd": "summary", "parentRef": "employee_breakdown", "columnsDef": { } }
}
```

### The PostgreSQL function

SP files live in `logic/reports/` and follow this convention:

```sql
CREATE OR REPLACE FUNCTION crm.rpt_ar_aging(
    p_as_of_date date DEFAULT NULL,    -- one per declared param, in declaration order
    p_customer_id bigint DEFAULT NULL
)
RETURNS TABLE ( customer_name text, current_amount numeric, total numeric )
LANGUAGE sql STABLE
AS $$
    SELECT c.account_name, SUM(...) , SUM(i.amount_due)
    FROM fin.invoice i JOIN crm.account c ON c.account_id = i.customer_id
    WHERE i.status <> 'Paid' AND (p_customer_id IS NULL OR i.customer_id = p_customer_id)
    GROUP BY c.account_name ORDER BY 3 DESC;
$$;
```

**Rules for SP functions:**
- The signature is **exactly** the params declared in `logic/stored_procedures.json`, in that
  order. `report.run` passes one positional argument per declared param and **nothing else** —
  there is no folder or user argument, and a function taking one can never be called. Install
  rejects the mismatch (`no callable PostgreSQL function … with N argument(s)`).
- `DEFAULT NULL` for optional params — an empty one arrives as a typed NULL.
- `pgType` must be a scalar type the runtime binds: `bigint`, `integer`, `smallint`,
  `numeric`, `real`, `double precision`, `text`, `boolean`, `uuid`, `date`, `timestamp`,
  `timestamptz`, `time`, or an alias of one. A type modifier is ignored, so
  `numeric(18,2)` is fine. `jsonb`, arrays, enums and `citext` are rejected at install.
- `paramCd` is capped at 50 characters, and a declared `fieldTypeCd` must be a real one —
  both are checked at install, because binding the SP in the report editor copies them
  into report params.
- `RETURNS TABLE (...)`. In `LANGUAGE plpgsql` with `RETURN QUERY`, each selected column must match its declared type exactly: a `varchar` column returned as `text` fails with "structure of query does not match function result type". Cast in the select (`c.account_name::text`).
- Use the module's schema prefix (`crm.rpt_*`) and `STABLE` volatility.
- **A function that returns one row: declare `ROWS 1`.** Install adds `SET search_path` to the function, which stops Postgres from inlining it, so the planner falls back to its default estimate of 1000 rows and a join on the function can turn a 5-second report into a 20-minute one. `ROWS 1` (or a realistic estimate) on each table function the report calls restores the plan.
- **Every `logic/reports/*.sql` runs at every install**, as the install's database user. Don't create or replace the function by hand under another user while experimenting: the next install fails with "must be owner of function". Try SQL in a transaction you roll back, and let install own the functions.
- **Security is your responsibility, and the function has no context to work from**: it is not
  told the folder or the user, so an SP dataset cannot be row-level scoped the way a `"Q"`
  dataset is. Use `"Q"` for anything that must be filtered per user, and keep `"S"` for
  aggregates that are safe for everyone holding the report's grant.
- Grant **both** `report:<code>` and `sp:<spCd>` — see `references/security.md`.

### The declaration — `logic/stored_procedures.json`

The function existing in the database is not enough: this file is what creates the
`stored_procedure` row an `spCd` resolves to and the `sec_object` an `sp:` right is
granted on. Keyed by stored-procedure code, which may not contain a dot.

```json
{
    "rpt_ar_aging": {
        "description": "AR Aging",
        "functionName": "rpt_ar_aging",
        "params": [
            { "paramCd": "p_as_of_date",  "pgType": "date",   "fieldTypeCd": "date",   "label": "As of Date", "required": true },
            { "paramCd": "p_customer_id", "pgType": "bigint", "fieldTypeCd": "lookup", "label": "Customer",   "required": false }
        ]
    }
}
```

- **`functionName` is required** — the function's own name, unqualified. It is **not** the
  path of the `.sql` file: nothing here names a script, because every `logic/reports/*.sql`
  runs at install regardless. Omitting it fails the package at load, on `pack`/`validate`
  and every install path alike.
- **`schemaName`** is optional, defaulting to the module's own schema.
- **`params`** is the call signature, in order — omit it for a zero-argument function.
- **`columns`** is optional; without it install derives the result columns from the
  function's `RETURNS TABLE (…)`.
- A result column's `baseDatatypeCd` is a platform base type code: `string`, `number`, `bool`, `date`, `timestamp`, `time`, `guid`, `json`, `link`, `set`, `binary`, `xml`, `culture`. Not `datetime`, `boolean`, `integer` or `text`: an unknown code fails install with a bare foreign-key error on `sp_column`, which validate does not catch yet.
- A result column may name a **`domain`** (`domain_cd` or `module_cd.domain_cd`) instead of
  `fieldTypeCd` / `baseDatatypeCd` / `params`: a status the function returns then shows its
  labels without restating the entity's option list. Naming a domain and restating any of
  the three is refused.
- Schema: `stored_procedures.schema.json`.

## Parameters

Parameters prompt the user before running the report.

**Parameters are report-scoped**, so there are two legal declaration sites and they mean the same thing:

- **`parameters`** at report level — the canonical home, and the only one that fits a param several datasets use.
- **`datasets.<cd>.params`** — shorthand, fine when exactly one dataset uses it. Every module written before this existed uses it, and it stays fully supported.

The installer merges both into the report's single param set (**report level wins** on a code collision), so either way the param serves the whole report: the param bar, saved param sets, `@param` filters in *any* dataset, and record-report mappings.

> Why report-scoped: the declaration is stored once per report (`report.param_set_id` → `param_set`), the authoring API is `report.params.save`, and `report.get` flattens per-dataset defaults report-wide before use. There is no dataset-scoped parameter behaviour to choose between.

```json
"parameters": {
    "customer": { "fieldTypeCd": "lookup", "label": "Customer", "params": { "link": { "entity": "account" } } }
},
"datasets": {
    "sales": {
        "datasetType": "Q",
        "params": {
            "start_date": { "fieldTypeCd": "date", "label": "Start Date", "required": true, "default": "=STARTMONTH()" },
            "status":   { "domain": "fin.doc_status", "label": "Status" },
            "region": { "fieldTypeCd": "dropdown", "label": "Region", "params": { "options": [
                { "value": "north", "label": "North" }, { "value": "south", "label": "South" }
            ] } }
        },
        "query": { "entityCd": "invoice", "columns": ["invoice_number", "total"] }
    }
}
```

| Property | Description |
|---|---|
| `fieldTypeCd` | Control type: `date`, `datetime`, `text`, `number`, `dropdown`, `lookup`, `user`, `checkbox`. Omit when `domain` is set. |
| `domain` | Column domain (`domain_cd` or `module_cd.domain_cd`) supplying the control **and** the option list. Mutually exclusive with `fieldTypeCd` — declaring both is rejected at install. |
| `label` | Display label in the parameter dialog |
| `required` | Whether the user must fill this before running |
| `default` | Plain value or `=`-prefixed formula (`"=NOW()"`, `"=STARTMONTH()"`, `"=TODAY()"`). On a `datetime` param the result is the viewer's time, not UTC: `=NOW()` is the current moment, `=STARTYEAR()` midnight on the viewer's clock (core #1766) |
| `params` | Extra config — `options` for dropdowns, `link: { entity, otherKey? }` for lookups; `min` / `max` bounds, where `"today"` and `"now()"` are read on the viewer's clock (the param's own `timeZone` when it pins one) and are re-checked by the server |
| `orderNum` | Display order in the parameter form (falls back to declaration order) |

**A period in one param.** A `date` / `datetime` param with `"params": { "range": true }` holds one period `{ from, to }` (either end may be empty) in one control with preset spans, instead of a `date_from` / `date_to` pair. `presets` narrows the spans offered (`today`, `yesterday`, `last7`, `last30`, `thisMonth`, `lastMonth`, `thisQuarter`, `lastQuarter`, `thisYear`, `lastYear`, `mtd`, `qtd`, `ytd`); `min` / `max` bound both ends (an `@other` bound is refused). `default` may be a span code (`"thisYear"`), `{ "preset": "thisYear" }` or `{ "from", "to" }`; a span is worked out on the day the report runs, so a saved set stays relative. A filter reads it as `{ "c": "close_date", "o": "between", "v": "@close_period" }` (an open end drops that side) or one end as `@close_period.from` / `@close_period.to`; both are refused on a param that is not a range. A `report.run` call that omits the period runs the declared default, `null` means no period. A stored-procedure argument named `{period}_from` / `{period}_to` receives that end, unless a report param is declared under exactly that name. A register dataset's filter reads it like any report filter. Docs: `docs/business-logic/parameters.md`.

Two spellings that look right and are silently ignored: **`isRequired`** (the key is `required`, so the param installs as optional) and a **top-level `link`** (it must be nested under `params`, so the lookup installs with no autocomplete). Both are validator errors.

**A lookup whose entity another param picks.** `"params": { "link": { "entity": "@p_kind.target_entity" } }` lists the rows of the entity whose code the `target_entity` column holds on the row picked in `p_kind` — an analytic value picked from the analytic kind's own entity, instead of a text "contains" filter. The column holds an entity code as `link.entity` takes one (`cdy-hr.employee`). Until `p_kind` is picked the field has nothing to pick; picking another row empties it. The report receives the picked row's key, so compare by key in the query or SQL. Install refuses any other `@` spelling, an undeclared or self-referencing param, a source that is not a lookup on a fixed entity (no chains), a column that entity lacks, and an `otherKey`. Report params only.

**Dropdown params: `domain` is required when the definition repeats, and never ship bare codes.** A list shared with a column, an action param or another report param **must** live on a `column_domain` (extract one if it is currently inline, and convert the other consumers) — bind the param to it and the options plus their translations are authored once (`column-domains.md`). For a list that exists only for this report, write the rich option form (`{ "value": "north", "label": "North" }`); a bare `"options": ["north", "south"]` renders the raw codes in **every** locale, English included. Per-locale labels go under `reports.<cd>.params.<param_cd>.options` (`translations.md`).

Reference a parameter with `@param_code` inside a query filter value:

```json
"filter": { "g": "and", "i": [ { "c": "created_date", "o": "grEq", "v": "@start_date" } ] }
```

Only the params the stored procedure declares are passed: each takes its value from the report param of the same name (or an end of a period param, as above), failing that from the dataset's own `params` default, failing that NULL, and the function is called positionally, in the declaration's `params` order, so the function's arguments must be in that order. There are no system params, and no session setting carries the user either. A stored-procedure dataset therefore gets **no user or folder context**: no row filter applies, everyone who can run it sees the same rows, and a "my ..." report cannot be one.

## Layout

`layout` is an **object** — `{ "panels": [ ... ] }` (not a bare array). Each panel binds a `vizType` to a `datasetCd`:

```json
"layout": {
    "panels": [
        { "vizType": "chart", "datasetCd": "pipeline", "title": "By Stage", "config": { "chartType": "bar", "categoryCol": "stage", "valueCol": "amount", "agg": "sum", "chartSize": "l" } },
        { "vizType": "kpi", "datasetCd": "pipeline", "title": "Pipeline KPIs", "config": { "metrics": [ { "column": "amount", "agg": "sum", "label": "Open Pipeline" } ] } },
        { "vizType": "table", "datasetCd": "pipeline", "title": "Detail" }
    ]
}
```

### Visualization types

The panel `vizType` is one of `table` / `chart` / `kpi` / `pivot` (also `tree`, `markdown`). **Chart type is set via `config.chartType`** — the panel `vizType` is always `"chart"` for any chart.

| `vizType` | Description | Config |
|---|---|---|
| `table` | Tabular data with sort/filter | optional `groupRules`, `aggregations`, `colorRules` |
| `chart` | Any chart — kind chosen by `config.chartType` | see below |
| `kpi` | One or more metric cards | `{ metrics: [ ... ] }` — see below |
| `pivot` | Pivot table | `rowFields`, `columnFields`, `values` |

**`config.chartType`** ∈ `bar` · `horizontalBar` · `stackedBar` · `combo` · `line` · `area` · `pie` · `doughnut` · `scatter` · `bubble` · `funnel` · `heatmap`.

Chart config: `{ chartType, categoryCol, valueCol, agg, seriesCol?, sizeCol?, chartSize? ('sm'|'m'|'l'|'xl'), clickAction?, showTrend?, series? }`. `agg` ∈ `sum|avg|min|max|count`.

### KPI config (metrics)

`config.metrics` is an array; each metric is one of two modes:

**Aggregation metric** — one column reduced by one aggregation:

```json
{ "column": "amount", "agg": "sum", "display": "value", "label": "Open Pipeline" }
```

Optional: `display` (`value|gauge|progress|sparkline|icon`), `label`, `target`/`min`/`max`, `icon`, `sparklineDimension`.

**Formula metric** — an expression over named aggregation *inputs* (ratios, derived numbers):

```json
{
    "label": "Avg Deal Size",
    "formula": "[total] / [n]",
    "inputs": [
        { "alias": "total", "column": "amount", "agg": "sum" },
        { "alias": "n",     "column": "amount", "agg": "count" }
    ],
    "format": { "style": "number", "decimals": 0 }
}
```

- `formula` references each input by `[alias]`. Missing alias → `0`; non-finite (÷0, NaN) → blank.
- `format.style` ∈ `number|percent`; `decimals` sets fraction digits. **Omit `format` (Auto)** to inherit the *first input column's own formatter* — a money formula then reads as money.

### Cross-source metrics & overlay series

A report already loads **multiple datasets**, so a KPI formula input or a chart overlay series can aggregate over a **sibling** dataset — reference it by its dataset code via `source` (omit = the panel's own `datasetCd`).

**Cross-dataset KPI** (pipeline vs leads):

```json
{ "vizType": "kpi", "datasetCd": "deals", "config": { "metrics": [
    { "label": "Total Funnel Value", "formula": "[pipeline] + [leadval]", "inputs": [
        { "alias": "pipeline", "column": "amount", "agg": "sum" },
        { "alias": "leadval", "column": "estimated_value", "agg": "sum", "source": "leads" }
    ] }
] } }
```

**Cross-source chart overlay** — `config.series` (a single object **or** an array) adds series aggregated from other datasets, aligned on a shared category axis. Supported on `bar`/`horizontalBar`/`line`/`area`. Categories are outer-joined; a missing bucket fills `0` (bar) or gaps with `null` (line/area). Keep each series' `categoryCol` matching the primary axis unless a different axis is intended.

```json
{ "vizType": "chart", "datasetCd": "deals", "config": {
    "chartType": "bar", "categoryCol": "lead_source", "valueCol": "amount", "agg": "sum",
    "series": { "source": "leads", "categoryCol": "lead_source", "valueCol": "estimated_value", "agg": "sum", "label": "Lead Value" }
} }
```

Dashboard KPI/chart *tiles* get the same support via a `sources` map in the tile config (authored with "Add source" in the tile dialog) — not part of a module's `ui/reports.json`.

### Chart size

`config.chartSize` ∈ `sm | m | l | xl` controls the default chart height (`m` when omitted).

## Record reports (`entities`)

A report can be **attached to an entity** so it opens from a record — the way a print template does — with the record's values feeding its parameters. Add an `entities` array to the report:

```json
"credit_check": {
    "label": "Credit Check",
    "description": "Credit limit against outstanding AR and open quotes",
    "entities": [
        { "entityCd": "parties.party", "params": { "customer_id": "party_id" }, "orderNum": 45 },
        { "entityCd": "crm.quote",     "params": { "customer_id": "customer_id" }, "orderNum": 45 }
    ],
    "parameters": {
        "customer_id": {
            "label": "Customer",
            "fieldTypeCd": "lookup",
            "params": { "link": { "entity": "parties.party" } },
            "required": true
        }
    },
    "layout": { "panels": [ { "vizType": "table", "datasetCd": "open_invoices" } ] },
    "datasets": {
        "open_invoices": {
            "caption": "Open Invoices",
            "datasetType": "Q",
            "query": {
                "entityCd": "invoice",
                "columns": ["invoice_number", "due_date", "amount_due"],
                "filter": { "g": "and", "i": [ { "c": "customer_id", "o": "eq", "v": "@customer_id" } ] }
            }
        }
    }
}
```

Each entry becomes one attachment row, and the report gains a toolbar entry on that entity's record. Note the two different `params` keys:

- `entities[].params` — the **mapping**: report param code → **source column on the attached entity**.
- `parameters` / `datasets.<cd>.params` — the param **declaration**. The mapping can only name codes declared in one of those.

| Rule | Detail |
|---|---|
| `entityCd` | Qualified `module.entity` for anything outside this module, and that module must be a **declared dependency**. |
| Source columns | The entity PK, a reference (`R`) column, or a bounded scalar (number, date/datetime, bool, dropdown/radio/flags code). `text`, `json`, `file`/`image` are rejected, and so is a set (`S`), formula (`F`) or query (`Q`) column: it holds no value of its own. |
| Types | Source and target must be compatible; only `lookup`↔`number` and `date`↔`datetime` widen. A names-only match like `{ "customer_id": "created_date" }` is an error, not a runtime surprise. |
| One per pair | One attachment per (entity, report). Two entries for the same entity overwrite each other. |
| Unmapped params | Keep their normal behaviour — default value, or prompt the user. |
| Mapped params | Are **hidden** on the record-report page. The URL is about this record; pivoting means going back to a record. |
| Dependency | Declare `"metadata": ">=1.5.0"` — the attachment table ships with the metadata system module, so this is the gate that fails loudly on an older platform instead of the attachment quietly doing nothing. This is metadata's **`version`**; dependency ranges are never checked against `dbSchemaVersion`, so do not use the `1.4.0` of the migration that creates the table. |
| Rights | Report `E` is still required. A bridge role must grant `E` on the report **and** `S` on the dataset entities. |

There is no `canExecute` on an attachment: if the record exists the report is meaningful for it, and an empty report is a legitimate answer.

> **Prefer a record report over an action that calculates.** See *When an action is the wrong tool* in `references/action-dsl.md`. If the `execute:` block only reads, computes and `info()`s a number, it is not an action — a printed number is never stored, can't be re-read, and shows the verdict without the working. Attach a report instead: it gets you KPI tiles, charts, the underlying rows, drill-through, saved layouts and row caps for free, and the DSL you don't write is DSL that can't drift from the data.
>
> Keep it an action when it **changes** something — writing the result to a column, creating a record, or *blocking* a transition. "Explain the number" is a report; "refuse the over-limit quote" is an action or trigger.

## Grants

Grant report access with the `E` right — a **colon** prefix, never a dot:

```json
"rights": { "report:sales_pipeline": "E" }
```

A dependency's report is granted with the qualified form, `"report:fin.ar_aging": "E"` — bridge modules need this to grant on a report they attach but do not own.

## Common mistakes

- Using a bare `"layout": [ ... ]` array — `layout` is an **object**: `"layout": { "panels": [ ... ] }`.
- Setting the chart kind as `vizType` (`"vizType": "bar"`) — the panel `vizType` is `"chart"`; the kind goes in `config.chartType`.
- Using `entityCode` / `groupBy` / `aggregations` on a dataset — use `query.entityCd` + `query.columns`, and aggregate in the viz (`agg`, `metrics`).
- Using `sp` / `procedureName` for an SP dataset — the field is `spCd`.
- Shipping an SP's `.sql` file and its dataset but no `logic/stored_procedures.json` entry —
  the function exists, the dataset names something, and nothing connects the two.
- Writing `file` / `function` in `logic/stored_procedures.json` — the one required field is
  `functionName`, and it names the function, not the script that creates it.
- Naming a report parameter `customer_id` for a procedure param declared `p_customer_id` —
  the lookup is by exact code, so the argument binds NULL and the filter quietly disappears.
- Assuming an SP dataset must carry `columnsDef` — it is an override over the columns the
  registrar derives from the function signature, not the source of them.
- Forgetting to grant `E` on the report in at least one role — it becomes invisible.
- Writing the rights key as `report.<code>` — actions/reports/folders take a **colon**: `report:<code>`.
- Writing `isRequired` instead of `required`, or a top-level `link` instead of `params.link` — both are ignored at install.
- Declaring both `fieldTypeCd` and `domain` on one param — install rejects the pair rather than picking a winner.
- Mapping a record-report attachment onto a param no dataset declares, or from a `text`/`json` column — both are rejected.
- Attaching a report to another module's entity without declaring that module as a dependency.
- Giving an SP function `p_folder_uid` / `p_user_id` params — the platform passes neither, so install rejects the function as uncallable. The signature is exactly the declared params.
- Granting only `report:<code>` on a report with a `datasetType: "S"` dataset — it also needs `sp:<spCd>`, or every user gets PERMISSION_DENIED on open.
- Declaring an SP param as `jsonb`, an array, an enum or `citext` — the runtime binds scalar types only (`bigint`, `integer`, `smallint`, `numeric`, `real`, `double precision`, `text`, `boolean`, `uuid`, `date`, `timestamp`, `timestamptz`, `time` and their aliases), and install rejects anything else. `citext` looks like `text` but is a distinct type PostgreSQL will not resolve a text argument against.
- Referencing a parameter as `$param` — use `@param_code` in filters.
- Writing an action that computes a number and `info()`s it, where a record report would show the working.
