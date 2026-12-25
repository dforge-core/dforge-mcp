# Field Types Reference

The canonical list of field types supported by dForge. **Do not invent new values — the set is fixed** and validated by the platform on module install.

Source of truth: `server/database/system-modules/metadata/seed-data/field_types.json` in the dForge repo.

> **You usually don't set `dbDatatype`.** For a plain data column, omit it — the field tools derive it from `fieldTypeCd` (the "Common `dbDatatype`" column below): `currency` → `numeric(18,2)`, `text` → `varchar`, `checkbox` → `bool`, etc. An explicit value is never overridden, so only set `dbDatatype` when you need to:
> - **a hidden FK column** — it has no `fieldTypeCd`, so derivation can't fire; set `dbDatatype: "cuid"` to match the target entity's `identity` PK (see `column-types.md`);
> - **override the size/precision** — e.g. `varchar(100)` via `maxLen`, or a specific numeric scale.
>
> Reference (`columnType: "R"`) and formula (`columnType: "F"`) columns never get a `dbDatatype` at all.

> **Repeating a definition? Use a column domain — required, not optional.** If a column's type is already defined on another column, action param or report param (or several columns share a datatype + control + option list (a `Draft/Posted/…` status, a currency, a priority)), define a **column domain** once, convert every consumer — the first copy included — and reference it with a single `domain` key instead of restating `fieldTypeCd` + `params.options` each time — the options (and their translations) are then authored once for all consumers. See `dforge://reference/column-domains`.

## String-backed

| `fieldTypeCd` | `baseDatatypeCd` | Description | Common `dbDatatype` | Params |
|---|---|---|---|---|
| `text` | `string` | Single-line text | `varchar` (with `maxLen`) | `maxLen` |
| `avatar` | `string` | Person/company name rendered as an initials circle; optional photo. | `varchar` | `imageColumn` (an `image` column on the same entity to use as the photo) |
| `email` | `string` | Email address. Client-side format validation. | `varchar` 250 | — |
| `phone` | `string` | Phone/telephone. | `varchar` 50 | — |
| `url` | `string` | Web URL. | `varchar` 500 | — |
| `textarea` | `string` | Multi-line plain text. | `text` | `defaultLines`, `maxLines` |
| `markdown` | `string` | Markdown editor (Write/Preview tabs), rendered sanitized. | `text` | — |
| `richtext` | `string` | Rich text WYSIWYG editor, stores sanitized HTML. | `text` | — |
| `code` | `string` | Code editor (CodeMirror, dForge DSL grammar). | `text` | `defaultLines` |
| `dropdown` | `string` | Fixed list of options. | `varchar` | `options: ["a","b",…]` or `[{value,label,icon,color}]`; `path: {steps, final?}` shows it as a path of steps (below); on a numeric column (`dbDatatype` int, `baseDatatypeCd` `number`) option `value` may be a number (verified with `style: "buttons"`) |
| `flags` | `string` | Multiple checkboxes with letter flags. | `varchar` | `optionSets`, `style: "buttons"` |
| `tags` | `string` | Free-form comma-separated tag list. | `varchar` or `text` | `options` (optional suggestions) |
| `color` | `string` | Color picker. | `varchar(20)` | — |
| `hidden` | `string` | Internal, never shown in UI. | `varchar` | — |

## Number-backed

| `fieldTypeCd` | `baseDatatypeCd` | Description | Common `dbDatatype` | Params |
|---|---|---|---|---|
| `number` | `number` | Numeric value. | `int`, `bigint`, `numeric` | `min`, `max`, `scale` |
| `currency` | `number` | Monetary value. Precision 2. | `numeric(18,2)` | `currency: "USD"`, `min`, `max` |
| `percent` | `number` | Percentage. Precision 2. | `numeric(5,2)` | `min`, `max` |

## Boolean-backed

| `fieldTypeCd` | `baseDatatypeCd` | Description | Common `dbDatatype` | Params |
|---|---|---|---|---|
| `checkbox` | `bool` | Boolean checkbox. | `bool` | `todo` |

> **`params.todo: true` marks a yes/no column as "this record is done".** A checklist (a set shown as a checklist on a card, or a `checklist` view) offers only editable `todo` columns as its done field, so an `is_overdue` flag is not offered. Put the status or date that should follow from ticking it in a trigger on the column (`logic/triggers.json`), not in the view (core #1572).

> **`checkbox` is the only valid `fieldTypeCd` for boolean fields.** Do not use `bool`, `boolean`, or `toggle` as `fieldTypeCd` — those are not valid field type codes. (`bool` IS the correct `dbDatatype` for this field, but `checkbox` is the only correct `fieldTypeCd`.)

## Date/time-backed

| `fieldTypeCd` | `baseDatatypeCd` | Description | Common `dbDatatype` | Params |
|---|---|---|---|---|
| `date` | `date` | Calendar date only. | `date` | `min`, `max` (ISO strings or `TODAY()`) |
| `datetime` | `timestamp` | Date + time with timezone. Shown in the viewer's zone, unless `timeZone` pins one. | `timestamptz` | `min`, `max`, `timeZone` (an IANA name or `"UTC"`: show and edit on that zone's wall clock — a meeting, a check-in at a place; the stored value stays the UTC instant; an unknown zone is ignored) |
| `time` | `time` | Time of day. | `time` | — |

**Zoneless input (core #1008, #699).** A date-time without an offset (`2026-10-27T14:35`) written to a `timestamptz` column is read on the wall clock of the caller's time zone: the request's zone, or the workspace zone in background actions, async triggers and scheduled jobs. A value with an offset or `Z` is taken as given. This holds for `data.insert`/`data.update`, DSL `insert()`/`update()`/`select()` filters, record-field assignments, row filters, CSV import and SP report params. A time in a DST gap takes the offset before the gap; an ambiguous hour takes its first occurrence. `data.insert`/`data.update` refuse text that is not a date-time (`fieldFormat`) and a zoneless value when the caller's zone is unknown (`Cannot read '<col>' without a time zone`).

**`timetz` columns** accept only a time of day with an optional offset (`09:15`, `09:15:30+02:00`, `09:15Z`; offsets up to ±14:00); a date or date-time is refused, in the API and in DSL. A time without an offset takes the caller's zone offset as of today, so the same input stored in July and in December gets different offsets.

## Binary / file

> **Stored as `jsonb`, not `bytea`.** Despite the `binary` base datatype, a `file`/`image` column holds a JSON metadata reference (`{ storagePath, fileName, … }`) — the bytes live in file storage. The field tools derive `jsonb`; do **not** set `dbDatatype: "bytea"`.

| `fieldTypeCd` | `baseDatatypeCd` | Description | Common `dbDatatype` | Params |
|---|---|---|---|---|
| `file` | `binary` | Arbitrary file upload. | `jsonb` | `accept`, `maxSize` |
| `image` | `binary` | Image upload with preview. | `jsonb` | `maxSize`, `dimensions` |

## Reference / lookup / set

| `fieldTypeCd` | `baseDatatypeCd` | `columnType` | Description |
|---|---|---|---|
| `lookup` | `guid` | `R` | Reference to another entity (always paired with a hidden FK column — see SKILL.md "FK+Reference pattern") |
| `user` | `cuid` | `D` | User picker. Writes a user ID directly, no paired FK needed. |
| `grid` | `set` | `S` | Detail grid of related records (1:N backwards reference). Used with `link` declaring the relation. |
| `list` | `set` | `S` | Detail list — same 1:N set as `grid`, rendered as a card list instead of a table. |
| `checklist` | `set` | `S` | Detail checklist — same 1:N set as `grid`, rendered as a checklist: a done circle per row. The child entity needs an editable yes/no column with `params.todo: true`; without one the checklist is not offered (core #1572). |
| `entitylink` | `json` | `D` | Polymorphic link to any entity. Stores `{entityId, entity, pk: {col: "val"}, description?}` — `pk` is a per-column map (values as strings), there is no `id` key. Populate from action DSL with the `entityLink('entityCd', record, description?)` built-in; pass a qualified entity code (see `action-dsl.md`). |

## JSON

| `fieldTypeCd` | `baseDatatypeCd` | Description |
|---|---|---|
| `json` | `json` | JSON editor. Stored in `jsonb`. |

---

## Default values

There is **no** `defaultValue` (or `default`) key on an entity data column — it fails schema
validation (`entity.schema.json` is `additionalProperties: false`). To give a column a default:

| Need | Do this |
|---|---|
| Literal / computed default (`'draft'`, `TODAY()`) | Carry a `formula` on the column (formula context — uppercase `TODAY()`/`NOW()`), e.g. `"formula": "'draft'"` or `"formula": "TODAY()"`. A number literal (`"0.25"`, an FK id `"50002"`) becomes the column's database `DEFAULT` when the column can hold it (never on a primary key or identity column). |
| A value from the referenced record (`[trip].[vehicle_id]`), e.g. a set row taking its parent's values | `"formula": "[trip].[vehicle_id]"`. Filled by the app only, once, when the new record is created: an insert through the API, a DSL `insert()` or an import leaves the column empty. It never replaces a value from the user or the view, and choosing the parent later does not fill it. On a read-only column (no `E` flag) it is filled only when the column takes no `NULL`, and an insert without a value is refused as a missing required field. Defaults fill in `orderNum` order, so one that reads another needs a higher `orderNum` (core #1950). |
| A module setting's value (`$[default_vat]`) | `"formula": "$[default_vat]"` — exactly the reference, nothing around it. An insert or import that leaves the column out takes the setting's value (folder overrides first, then the module's), and an upgrade backfills a new required column from it. No trigger needed. |
| Document number (PO-2026-0001) | Declare a `numberSequence` on the entity — auto-fills on insert. |
| Anything set at create time | Set it in an action/trigger DSL (`execute:` uses lowercase `now()`). |

> `defaultValue` **is** valid on **module settings** (`settings.json`) — that's the only place it
> belongs. Don't carry the settings habit over to entity fields.

---

## Common mistakes

> **Wrong key name:** `fieldType` is a C# navigation property on the server model — it is not a valid JSON key in entity definitions. Always use `fieldTypeCd` (the string code). Using `fieldType: { ... }` or `fieldType: "date"` causes the platform to silently ignore the field type, producing null constraint errors on save.

> **No `defaultValue` on entity fields:** `defaultValue` is a *settings* key, not a column key — on a field it fails schema validation. Set a column default with a `formula`, a `numberSequence`, or DSL logic (see "Default values" above).

### Wrong `dbDatatype` values

These are SQL type names LLMs tend to use for `dbDatatype`. **They are all wrong.** The right values come from the tables above.

| Wrong `dbDatatype` | Right `dbDatatype` | Used with `fieldTypeCd` |
|---|---|---|
| `datetime` | `timestamptz` | `datetime` |
| `timestamp` | `timestamptz` | `datetime` |
| `boolean` | `bool` | `checkbox` |
| `string` | `varchar` (with `maxLen`) or `text` | `text`, `textarea`, `dropdown`, … |
| `integer` | `int` or `bigint` | `number` |
| `float`, `double`, `decimal` | `numeric` | `number`, `currency`, `percent` |
| `number` | `int`, `bigint`, or `numeric` | `number`, `currency`, `percent` |

### Wrong `fieldTypeCd` values

These are the field type names LLMs tend to invent. **They are all wrong.**

| Wrong | Right |
|---|---|
| key `fieldType: { fieldTypeCd: "date", ... }` | key `fieldTypeCd: "date"` (plain string) |
| key `fieldType: "date"` | key `fieldTypeCd: "date"` |
| `bool`, `boolean` | `checkbox` |
| `integer` | `number` |
| `float` | `number` |
| `decimal` | `number` with `scale` param |
| `datePicker` | `date` |
| `timestamp` | `datetime` |
| `money` | `currency` |
| `select`, `enum` | `dropdown` |
| `multiselect` | `flags` or `tags` |
| `autocomplete` | `lookup` |
| `reference` | `lookup` |
| `relation` | `lookup` or `grid` |
| `link` | `url` |
| `picture`, `photo` | `image` |
| `attachment` | `file` |
| `multiline` | `textarea` |
| `md` | `markdown` |
| `richText`, `wysiwyg`, `html` | `richtext` |
| `userPicker` | `user` |
| `phoneNumber` | `phone` |

## Conditional colour and read-only (`params.fieldOptions`)

A `dropdown` with `params.path` (`{ "steps": [...], "final": [...] }`, option values) is drawn as a path of steps: on the record card the first such column of the entity is a band under the toolbar, in a grid or kanban card it is a row of segments, and the picker lists the steps in order, then the results, then the other options. It is the order shown, not a rule about which moves are allowed. Every value must be one of `options` and none may repeat; pack and install refuse otherwise, and refuse a `path` on a column that takes its options from a `domain` (core #1941). A grid column's default width is `params.gridWidth` in px; give a column with a long path or badge a narrower one.

Any column can colour its value, or lock it, per record: `params.fieldOptions.foreColor` / `backColor` are formulas that return a colour (a theme name — `danger`, `warning`, `success`, `info`, `accent`, `muted` — or CSS) or `''`; `canEdit` returns false to make the field read-only on that record. `$value` stands for the column itself, so a rule declared once on a column domain fits every column using it: `IF($value < 0, 'danger', '')`. Not-equal is `!=` (there is no `<>`). Validate, pack and install refuse a rule that does not parse or calls an unknown function. An option with a `color` is drawn as one pill; the icon takes the same colour unless it is packed (`"bi-circle|#6c757d"`).

## When in doubt

If the user describes a field type that isn't in this list (e.g. "rating stars", "geo location", "signature pad"), those field types **do not currently exist**. Do not fabricate a `fieldTypeCd` value. Tell the user what's available and ask how they'd like to model it with existing types (e.g. rating as `number` with `min: 1, max: 5`, geo location as two `number` columns or a `json` column).
