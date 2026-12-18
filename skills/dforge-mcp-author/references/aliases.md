# Entity Aliases Reference

One table is often several kinds of document that differ in the value of a field or two: acts in and out, receipts and issues, sales and purchase invoices, payments in and out. Keep them in **one entity** and give each kind an **alias**: an entity file with `aliasOf` and a `filter`, the way a SQL view narrows a table.

> **Needs a core release that ships entity aliases (dForge-core#1934).** Do not use aliases against an older platform. `dforge_module_validate` understands aliases: an alias gets its base's columns (views, `toString` placeholders and the like resolve against them) and the install refusals below are reported offline. Until the MCP's vendored `entity.schema.json` is refreshed from a `@dforge-core/metadata` that lists `aliasOf` (0.0.71 on npm does not), the JSON-schema check still **warns** on `aliasOf`, `filter` and `defaults`. That warning is expected; the errors are not.

## When to use

- One entity, a discriminator column (a dropdown such as `doc_kind`, a direction flag) and several lists, menu items, rights or numbering schemes that differ only by its value.
- A user who opens the list of one kind and presses **+ New** must get a record of that kind without picking it.

Do **not** use an alias when the kinds have different columns (use separate entities, or an extension), or when you only need a filtered list (a data view with a `filter` is enough). An alias is for when a kind needs its own identity: its own rights, actions, number sequence, menu entry or defaults.

## How

An alias file in `entities/`, listed in the manifest `entities` map under its own code (`"work_executed_act_out": "./entities/work_executed_act_out.json"`):

```json
{
    "aliasOf": "common_act",
    "description": "Work executed acts, outgoing",
    "filter": { "doc_kind": "WorkExecutedActOut" },
    "defaults": { "direction": "out", "currency_id": 980 },
    "numberSequence": { "column": "act_no", "pattern": "{prefix}{yyyy}-{seq:4}", "defaultPrefix": "WEO-" }
}
```

`aliasOf` is the bare code of this module's entity, or `<module>.<entity>` for another module's. An alias has no table and no columns of its own, so it declares no `fields`. Besides `aliasOf` and `filter`, it may carry `defaults`, `description`, `toString`, `color` and `numberSequence`.

## Rules

- **`filter`**: equalities only, ANDed, on plain columns of the base's own table (not a reference, formula, generated, register or extension column, and not an identity column). Values are strings, numbers or booleans. It is the boundary of the alias's records on every read and write, **and** what a new record starts with: creating a record through the alias stamps the filter's values, so nobody picks the kind. A record created or edited so that it falls outside the filter is refused (`ROW_FILTER_REJECTED`), by whichever path wrote it.
- **Pinned columns**: a column the filter pins has one value in the alias, so it is hidden and not asked for. Leave it out of the alias's card layout.
- **`defaults`**: what else a new record starts with. The user may change it. A column cannot be in both `filter` and `defaults`.
- **Bind to the alias by its code**: rights (an alias has its own `rights` in a role, and only those are checked when it is used; rights on the base do not carry over, nor the other way round), data views and actions (`entityCode`), print and export templates, number sequence, menu items and folder `entities` row filters. A folder's row filter on the base entity also applies to the alias.
- **One record, one history**: audit history, comments, subscriptions, event triggers and webhooks belong to the record and stay with the base entity, whichever alias it was opened through. Reading them through an alias applies the alias's filter first, so a record outside it answers as not found.
- **Number sequence**: an alias may declare its own (own prefix and counter); otherwise a new record through it gets no number. The base's sequence does not apply to it.
- **Overlap is yours to manage**: aliases are independent; one record may satisfy several.
- **Refused at install**: an alias of an alias; `fields` or `views` on an alias (entity views belong to the entity that owns the columns); a missing or empty `filter`; a filter or default column that is not a plain column of the base; a `numberSequence` column the base lacks; an alias code equal to an entity the module declares.

## Typical wiring

1. Base entity `common_act` with the `doc_kind` dropdown, all columns, one table.
2. One alias file per kind, each with its `filter` (and `defaults`, `numberSequence` if the kind needs them).
3. A data view per alias with `"entityCode": "<alias code>"` in `dataSources`. It needs no `filter` of its own, because the alias already narrows it.
4. A menu item per data view (`dataViewCode`), as usual.
5. Rights for each alias in the roles (`rights` keyed by the alias code).

## Common mistakes

- Putting a `filter` on a data view and expecting **+ New** to fill the kind. A view filter only selects records; an alias filter also stamps new ones.
- Giving an alias `fields` or `views`. Add the column to the base entity instead.
- Granting rights on the base only. The alias is checked on its own rights.
- Filtering on a reference, formula or extension column, or with `!=`, ranges or `or`. Only plain-column equalities are allowed.
- Putting the same column in `filter` and `defaults`.
