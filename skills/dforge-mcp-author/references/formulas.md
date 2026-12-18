# Formula Engine Reference

Formulas are used in:

- **Formula columns** (`columnType: "F"`) — computed values
- **Per-view formula overrides** (`views.<v>.columns.<cd>.formula`) — one entity view
  computing a column differently from the entity. Allowed **only** on a column the
  entity declares as `columnType: "F"`; on any other column the install FAILS, because
  there that field holds the SQL default and a view cannot change a physical column's
  `DEFAULT`. (There is no per-view default value for a normal column.) Same rules as an
  `F` column otherwise: it must parse, call only implemented functions, and not
  aggregate over a 1:N set. See `security.md` → Column-level security.
- **Action `canExecute:` blocks** — availability checks. Evaluated on both sides
  and **enforced** by `action.execute`: the server computes the whole formula
  (functions, arithmetic, navigation included) and **refuses** the call when
  it cannot read it (`$[setting]` reads, `SUM` / `COUNT` / `AVG`, unknown
  functions). The client throws on navigation, set aggregates and unknown names,
  which leaves the button enabled. See the `canExecute:` section in
  [action-dsl.md](action-dsl.md).
- **Default values** — a setting's `formula` (e.g. `"formula": "TODAY()"`) or a formula (`F`) column. Note: entity *data* columns have **no** `default`/`defaultValue` key — model a default with an `F` column or set it in action/trigger logic. A data column's own `formula` that reads a setting (`$[default_currency]`) is filled on an API insert, but arithmetic on `TODAY()` (`TODAY() + $[days]`) is left empty; compute that one in a `before_insert` trigger.
- **Filter expressions** (partially)
- **Validation expressions** (partially)

> These are **formula** contexts: date helpers are uppercase `TODAY()` / `NOW()` here. Action
> `execute:` blocks are **not** a formula context — they run as JavaScript and use lowercase
> `now()` (see `action-dsl.md`).

The same grammar applies everywhere.

## Basic syntax

- **Field references**: `[column_name]` — the value of another column on the same entity
- **Navigation**: `[reference_column].[field]` — traverse a reference to a related entity's field
- **Literals**: numbers (`42`, `3.14`), strings in **single quotes** (`'hello'`; embed a quote by doubling it: `'it''s'`), booleans (`true`, `false`), null (`null`). Double quotes are **not** string delimiters — `"hello"` is a lex error
- **Operators**: `+`, `-`, `*`, `/`, `=`, `!=`, `<`, `>`, `<=`, `>=`, `AND`, `OR`, `NOT`, `IN`, `BETWEEN … AND …`, `CONTAINS`, `STARTS_WITH`, `ENDS_WITH`. Equality is a **single** `=` — `==` is a syntax error. There is no `%` operator; use `MOD(a, b)`
- **Function calls**: `FUNCTION_NAME(arg1, arg2, ...)` — uppercase by convention. Only the functions listed below exist; any other name is rejected at module install (see "Unknown functions" below)
- **Parentheses** for grouping

`CONTAINS` / `STARTS_WITH` / `ENDS_WITH` are infix operators, not functions — write
`[note] CONTAINS 'urgent'`, never `CONTAINS([note], 'urgent')`.

**Comparison is null-safe and two-valued in every context.** `null = null` is true, and
`[x] != null` is true for any non-null `x`. There is no SQL-style third "unknown" answer,
so `IF([completed_date] != null, 100, 0)` gives the same result on the record card and in
a report. At SQL time `=` / `!=` translate to `IS NOT DISTINCT FROM` / `IS DISTINCT FROM`
to preserve that.

**Text `+` with a NULL side gives NULL**, on the record card and in a report alike:
`[first_name] + ' ' + [last_name]` is NULL when either name is missing. Wrap a part that may
be missing — `[first_name] + ' ' + COALESCE([last_name], '')` — or test for it with `IF`.
The one exception is a formula evaluated for an entity's `toString` (see
[Computed toString](#computed-tostring)), where a NULL side joins as empty text so a caption
never goes blank.

## Examples

```
[first_name] + ' ' + [last_name]

[quantity] * [unit_price]

[account].[name]

[account].[billing_address].[country]

[status] = 'active' AND [balance] > 0

TODAY() > [due_date] AND [total_paid] < [total]

SWITCH([priority], 'high', 3, 'medium', 2, 'low', 1, 0)

IF([total] > 1000, 'large', 'small')

COALESCE([nickname], [first_name], 'Unknown')

FORMAT([created_date], 'yyyy-MM-dd')
```

## Built-in functions

### String functions

- `CONCAT(a, b, ...)` — concatenate strings
- `LEN(s)` — string length (`LENGTH` is an alias)
- `LEFT(s, n)`, `RIGHT(s, n)` — leading / trailing `n` characters
- `UPPER(s)`, `LOWER(s)` — case conversion
- `TRIM(s)`, `LTRIM(s)`, `RTRIM(s)` — whitespace removal
- `SUBSTRING(s, start, end)` — substring by 0-based offsets, `end` exclusive
- `MID(s, start, len)` — substring by 0-based offset and length
- `INDEX_OF(s, find)`, `LAST_INDEX_OF(s, find)` — 0-based position, `-1` when absent
- `SPLIT(s, separator)` — split into a list
- `REPLACE(s, find, with)` — replace **every** occurrence
- Substring / prefix / suffix tests are the **operators** `CONTAINS`, `STARTS_WITH`, `ENDS_WITH` (`[note] CONTAINS 'x'`), not functions
- `FORMAT(date, 'pattern')` — format a **date** as text with .NET-style tokens (case-sensitive: `MM` = month, `mm` = minute): `yyyy`, `yy`, `MM`/`M`, `dd`/`d`, `HH`/`H`, `mm`/`m`, `ss`/`s`; single-letter variants unpadded, other characters pass through. Pattern must be a string literal. Dates only — numbers are not supported. Works client-side and SQL-time (reports)

### Number functions

- `ABS(n)`, `ROUND(n, digits)`, `FLOOR(n)`, `CEIL(n)`, `CEILING(n)`
- `MIN(a, b, ...)`, `MAX(a, b, ...)` — smallest / largest argument; nulls are ignored
- `POW(base, exp)`, `SQRT(n)`
- `MOD(a, b)` — modulo; a zero divisor is null, not an error
- `TRUNC(n)`, `SIGN(n)`, `EXP(n)`, `LOG(n)` (natural), `LOG10(n)`, `LOG2(n)`, `LOG1P(n)`
- `FROUND(n)` — round to single (32-bit float) precision
- Trigonometry: `SIN`, `COS`, `TAN`, `ASIN`, `ACOS`, `ATAN`, `ATAN2(y, x)`, and the hyperbolic `SINH`, `COSH`, `TANH`, `ASINH`, `ATANH`

### Date functions

- `TODAY()` — current date, in the request's time zone
- `NOW()` — current datetime with timezone

The request's zone is the browser's (sent on every call), else the user's profile zone, else the workspace's, else UTC. Before platform 2026-10-25 both were always UTC, so `TODAY()` was a day off around midnight for a viewer far from UTC. Scheduled jobs still run on UTC.
- `YEAR(d)`, `MONTH(d)`, `DAY(d)` — date parts (`MONTH` is 1-based)
- `HOUR(dt)`, `MINUTE(dt)`, `SECOND(dt)` — time parts
- `WEEKDAY(d)` — day of week, `0` = Sunday
- `DATE(y, m, d)` — build a date from parts; `DATE(v)` is the calendar day of a date or date-time, its time of day dropped (a date-time's day is read in the requester's time zone, as `TODAY()` is). A value that is not a date gives null. So `FORMAT(DATE([ts]), 'HH:mm')` is `00:00`
- `DATEADD(d, count, unit)` — add time; unit is a **string literal**: `'DAY'`, `'HOUR'`, `'MINUTE'`, `'SECOND'`, `'MONTH'`, `'YEAR'` (plural forms accepted)
- `DATEDIFF(d1, d2, unit)` — difference `d2 − d1` in the given unit (same unit list). `DAY`/`HOUR`/`MINUTE`/`SECOND` floor the elapsed time; `MONTH`/`YEAR` are calendar-component deltas. E.g. days overdue: `DATEDIFF([due_date], TODAY(), 'DAY')`. Between two calendar dates (a date column, `TODAY()`, `DATE(…)`, a period function, `DATEADD` over them) `DAY` counts wall-clock days, so a daylight-saving change does not lose one. Between date-times it counts whole 24-hour periods: a record created this morning is `-1` days old by `DATEDIFF([created_date], TODAY(), 'DAY')`. Take the day first: `DATEDIFF(DATE([created_date]), TODAY(), 'DAY')` is `0` for it (#1182)
- `STARTMONTH(d?)`, `ENDMONTH(d?)`, `STARTQUARTER(d?)`, `ENDQUARTER(d?)`, `STARTYEAR(d?)`, `ENDYEAR(d?)`, `STARTNEXTMONTH(d?)` — period boundaries. **Omitting** the argument means today; passing one that is null gives null (a row with no date renders blank, it does not fall back to today)

The whole date family evaluates identically **client-side and SQL-time** (reports, filters, sorts on formula columns) — the SQL translator mirrors the client runtime, including `MONTH` 1-based and `WEEKDAY` 0=Sunday. Unit arguments must be string literals; an unknown unit fails loud with the accepted list.

### Logical functions

- `IF(cond, then, else)` — ternary (`IIF` is an alias)
- `CASE(cond1, result1, cond2, result2, ..., default)` — first **condition** that holds wins
- `SWITCH(expr, val1, result1, val2, result2, ..., default)` — first **value** that matches
  `expr` wins. Note the difference: `CASE` takes conditions, `SWITCH` takes values to compare
- `COALESCE(a, b, c, ...)` — first non-null
- `NULLIF(a, b)` — null if equal, else a
- `ISNULL(x)` — boolean **null check** (returns true/false). This is *not* T-SQL's two-arg "replace null with" — that is `COALESCE(x, fallback)`

### Conversion and context functions

- `TEXT(v)` — as text (null becomes `''`)
- `NUMBER(v)` — as a number, or null when the text isn't one. "Is a number" means an optional
  sign, digits and an optional fraction/exponent — a blank string, `'0x10'` and `'Infinity'`
  are all null, because SQL would reject them too
- `BOOLEAN(v)` — null is false; a number is false only at **zero**; text is false only when
  **empty**; anything else is true. Note that text and numbers differ: the string `'0'` is
  true (it isn't empty) while the number `0` is false
- `JSON_GET(json, 'key' [, type])` — read a key out of a JSON column. The optional type is a
  string literal: `'text'` (default), `'number'`/`'numeric'`, `'int'`/`'integer'`/`'bigint'`,
  `'bool'`/`'boolean'`, `'date'`, `'datetime'`/`'timestamp'`/`'timestamptz'`
- `CURRENT_USER_ID()` — the id of the requesting user

### Register functions

- `SLICE('module.register', 'resource', date, 'dimension', value, …)` — an information
  register's value in effect on `date` (1C `СрезПоследних`): the resource of the newest record
  at or before the date whose dimensions equal the values, null when none is. The register,
  resource and dimension names are text literals; the date and the values are expressions over
  the row, so a document line reads its price on its document's date:
  `SLICE('pricing.item_price', 'price', [doc].[doc_date], 'item_id', [item_id], 'price_type_id', [doc].[price_type_id])`.
  Every dimension must be given; a register without `period` takes `null` as the date.
  - **Computed by the database only** — in a print form, a report, and `data.get` naming the
    column. The browser does not recompute it on edit; it keeps the value the server loaded.
  - Read with the user's rights on the register's records: Select in the folder, the folder's
    row filter, the resource and every dimension column visible in the folder's view. Otherwise
    the cell is empty and the response carries a warning. That includes a row filter over the
    records that cannot be applied (a dotted path or an extension column): the `SLICE()` comes
    back empty with a warning instead of failing the whole query.
  - Install refuses a register that is not an `info` register of this module or of a
    dependency (a register of another kind "has no slice"), an unknown resource or dimension, a
    missing dimension, and a literal `null` as a dimension value or as the date of a register
    that declares a `period` (it matches no record). A `null` that only appears at runtime, such
    as a line with an empty price type, still gives an empty cell, with no warning.
    `dforge_module_validate` and `dforge_module_pack` (the CLI's static checks) catch only a
    malformed call, such as a name that is not a text literal or a dimension without its value;
    whether the register, resource and dimensions exist is known at install.
  - The resource and dimensions must be stored columns of the register's entity. Install
    refuses a register whose dimension or resource is a formula, reference or set column:
    nothing is stored there to read. A register installed before that rule gives an empty
    cell with a warning.
  - A resource or dimension name may follow ONE reference (#1585). This is 1C's
    `СрезПоследних(...).ФизЛицо.Наименование`. As the resource, `'person_id.name'` reads `name`
    of what the record in effect references. As a dimension, `'employee_id.person_id', [person_id]`
    matches the records whose employee is that person's; the newest across them wins. The column
    followed must be the `thisKey` of a single-key reference column on the register's entity, and
    the column named must be stored on the target's own table. The target is read with the user's
    rights (Select, visible columns, row filter). A target the user cannot see gives an empty
    cell, never an older record. Install refuses a path through a non-reference or to an unstored
    column; pack refuses two hops.
  - Refused at install in a `G` column: it is computed when a row is written and would not
    follow a record added to the register later. Use an `F` column.
  - Newest record only: there is no `first` mode as `getSlice` has. Each row is one index
    descent of the register's `(dimensions, period)` index, which the platform creates.
  - The date is compared as `period <= date`: against a `timestamp` period, a date-only
    document date is midnight, so a record later that day is not in the slice.

### Client-side vs SQL-time evaluation

An `F` column is evaluated **client-side** in grids and cards, but translated to **SQL** when a
report selects it, or when it is used in a filter or sort. **Every function listed here is
implemented in both** — except `SLICE()`, which only the database computes — so a column reads the same in a grid and in a report; a test executes
each one against PostgreSQL and diffs the result against the client runtime.

Four deliberate points of agreement, because the engines disagree by nature:

- **Comparison is null-safe and two-valued.** `null = null` is true and `[x] != null` is true
  for any non-null `x` — there is no SQL "unknown" third answer that an enclosing `IF`/`AND`
  would then read as false. `IF([completed_date] != null AND …, 100, 0)` therefore scores the
  same in a grid and in a report. (At SQL time `=`/`!=` become `IS NOT DISTINCT FROM` /
  `IS DISTINCT FROM`.) `ISNULL([x])` remains the clearer spelling of an explicit null check.

- **Out-of-domain math is null, not an error.** `SQRT(-1)`, `LOG(0)`, `ASIN(2)`, `ATANH(1)`,
  `EXP(1000)`, `POW(0, -1)`, `POW(-8, 0.5)`, `POW(10, 1000)`, `MOD(x, 0)` — JavaScript would
  answer NaN or Infinity and PostgreSQL would raise (failing the whole report). Both return
  null, so the cell renders blank. A result too *small* to represent is the one exception:
  `POW(10, -1000)` is **0** on both sides, because zero is the answer, not "no answer".
- **String indexing is JavaScript-flavoured, not SQL's.** `SUBSTRING(s, start, end)` and
  `MID(s, start, len)` take a **0-based** start, and `SUBSTRING`'s third argument is an **end
  offset**, not a length. A negative offset clamps to 0, and reversed bounds **swap** —
  `SUBSTRING(s, 4, 1)` is the same as `SUBSTRING(s, 1, 4)`. `INDEX_OF` / `LAST_INDEX_OF`
  return a 0-based index, or `-1`.
- **Comparison never invents a number.** `[a] = [b]` reads both sides as numbers only when
  both genuinely are (a number, or text SQL would also accept as one). A blank string is not
  zero, so `NULLIF([note], '')` leaves a note of `'0'` alone, and `[qty] = ''` is false. The
  same comparator backs `=`, `!=`, `<`, `>`, `<=`, `>=` and `BETWEEN`, so they can't disagree
  with each other.

Three known remaining differences:

- `CONCAT` on a numeric column renders PostgreSQL's declared scale (`-3.0`) where the client
  renders the JavaScript number (`-3`). Use `FORMAT`/`TEXT` when the exact rendering matters.
- `MIN`/`MAX` are **number** functions. Handed a non-numeric argument the client silently
  drops it, while a report raises on the type mismatch. Wrap the argument in `NUMBER()` if a
  column might not be numeric.
- `NUMBER('1e309')` is null client-side — the magnitude exceeds what a JavaScript number can
  hold, and every non-finite result in the client is null. PostgreSQL's `numeric` has a far
  wider range, so a report keeps the value.

`CURRENT_USER_ID()` needs the requesting user. It resolves in grids, cards, reports, filters,
sorts and `select()` — anywhere a request has one — but not in a context with no user, such as
a scheduled job.

### Unknown functions

The parser treats any `NAME(...)` as a call, so a misspelled or non-existent function is a
*grammatically valid* formula. Module install rejects it with the offending name (and a "did
you mean" suggestion where one is close). Before that check existed, such a formula installed
cleanly and then rendered as an **empty cell on every row**, with no error in the server log,
the browser console, or the install output.

### Comparing dates

Date comparisons work directly — `TODAY() > [due_date]`, `[due_date] BETWEEN STARTMONTH() AND
ENDMONTH()`, `[due_date] = TODAY()` — and combine with other conditions through `AND` / `OR`
like any other boolean. A bare `date` column is treated as a **local calendar date**, matching
`TODAY()` and `DATE(y, m, d)`.

### Aggregation over a child set — use a Generated (`G`) column, not `F`

- `SUM([set].[field])` — sum a child field over a set
- `COUNT([set])` — count related rows (`COUNT(*)` is rejected)
- `AVG`, `MIN`, `MAX` similarly

> ⚠️ **Set aggregation is NOT a Formula (`F`) feature.** `SUM([set].[field])` in an `F` column is
> unsupported by **either** engine — the formula runtime has no `SUM`/`COUNT`/`AVG`, and nav
> resolution walks N:1 references only, never a 1:N set, however many hops it is given. It
> silently renders **empty** (no error).

Put set aggregations in a **Generated (`G`) column** instead. The installer detects the set
navigation and maintains the value with a database trigger on the child table. The aggregated
child column must be **physical** (a `D` column, or a same-row `G`) — never a virtual `F`/`R`/`S`
column, which fails at install with `db_error: column old.<field> does not exist`. Full details
and the JSON shape: `column-types.md` → "Roll-up totals over child rows — use `G`, not `F`".

```json
"total_amount": {
    "columnType": "G",
    "dbDatatype": "numeric(18,2)",
    "formula": "SUM([lines].[amount])",
    "flags": "V",
    "orderNum": 90,
    "description": "Total Amount"
}
```

## Navigation (dot notation)

`[reference].[field]` traverses a reference column to a target entity:

```
[account].[name]                         -- contact's account's name
[owner].[email]                          -- owner user's email
[account].[primary_contact].[phone]      -- chained
```

Navigation works through `columnType: "R"` columns (reference columns) — every step except the last must be a Reference, and the last reads a field on the final referenced record. On the record card and in grids, any navigation — one hop or several — is **asynchronous**: the engine resolves it after the initial data load, from the referenced rows it loads alongside. A formula may navigate back into its own entity (`[parent].[name]` on a self-reference); a formula that reads itself round a loop, directly or through other records, comes back NULL.

**SQL-time (reports, filters, sorts).** Multi-hop navigation works here too: QueryBuilder pre-scans the formula and registers one `LEFT JOIN` per hop, then the translator resolves the path against the final alias. A nav path may also land on a *formula* column of the referenced entity — that formula is translated against the referenced entity's alias, and its own hops are joined off that alias. The same nav map drives formula columns in filters and ORDER BY, so filtering and sorting a report by a nav-formula column works.

Hops are counted from the query's **root** entity and capped at `MaxNavigationDepth`, whether they come from a dotted column, a formula's own navigation, or the combination — so the hops spent reaching a formula reduce the budget left for that formula's own navigation.

Still unavailable at SQL time — the column comes back NULL and the **response carries a warning** naming the column and the reason:

- Settings references `$[SettingName]`
- Navigation past the hop cap
- **Extension-table columns** — a column an extension module added lives in a separate 1:1 ext table needing its own JOIN, and every alias the translator emits is the entity's own base alias. Applies to the hidden FK and to the Reference built on it, on the query's own entity as well as a referenced one
- **Misauthored nav paths** — a final segment that isn't a column of the referenced entity, or a dot after something that isn't a Reference (`account.account_name.foo`)

Warning wording follows the clause, because the same unresolvable path costs a different thing in each: a SELECT slot goes NULL (*"could not be computed and will be empty"*), an ORDER BY term is dropped so rows come back in a different order (*"Sorting by … was skipped"*), and a WHERE condition is dropped so **more** rows come back than were asked for (*"Filter on … was ignored"*). Untranslatable formula filters are never dropped silently.

## Sync vs async formulas

- **Sync formula**: no navigation — fields of the same record only. Evaluated on load and on every edit to a dependency.
- **Async formula**: any navigation (`[ref].[field]`). Evaluated after the initial data load, re-evaluated when a dependency changes — as is every formula that reads it.

At SQL time (reports, filters, sorts, reference display) both kinds are translated to SQL, navigation as `LEFT JOIN`s.

You don't declare which is which — the engine detects it from the formula's AST.

## Setting references

In modules that use settings, formulas can reference setting values with `$[SettingName]` syntax:

```
[total] * $[VAT_Rate]
```

## `$value` in a field rule

Inside a column's `params.fieldOptions` rule (`foreColor`, `backColor`, `canEdit`) — and in a column domain's, where it lets one rule fit every consuming column — `$value` stands for the column the rule belongs to: `IF($value < 0, 'danger', '')`. It means nothing in any other formula, where it is a parse error. See `field-types.md` § Conditional colour.

## Validation and CHECK constraints

A check constraint's `expression` is **not** a formula. It is copied verbatim into a
PostgreSQL `CHECK (...)`, so write plain SQL over real column names — no `[brackets]`, and
`IS NULL` / `IS NOT NULL` instead of the formula engine's null-safe `= null` / `!= null`:

```
quantity > 0
end_date IS NULL OR end_date >= start_date
cancelled = false OR cancel_reason_id IS NOT NULL
```

`module validate` rejects both formula habits: `[field]` fails the install with
`syntax error at or near "["`, and `x != null` is never true in SQL, so the CHECK would
always pass. The client pre-validates only a subset of SQL (comparisons, `AND`/`OR`/`NOT`,
`IN`, `BETWEEN`, `IS [NOT] NULL`, arithmetic, regex `~`); the database enforces the rest.

The constraint's `message` (the violation text shown to users) is **localizable** — add a per-locale override at `entities.<entityCd>.constraints.<constraintName>.message` in each `translations/<locale>.json`. The base `message` in the entity JSON is the fallback. See `translations.md` → "Constraint violation messages ARE translatable".

## Examples — full formula columns

### Full name

```json
"full_name": {
    "columnType": "F",
    "fieldTypeCd": "text",
    "baseDatatypeCd": "string",
    "flags": "V",
    "orderNum": 25,
    "formula": "[first_name] + ' ' + [last_name]",
    "description": "Full Name"
}
```

### Computed toString

A `toString` placeholder may name a formula column — the way to build a display from more
than plain fields, e.g. a hierarchy path:

```json
"toString": "{display_path}",
"fields": {
    "display_path": {
        "columnType": "F",
        "fieldTypeCd": "text",
        "baseDatatypeCd": "string",
        "flags": "V",
        "formula": "IF([parent_id] = null, [name], [parent].[name] + ' / ' + [name])",
        "description": "Display Path"
    }
}
```

The formula renders wherever the `toString` does — form caption, reference cells, pickers —
on the client and in SQL alike. Evaluated for the `toString`, text `+` joins a NULL side as
empty text, so the caption never goes blank; the same column in a grid or report keeps
NULL. Test for a missing parent with `IF`, not `COALESCE(a + b, c)`: in the caption `a + b`
is not NULL when one part is missing, so the fallback never applies. The path is one level
deep — `[parent].[name]` reads the parent's plain name.

### Line total (quantity × price)

```json
"line_total": {
    "columnType": "F",
    "fieldTypeCd": "currency",
    "baseDatatypeCd": "number",
    "flags": "V",
    "orderNum": 60,
    "formula": "[quantity] * [unit_price]",
    "description": "Line Total"
}
```

### Customer country (via navigation)

```json
"customer_country": {
    "columnType": "F",
    "fieldTypeCd": "text",
    "baseDatatypeCd": "string",
    "flags": "V",
    "orderNum": 70,
    "formula": "[account].[billing_country]",
    "description": "Customer Country"
}
```

### Days since created

```json
"days_open": {
    "columnType": "F",
    "fieldTypeCd": "number",
    "baseDatatypeCd": "number",
    "flags": "V",
    "orderNum": 200,
    "formula": "DATEDIFF([created_date], NOW(), 'day')",
    "description": "Days Open"
}
```

## A formula that suggests an editable value

An `F` column is virtual: not stored, not editable. To fill a **stored, editable** column from other fields while the user edits, use a field-change reaction, whose formula rules take this same syntax. See `dforge://reference/reactions`.

## Common mistakes

- Dividing by a column that can be zero (`[a] / [b]`) — wherever the formula runs in SQL (a stored `G` column, a filter, a sort, a report) a zero divisor fails the statement with `division by zero`. Guard it (`CASE([b] = 0, 0, [a] / [b])`) or store the result from an action.

- Using `column_name` without brackets — **wrong**. Always `[column_name]`.
- Inventing functions like `HAS_PERMISSION()`, `IS_ADMIN()`, `GET_USER()` — **do not exist**. Do not use unless confirmed to exist in the actual dForge engine.
- Using JavaScript syntax like `row.field` or `this.field` — **wrong**. Only `[field]`.
- Forgetting `baseDatatypeCd` on formula columns — **required**. Without it, filters and SQL don't work.
- Using SQL syntax like `SELECT`, `JOIN`, `WHERE` — **wrong**. Formulas are expressions, not queries.
- String concatenation with commas — **wrong**. Use `+` or `CONCAT()`. `+` concatenates when either side is text: a text column or literal, a string function, an `IF` whose branch is text, `COALESCE` / `NULLIF` of text, or a `SLICE()` of a text resource. `CONCAT()` also reads a null as empty, so prefer it when a part may be missing.
- `[x] != ''` is true when `[x]` is null: comparisons are null-safe. To test "has text", write `COALESCE([x], '') != ''`.

## Reference

This file covers the most common formula functions and patterns. If you encounter an edge case not covered here, ask the user to check their dForge version's formula documentation.
