# Menus Reference

Menus define the module's navigation tree. Shown in the sidebar when the module is installed.

Lives in: `ui/menus.json`

## Structure — root wrapper with `items`, then nested dictionaries with `children`

**The real format** (from all reference modules — CRM, HR, Fin, WMS):

```json
{
    "todo_menu": {
        "label": "Todos",
        "items": {
            "lists": {
                "orderNum": 1,
                "label": "Lists",
                "icon": "list-ul",
                "children": {
                    "all_lists": {
                        "itemType": "V",
                        "dataViewCode": "todo_list_grid",
                        "orderNum": 1,
                        "label": "All Lists",
                        "icon": "list-ul"
                    }
                }
            },
            "items": {
                "orderNum": 2,
                "label": "Items",
                "icon": "check2-square",
                "children": {
                    "all_items": {
                        "itemType": "V",
                        "dataViewCode": "todo_item_grid",
                        "orderNum": 1,
                        "label": "All Items",
                        "icon": "check-square"
                    }
                }
            }
        }
    }
}
```

Structure: **root key** → `label` + `items` → **section nodes** (with `children`) → **leaf nodes** (with `itemType` + data view/report code).

## Item types (leaf nodes only)

| `itemType` | Description | Required field |
|---|---|---|
| `"V"` | Data view | `dataViewCode` |
| `"R"` | Report | `reportCode` |
| `"D"` | Dashboard | `dashboardCode` |
| `"A"` | Action | `actionCode` |

**Section nodes** (with `children`) **omit `itemType`**. Only leaf items have it.

`dforge_menu_add` writes a view leaf with `dataViewCode`, a report leaf with `reportCode` (validated against `ui/reports.json`, `itemType: "R"`).

## Menu-level `folders`

A root menu may carry a `folders` array of folder codes (validated against `ui/folders.json`):

```json
"crm_menu": { "label": "Sales CRM", "folders": ["sales"], "items": { ... } }
```

Without `folders` the menu is linked to **every** folder. Set it with `dforge_menu_add({ folders: [...] })` on the root menu.

### Coverage rule (menus, folders, entities)

`module pack` requires every folder a menu is linked to to contain the entities behind every item of that menu (the entities of a leaf's data view, and of a leaf's report). A gap is one CLI error per (folder, entity, item). Two ways out: restrict the menu with `folders` so it links only to folders that hold its entities, or add the entity to the folder (`entities` in `ui/folders.json`). A pure container folder with no entity bindings is exempt. `dforge_module_validate` reports the gaps grouped per folder.

## Icons

In `ui/menus.json`, icons use Bootstrap icon names **without the `bi-` prefix**:

- `"graph-up-arrow"` (not `"bi-graph-up-arrow"`)
- `"people"` (not `"bi-people"`)
- `"briefcase"` (not `"bi-briefcase"`)
- `"receipt"`, `"building"`, `"calendar-event"`, `"box-seam"`, etc.

**Note:** This no-prefix rule applies to module menu definitions. In other contexts, such as action registration, the icon value may need the full Bootstrap class name **with** the `bi-` prefix (for example, `"bi-graph-up-arrow"`). Always follow the format required by the specific configuration you are editing.
See https://icons.getbootstrap.com/ for the full catalog. Common choices:

- `people` — users/contacts
- `briefcase` — work/business
- `building` — companies/accounts
- `cart` — sales/orders
- `graph-up` — reports/analytics
- `gear` — settings
- `receipt` — invoices/quotes
- `calendar-event` — activities/dates
- `box-seam` — products/items
- `kanban` — pipeline/board views

## Real example from CRM module

```json
{
    "crm_menu": {
        "label": "Sales CRM",
        "items": {
            "sales": {
                "orderNum": 1,
                "label": "Sales",
                "icon": "graph-up-arrow",
                "children": {
                    "leads": {
                        "itemType": "V",
                        "dataViewCode": "leads",
                        "orderNum": 1,
                        "label": "Leads",
                        "icon": "person-plus"
                    },
                    "opportunities": {
                        "itemType": "V",
                        "dataViewCode": "opportunities",
                        "orderNum": 3,
                        "label": "Opportunities",
                        "icon": "trophy"
                    },
                    "sales_pipeline_report": {
                        "itemType": "R",
                        "reportCode": "sales_pipeline",
                        "orderNum": 6,
                        "label": "Sales Pipeline Report",
                        "icon": "file-earmark-bar-graph"
                    }
                }
            },
            "customers": {
                "orderNum": 3,
                "label": "Customers",
                "icon": "people",
                "children": {
                    "accounts": {
                        "itemType": "V",
                        "dataViewCode": "accounts",
                        "orderNum": 1,
                        "label": "Accounts",
                        "icon": "building"
                    },
                    "contacts": {
                        "itemType": "V",
                        "dataViewCode": "contacts",
                        "orderNum": 3,
                        "label": "Contacts",
                        "icon": "person-lines-fill"
                    }
                }
            }
        }
    }
}
```

## Required rules

1. **Root wrapper key** (e.g. `"crm_menu"`) with a `label` and `items` property.
2. **`items`** contains the section nodes, **not** direct leaf items at the top level.
3. **`dataViewCode`**, not `viewCode`. The wrong name silently fails.
4. **Section nodes have `children`**, leaf nodes have `itemType` + code.
5. **`orderNum` controls display order** within a level.
6. **`label` is required** on every node.
7. **`icon` is optional** but recommended. Use Bootstrap icon names **without** `bi-` prefix.
8. **Dropping a module's own folders on upgrade.** `ui/folders.json` decides: while it stays, every folder stays (dropping one folder from several removes nothing). Already-installed versions are cleaned on the next install of the module (a new version or `--force`).
   - **Entities-only module:** remove both `ui/folders.json` and `ui/menus.json` (and the views that only they reached). On upgrade the platform removes the module's folders with their menu, role assignments, folder settings and entity links — the same state a fresh install of that version gets. Menu items a user created in the app are kept, and the menu goes only once it is empty.
   - **Bridge module:** remove `ui/folders.json` and keep `ui/menus.json`, merging into the host's sections. On upgrade the module's old folders go after its items are merged, and its old menu goes once it is empty; the merged items stay in the host's menu. Role assignments on the removed folders go with them — reassign users to the host's folder yourself. A bridge whose host menu is missing keeps the one folder it links for itself, at the module code's path, with its role assignments.
   - **What a bridge's menu may merge into.** Only a module with no `ui/folders.json` merges, and only when its menu `label` equals the host menu's label (`Sales CRM`) and each item sits under a **section the host already has**, matched by label (`Sales`, `Customers`). A section the host lacks is skipped with a warning and its items are not added; a different menu label gives the module its own folder and menu. A module that declares folders always gets its own menu.
   - **Upgrading the host:** the host's own upgrade keeps the items a bridge merged into its menu (items opening another module's view or report, and the groups above them). When the host's new version declares an item of the same label, type and place as a kept one, the kept one is filled again instead of a second being added beside it. A section the host's new version no longer declares stays while a bridge's items are in it.

## Common mistakes

- Skipping the root wrapper (no `{root_key: {label, items}}`) — **wrong**. All reference modules use this structure.
- Using arrays like `"children": [...]` — **wrong**. Must be a dictionary.
- Using `viewCode` instead of `dataViewCode` — **wrong**.
- Putting `itemType: "V"` on a section node with `children` — **wrong**. Omit `itemType` on sections.
- Using `"bi-people"` as the icon — **wrong in module menus**. Use `"people"` (no prefix).
- Forgetting `label` — **required**.
- Putting leaf items directly inside `items` without a section wrapper — **technically works** but doesn't match conventions.
