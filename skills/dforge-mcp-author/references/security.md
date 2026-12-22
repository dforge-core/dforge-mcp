# Security Reference

dForge has a **3-layer additive security model**:

1. **Row-level** — folders define SQL WHERE filters
2. **Column-level** — entity views control field visibility/editability
3. **Operation-level** — roles grant entity rights (S/I/U/D/C) and object access (E)

Roles are **additive** — a user with multiple roles gets the union of all their rights. Rights are never revoked by another role, only added.

**Scripts never know about roles.** All access is expressed as rights in `security/roles.json`. No action, trigger, job or formula may ask "is the current user in role X?" and branch on it: dForge has no such pattern. To let only some people do something, put the logic behind its own action (or report) and grant `E` on it to those roles only; to restrict writes, withhold the `I`/`U`/`D` letters. If two roles need different behaviour, they run different actions.

Roles are **folder-scoped** — the same role can have different effective rights in different folders, because folders define the row filter.

Lives in: `security/roles.json`

## Role definition

Role codes use a `module.role` naming pattern (e.g. `crm.admin`, `crm.sales-rep`).

> **Role display name & translations.** Each role has exactly two keys: `description` and `rights` (`roles.schema.json` is `additionalProperties: false` — **do not** add a `label` here). `description` is the English display name — keep it a short label ("Storekeeper"), not an explanation, since it is what the English UI shows. The **localized** display name lives in the translation files as `roles.<code>.label`, keyed by the module-qualified role code, and is **completeness-enforced**: every role must have a `roles.<code>.label` in every non-English `translations/<locale>.json` or install fails. There is no English translation file. See `translations.md`.

Example:

```json
{
    "crm.admin": {
        "description": "CRM Administrator",
        "rights": {
            "account":      "SIUDC",
            "contact":      "SIUDC",
            "lead":         "SIUDC",
            "opportunity":  "SIUDC",
            "opportunity_line": "SIUDC",
            "product":      "SIUDC",
            "quote":        "SIUDC",
            "activity":     "SIUDC"
        }
    },
    "crm.sales-rep": {
        "description": "Sales Representative",
        "rights": {
            "account":      "SIUC",
            "contact":      "SIUC",
            "lead":         "SIUDC",
            "opportunity":  "SIUC",
            "opportunity_line": "SIUC",
            "product":      "S",
            "quote":        "SIUC",
            "activity":     "SIUDC"
        }
    },
    "crm.viewer": {
        "description": "CRM Viewer (Read-Only)",
        "rights": {
            "account": "S",
            "contact": "S",
            "lead": "S",
            "opportunity": "S",
            "product": "S",
            "quote": "S",
            "activity": "S"
        }
    }
}
```

## Rights letters

### Entity rights (on entity codes)

| Letter | Permission |
|---|---|
| `S` | Select (read rows) |
| `I` | Insert (create rows) |
| `U` | Update (modify rows) |
| `D` | Delete (remove rows) |
| `C` | Clone (duplicate a row as a new record) |

### Action/Report/SP/Folder rights

| Letter | Permission |
|---|---|
| `E` | Execute (run the action/report/stored procedure) |

**`E` on an action is not limited by the user's entity rights.** The gate is on running the action, not on the statements inside it: `insert()` / `update()` / `delete()` / `query()` in its script work on an entity where the user has only `S`. Entity rights apply to the grid, the card and the API, not to action scripts (core #1580).

### Common combinations

| Rights | Meaning |
|---|---|
| `"S"` | Read only |
| `"SI"` | Read + create, no modify/delete |
| `"SIU"` | Read/write, no delete |
| `"SIUD"` | Full CRUD (most common for primary roles) |
| `"SIUDC"` | Full CRUD + clone |
| `"E"` | Execute (actions/reports/stored procedures) |

## Object references

Role rights map object codes (entities, actions, reports) to rights strings. Object codes are:

- `contact` — the entity named "contact" in this module (bare, same-module)
- `fin.invoice` — the entity "invoice" in the `fin` module (cross-module entity — **dot**)
- `action:send_welcome` — an action named "send_welcome" (**colon**)
- `report:sales_pipeline` — a report named "sales_pipeline" (**colon**)
- `sp:rpt_sales_totals` — a stored procedure from `logic/stored_procedures.json` (**colon**)

- `folder:<code>` — a folder of this module (**colon**). Takes `"E"` only (enter the folder). The code is the one a menu names the
  folder by: the **module code** for the root folder, `<module>_<child>` below it, joined down the tree (`crm`, `crm_sales`,
  `crm_sales_east`). A `folder:` key naming no folder of the module, or carrying anything but `"E"` (an empty string included),
  fails validate, pack and install. The key matters only on a role granted to everyone (below): it says in which folders that role
  applies. On a role an admin assigns it grants nothing, since the assignment in a folder is what opens it: leave it out there.

> **Never write a `roles` map into `ui/folders.json`.** It is refused (the error names the `folder:` key to write instead). On upgrade,
> a folder right the package no longer declares is removed from the module's own roles. An ordinary role is still assigned per folder
> by the tenant admin (`user_role(user, role, folder)`); the package cannot do that, with or without a `folder:` key.

### A role everyone holds (`grantedTo`)

`"grantedTo": "everyone"` makes every signed-in user of the workspace hold the role, with no admin assignment. It is the only value; leave
the key out for an ordinary role. The old `"members": "*"` is **refused by name** (validate, pack, install, Studio publish). Such a
role applies only in the folders it has a right on, so it must hold **at least one `folder:` key** or it fails validate, pack and install.
Its entity rights hold only for the entities those folders list in `entities`, so a grant on an entity the folder does not list does nothing.

**Held by everyone, it gives entity and folder rights only.** Its `action:`, `report:` and `sp:` grants are accepted but not counted for a user who holds the role only because everyone does: the rights check (`get_object_rights`, `get_folder_object_rights` in dForge-core) gives such a user rights on entity and folder objects alone. They count only for a user the role is also assigned to: the user who installs the module is assigned every role of it, so the author's own test passes, and an admin can assign it like any role. So a self-service user can read and write their rows through such a role but cannot run an action through it (`action.execute` always needs `E`, and an action no role grants is refused), nor a report with a stored-procedure dataset (the `sp:` right is always checked). A report in a module with `"features": ["report-security"]` is closed to them too. Without that feature the `report:` right does not gate opening or running a report, so a query-dataset report stays open to anyone who can read its data; the one place it is still read is a record's report menu, which lists a report attached to the entity only for users with `E` on it. Give actions and guarded reports to an ordinary role the tenant admin assigns, or let a trigger do the work on the user's own write: a trigger's action is not checked against the user's `action:` right.

```json
"hr.self": {
	"description": "Every user: their own HR records",
	"grantedTo": "everyone",
	"rights": { "folder:hr_my": "E", "payslip": "S", "leave_request": "SIU" }
}
```

A self-service area ("My HR") is a `personal` folder (below) plus a role like this; see `patterns/own-card-role.md`.

`report:` and `sp:` also take a qualified form — `report:fin.ar_aging`, `sp:fin.rpt_ar_aging` — to
grant on a **dependency's** report or stored procedure. `action:` does not: the
installer resolves those within this module only, so a dotted one silently grants nothing.

> **Separator matters — colon for non-entity objects, dot only for cross-module entities.**
> Actions, reports and stored procedures are prefixed with a **colon**: `action:<code>`, `report:<code>`,
> `sp:<code>`. A **dot** is reserved for a cross-module *entity* (`module.entity`, e.g.
> `parties.party`). Writing `action.send_welcome` (dot) is **wrong** — the installer treats it as
> entity `send_welcome` in a module named `action`, finds nothing, and rejects the grant as an
> unknown object. Same-module entities are bare (`contact`). This matches every dForge-core
> module (`"action:submit_po": "E"`).

## Rules

1. **Use `"rights"`**, never `"entityRights"` (the wrong name is the most common mistake).
2. **Every module should define at least one role.** Without roles, tenant admins can't grant access to anyone.
3. **Create multiple roles for different user personas** — e.g. `sales_rep`, `sales_admin`, `sales_manager`.
4. **Never grant `D` (Delete) to a rep-level role** unless deletion is a normal part of their job. Audit trails prefer soft-delete or update.
5. **Always grant the admin role `SIUDC` on everything the module owns.**
6. **Action and report access** — grant `E` on specific action/report codes, or omit them entirely (defaulting to no access).
7. **A report with a `datasetType: "S"` dataset needs TWO grants** — `report:<code>` **and**
   `sp:<spCd>` for the stored procedure the dataset binds. `report.run` enforces the SP's own
   sec_object on top of the report's right, so granting only the report yields
   `PERMISSION_DENIED` on open. There is no recovery after install: the role-rights admin UI
   lists entities, actions and reports only, so a tenant admin cannot add an SP grant by hand.
   `dforge_module_pack` fails the build when a role grants such a report and no role grants
   the SP — for the module's own SP. A dependency's SP is left to install: its grant may
   ship with the dependency's own role, and rights are additive across the roles a user holds.

```json
{
    "sales.analyst": {
        "description": "Sales Analyst",
        "rights": {
            "opportunity": "S",
            "report:sales_totals": "E",
            "sp:rpt_sales_totals": "E"
        }
    }
}
```
8. **Folder access comes from the tenant admin assigning the role in a folder**, not from role rights. The one exception is a role with `"grantedTo": "everyone"`: it names its folders with `"folder:<code>": "E"` in its own `rights` (root code = module code, a child = `<module>_<child>`). Never write `roles` into `folders.json`. A folder only gives navigation: data access still comes from entity rights plus the folder's row filter.
9. **Don't grant a right on a reference's target just to make the name show up.** A reference column
   resolves its display value for anyone who can read the record carrying it — a read-only driver role
   with `S` on `trip` sees each trip's Vehicle name without any grant on `vehicle`. Grant `S` on the
   target only when the role should genuinely *browse* that entity, open its records, or when a view
   or formula navigates **through** the reference to another of its columns (`vehicle.plate_no`) —
   that still requires the right. Granting it for the name alone unlocks the entity as a full catalog
   everywhere, which is strictly more than intended.

## Folders (`ui/folders.json`)

Folders define the **folder tree** created when the module is installed. They declare which entities are available, default views, quick-add, and optionally **row-level filtering** and **subfolders**.

Lives in: `ui/folders.json`

### Simple example (CRM — flat, no subfolders)

```json
{
    "label": "Sales CRM",
    "description": "Customer relationship management and sales pipeline",
    "color": "#2196F3",
    "entities": {
        "account": { "viewName": "default", "quickAdd": true },
        "contact": { "viewName": "default", "quickAdd": true },
        "opportunity": { "viewName": "default", "quickAdd": true },
        "opportunity_line": { "viewName": "default", "quickAdd": false },
        "product": { "viewName": "default", "quickAdd": true }
    }
}
```

### Advanced example (WMS — subfolders with row filters)

```json
{
    "label": "Warehouse Management",
    "description": "Inventory, purchasing, and warehouse operations",
    "color": "#FF9800",
    "entities": {
        "warehouse": { "viewName": "default", "quickAdd": true },
        "product": { "viewName": "default", "quickAdd": true },
        "stock": { "viewName": "default", "quickAdd": true },
        "stock_movement": { "viewName": "default", "quickAdd": true },
        "purchase_order": { "viewName": "default", "quickAdd": true },
        "purchase_order_line": { "viewName": "default", "quickAdd": false }
    },
    "children": {
        "central": {
            "label": "Central Warehouse",
            "description": "Main distribution center",
            "color": "#2196F3",
            "inheritSecurity": true,
            "entities": {
                "stock": {
                    "viewName": "default",
                    "quickAdd": true,
                    "rowFilter": { "c": "warehouse_id", "o": "eq", "v": 2001 }
                },
                "stock_movement": {
                    "viewName": "default",
                    "quickAdd": true,
                    "rowFilter": { "c": "warehouse_id", "o": "eq", "v": 2001 }
                },
                "purchase_order": {
                    "viewName": "default",
                    "quickAdd": true,
                    "rowFilter": { "c": "warehouse_id", "o": "eq", "v": 2001 }
                }
            }
        },
        "east": {
            "label": "East Warehouse",
            "color": "#4CAF50",
            "inheritSecurity": true,
            "entities": {
                "stock": {
                    "viewName": "default",
                    "quickAdd": true,
                    "rowFilter": { "c": "warehouse_id", "o": "eq", "v": 2002 }
                }
            }
        }
    }
}
```

### Folder properties

| Property | Type | Description |
|---|---|---|
| `label` | string | Display name in sidebar |
| `description` | string | Shown in folder header |
| `color` | string | Hex accent color |
| `entities` | object | Entity membership (see below) |
| `children` | object | Subfolder definitions (same shape recursively) |
| `inheritSecurity` | boolean | Child inherits parent folder's role assignments |
| `personal` | boolean | A folder about the reader (own profile, pay slips, requests). Listed in the **My Work** space beside the tasks, left out of the folder tree. Presentation only: what the reader sees is decided by each entity's `rowFilter` and `viewName`. It must list its `entities`, each with a `rowFilter` that requires an `isCurrentUser` condition (the filter itself or a member of its top-level AND, directly or through one reference: `employee.user_id`), or validate, pack and install refuse it. |

### Entity membership properties

| Property | Type | Description |
|---|---|---|
| `viewName` | string | Entity view to bind — a key under the entity's `views` (see [Column-level security](#column-level-security-entity-views)), **not** a `ui/data_views.json` code. `"default"` means "no view" (full column set). |
| `quickAdd` | boolean | Show "+" quick-add button (`true` for main entities, `false` for detail/line items) |
| `rowFilter` | object | Row-level filter scoping which records are visible in this folder |

### Row filters (`rowFilter`)

Row filters use a compact filter object with:
- `c` — column code to filter on
- `o` — operator (`eq`, `neq`, `gt`, `lt`, `gte`, `lte`, `in`, `not_in`, etc.)
- `v` — value to compare against

This is how **row-level security** works in the module package — subfolders with `rowFilter` restrict which rows are visible. Users assigned to "Central Warehouse" only see stock where `warehouse_id = 2001`.

## Column-level security (entity views)

> Worked example: `dforge://example/column-security/` — one entity, two folders, two
> column sets. Its README walks the overrides and the ways a view fails the install.

Layer 2 of the model. A **entity view** is a named subset of an entity's columns, declared on the entity itself; a folder binds one per entity. Users working in that folder see **only** the columns the view lists — the rest are neither visible nor queryable there.

Two halves, both required:

| File | Key | Effect |
|---|---|---|
| `entities/<entity>.json` | `views.<viewName>.columns` | Declares the view and its column set |
| `ui/folders.json` | `entities.<code>.viewName` | Binds that view for this entity in this folder |

```json
{
    "fields": { "product_id": {}, "name": {}, "price": {}, "cost": {}, "quantity": {} },
    "views": {
        "accountant": {
            "columns": {
                "product_id": {},
                "name": { "flags": "V" },
                "price": { "flags": "VE" },
                "cost": { "flags": "V" }
            }
        },
        "storekeeper": {
            "columns": {
                "product_id": {},
                "name": { "flags": "V" },
                "quantity": { "flags": "VE" }
            }
        }
    }
}
```

```json
"entities": { "product": { "viewName": "accountant", "quickAdd": true } }
```

A write that names a column the folder's view does not mark editable is not an error when it also names editable ones: `data.update` writes the editable columns and drops the other silently. Alone it is refused with "No valid columns to update". The same user calling `/api/exec` with another folder as context gets that folder's view, or `ENTITY_NOT_ACCESSIBLE` when they hold no right there, so a read-only column holds only while the user has no manager right in a folder bound to a view where it is editable (rights and folders are additive).

The storekeeper folder cannot see `price` or `cost` at all — not on screen, not through a filter, not in an export.

**Per-column overrides** (all optional, each falls back to the entity-level value): `flags`, `orderNum`, `isNullable`, `editMask`, `displayFmt`, `refFilter`, `params`, `formula`. `{}` means "expose this column, override nothing".

> **An empty override is a value, not an absence.** The runtime merges view over entity with `COALESCE`, which skips NULL only — so `"flags": ""` means "no flags in this view" (a column neither visible nor editable) and `"params": {}` suppresses the entity-level params rather than inheriting them. Omit the key entirely to inherit — `"flags": null` fails schema validation. See `flags.md` for the flag letters.

> **`M` works in a view override too**, folding into that override's `isNullable`. Since a view writes no DDL, the requiredness is runtime-only — which is how a column nullable in the database is made mandatory inside one view: `{ "flags": "VEM" }`. The fold is one-directional: dropping `M` does not loosen the column, because `isNullable` still inherits. See `flags.md` → Per-view overrides.

`formula` lets one view compute a column differently from the entity — same DSL as a field's `formula`, and **only on a column the entity declares as `columnType: "F"`**; elsewhere the install fails, because there that field holds the SQL default and a view cannot change a physical column's `DEFAULT`. There is no per-view default value for a normal column. See `formulas.md`.

### Rules the installer enforces

Each of these is an install-time error, and each is silent at runtime if it slips through — which is why `dforge_module_validate` checks them offline:

- A column absent from `columns` is **hidden**. That is the mechanism, not an oversight.
- A view must list the entity's **primary key** — records are addressed by it. To keep it off screen, drop `V` from its flags instead of omitting it.
- A column code that doesn't exist on the entity, a view with **no columns**, the same column listed twice under different casing, or two views on one entity whose names differ only by case (a folder binds case-insensitively, so only one could ever be reached).
- Views must be declared on the entity's **own** module. An `extends` extension declaring `views` is rejected — a view enumerates the complete column set, which an extension does not own.
- A `viewName` that no view declares, or one naming a view with no columns, **fails the install**. It does not fall back: the fallback is the entity's full column set, so a typo would quietly *unrestrict* the folder.
- Columns removed from a view are reaped on upgrade — that is the security change the author asked for. Whole views are not: `entity_view` also holds tenant views from the card-layout editor, and the installer cannot tell them apart.

### `"default"` is the one exempt name

`"viewName": "default"` means **no view** (full column set) and declares nothing. It is what every shipped module writes, and what the runtime auto-creates for an entity reached without a folder binding — so it is exempt from the checks above. A module that really declares a view named `default` still gets it bound.

### Don't confuse the two "views"

| Term | Where | What it is |
|---|---|---|
| **Entity view** | `entities/*.json` → `views` | Column-level security (this section) |
| **Data view** | `ui/data_views.json` | A grid / kanban / calendar over an entity (`data-views.md`) |

`viewName` in `folders.json` binds the first. Menus' `dataViewCode` references the second.

There is no SQL-view entity. `isView` / `viewSql` are rejected at validate, pack and install: a view entity would duplicate the source entity's metadata, break when that module changes a column, and read around its row and column security. For a read-only slice use a data view (nav paths, `F` columns), a `G` total, the Query Builder, or a stored-procedure report — the last is the one way to show users a slice of an entity they have no rights on, behind an explicit `sp:` grant.

### When to use subfolders

- **Multi-location modules** (warehouses, offices, branches) — one subfolder per location, filtered by location FK
- **Multi-department modules** — one subfolder per department
- **Regional access** — filter by region/country column

For simple modules, a flat root folder (no `children`) is fine — just `label`, `color`, and `entities`.

## Common mistakes

- Using `"entityRights"` instead of `"rights"` — **wrong**.
- Using a **dot** for an action/report/folder (`action.send_welcome`) — **wrong**. Use a **colon**: `action:send_welcome`, `report:...`. A dot is only for cross-module *entities* (`fin.invoice`).
- Granting a bare action code (`send_welcome` with no prefix) — **wrong**, it's read as an entity and rejected as unknown. Prefix it: `action:send_welcome`.
- Mapping an object to an empty rights string (`"action:x": ""`) — **wrong**. To deny, **omit** the key entirely; to grant, use `"E"`.
- Using long names like `"read,write"` instead of `"SIU"` — **wrong**.
- Forgetting to define any role — module installs but no user can access anything.
- Granting `"D"` casually — delete should be rare.
- Trying to **revoke** rights with a second role — impossible. Rights are additive only.
- Inventing rights letters like `"R"` for read or `"W"` for write — **wrong**. Use `SIUD`.
- Putting folders in `security/` — **wrong**. It's `ui/folders.json`.
