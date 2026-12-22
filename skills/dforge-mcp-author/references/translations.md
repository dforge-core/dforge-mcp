# Translations Reference

dForge modules support multi-language translations for user-facing labels — entity names, field labels, view titles, folder names, menu items, action labels and params, and report params/dataset captions.

Lives in: `translations/<locale>.json` for each **non-English** locale (e.g. `translations/de-DE.json`, `translations/uk-UA.json`)

Locale codes use the `ll-CC` format (language-country): `de-DE`, `uk-UA`, `fr-FR`, `es-ES`, etc.

## English is the base — and it lives in the definitions

Install **never reads** `translations/en.json` or `translations/en-*.json` (`ModulePackage.ReadTranslationFiles` skips them). The English UI shows the text written in the definitions themselves, so an English-only module ships **no** `translations/` folder, and a translated module ships one file per locale in `supportedLocales` and nothing for English. An `en-US.json` is dead weight: its labels are never applied, and the English UI keeps showing whatever the definitions say — which is how a module ends up displaying long service descriptions as labels. `dforge_module_validate` warns about such a file; `dforge_translation_sync` refuses to write one.

Where each object's English text lives (what install shows, `label ?? description ?? code` where both exist):

| Object | English text | Notes |
|---|---|---|
| Entity | `description` in `entities/<e>.json` | |
| Field | `description` on the field | trait columns take theirs from the trait |
| Data view | `label`, else `description` | with both, `description` is the tooltip |
| Folder | `label`, else `description` | |
| Menu / menu item | `label`, else `description` | |
| Action | `label`, else `description` | an action param: its `description` |
| Report | `label`, else `description` | |
| Stored procedure | `description`; a result column: its `label` | |
| Print template | `description` | `label` is rejected by the schema |
| Setting | `description` | |
| Role | `description` | `label` is rejected by the schema |
| Column domain | `description` | |
| Register | `label` | |

Keep these short **labels** — "Product", "Storekeeper" — not explanations. Notes such as a legacy table name or "(in Ukrainian)" belong in docs or comments: whatever the field holds is the UI text.

## Structure

Translation files mirror the module's content structure. Each translatable object has a `label` (and optionally `desc` for description):

```json
{
    "entities": {
        "contact": {
            "label": "Contact",
            "desc": "People at accounts",
            "fields": {
                "contact_id": { "label": "Contact ID" },
                "first_name": { "label": "First Name" },
                "last_name": { "label": "Last Name" },
                "email": { "label": "Email" },
                "phone": { "label": "Phone" },
                "account": { "label": "Account" },
                "owner_id": { "label": "Owner" },
                "created_date": { "label": "Created Date" },
                "last_updated": { "label": "Last Updated" },
                "activities": { "label": "Activities" }
            }
        }
    },
    "folders": {
        "crm": { "label": "Sales CRM" }
    },
    "roles": {
        "crm.admin": { "label": "CRM Administrator" },
        "crm.sales-rep": { "label": "Sales Representative" }
    },
    "views": {
        "contacts": { "label": "Contacts", "desc": "People associated with customers" },
        "contacts_list": { "label": "Contact List" },
        "contacts_gallery": { "label": "Contact Cards" }
    },
    "menus": {
        "crm_menu": {
            "label": "Sales CRM",
            "items": {
                "customers": { "label": "Customers" },
                "contacts": { "label": "Contacts" }
            }
        }
    },
    "actions": {
        "create_quote_from_opp": {
            "label": "Create Quote",
            "desc": "Create a draft quote from this opportunity",
            "params": {
                "discount_pct": { "label": "Discount %" }
            }
        }
    },
    "reports": {
        "sales_pipeline": {
            "datasets": {
                "opportunities": { "caption": "Open Opportunities" }
            },
            "params": {
                "min_amount": { "label": "Minimum Amount" }
            }
        }
    }
}
```

## Top-level sections

| Section | Translates | Keys are |
|---|---|---|
| `entities` | Entity labels (`label`, `desc`), all field labels and card-layout section headings | Entity codes → `{ label, desc, fields: { field_code: { label } }, columnGroups: { section_code: { label } } }` |
| `folders` | Folder labels | Folder codes (root folder key from `ui/folders.json`) |
| `roles` | Role display labels | Role codes (keys from `security/roles.json`, already module-qualified — e.g. `crm.admin`) → `{ label }` |
| `views` | Data view labels and descriptions (`label`, `desc`) | View codes (keys from `ui/data_views.json`) → `{ label, desc }` |
| `menus` | Menu labels: the root plus every section/leaf | Menu root key → `{ label, items: { item_code: { label } } }`. `items` is **FLAT**: every section and leaf code sits directly under the root (`menus.<menu>.items.<code>.label`); the schema forbids nested `items` inside an item |
| `actions` | Action labels, descriptions, param labels **and param dropdown option labels** | Action codes (keys from `ui/actions.json`) → `{ label, desc, params: { param_cd: { label, options: { value: … } } } }` |
| `reports` | Report `label` and description (`desc`), dataset captions, param labels **and param dropdown option labels**, and **panel titles** (opt-in) | Report codes → `{ label, desc, datasets: { ds_cd: { caption } }, params: { param_cd: { label, options: { value: … } } }, panels: { "<title as authored>": "<translation>" } }`. A report's description is translated by `desc`; the key `description` is rejected by the schema |
| `storedProcedures` | The procedure's own name (the report editor's source picker lists it) and its result-column headers (`logic/stored_procedures.json`), shared by every report bound to it | Procedure codes → `{ label, columns: { column_cd: { label } } }` |
| `export_templates` | Excel export template names, as the grid's Export menu shows them | Template codes (keys from `ui/export_templates.json`) → `{ label }` |
| `print_templates` | Print template titles, as the Print menu shows them | Template codes (keys from `ui/print_templates.json`, snippets excluded) → `{ label }` |
| `entities.<e>.constraints` | Check/unique constraint violation messages (opt-in — warned, not enforced) | Constraint codes → `{ message }` under the owning entity |
| `messages` | DSL `info` / `warn` / `error` / `exit` texts (opt-in — warned, not enforced) | Exact English text → translated text |
| `entities.<e>.fields.<f>.options` | Dropdown/radio/flags **option labels** (opt-in) | Option `value` → localized label (string) or `{ label, icon, color }` |
| `domains` | Column domain labels **and** their shared option labels (opt-in) | Domain codes → `{ label, options: { value: … } }` |

### Descriptions need a `desc` (warned, not enforced)

A `description` shown beside a `label` is translated by `desc`, not by `label`: the line under a data view's title (`views.<code>.desc`), an action button's tooltip (`actions.<code>.desc`), a report's description (`reports.<code>.desc`), a setting's help text (`settings.<code>.desc`) and a register's description (`registers.<code>.desc`). Completeness enforces only labels, so a missing `desc` installs and the reader of that locale sees the English text. With `supportedLocales`, `module pack` and `dforge_module_validate` warn once per missing key, naming `translations/<locale>.json`, the key and the English text; install does not report it (core #1832). A data view that has only `description` (no `label`) uses it as its label and needs no `desc`. Whenever you write a `description` on one of these, add `desc` to every locale file in the same step.

An empty `"desc": ""` is not a fallback: it is stored and the reader sees no description at all. Leave the key out to show the English text; pack and validate warn about an empty one separately.

### Constraint violation messages ARE translatable (opt-in)

A check/unique constraint declares a user-facing `message` in the entity JSON (`constraints.<name>.message`). That message is the **base/fallback text**. To localize it, add a per-locale override under `entities.<entityCd>.constraints.<constraintName>.message`:

```json
"entities": {
    "employee": {
        "constraints": {
            "chk_salary_positive": { "message": "Gehalt muss positiv sein" },
            "UQ_employee_code":    { "message": "Mitarbeiter-Code muss eindeutig sein" }
        }
    }
}
```

- The server resolves the message with culture fallback — **per-locale override → base message from the entity JSON**. `EntityMetadataLoader` reads `COALESCE(culture_res.label, resource.label, entity_constrains.description)`, so the same override surfaces on the client pre-save `CheckConstraints` validator and the server DB-violation (23514) path.
- **Opt-in, never mandatory** (unlike roles/labels, which completeness *enforces*). If the manifest lists `supportedLocales` and a constraint `message` has no override for one of those (non-English) locales, install emits a **non-fatal warning** naming the missing `entities.<e>.constraints.<c>.message` keys (printed by the CLI, returned in the marketplace install response). Install still commits with the base message as the fallback. `dforge_module_validate` surfaces the same gap pre-flight as a warning.
- Only constraints that declare a `message` are scanned; English (`en`/`en-*`) is the base and is never warned; extension entities (`"extends": "..."`) are skipped — their constraint translations belong with the foreign module's files.

### Dropdown option labels ARE translatable (opt-in)

The `options` on a `dropdown`/`radio`/`flags` column are the **base (fallback) labels**, and they are the English UI — write plain English there (`"Active"`), never a bilingual `"Active (Актив)"`. To translate the labels a user actually sees, add an `options` map next to the field's `label`, keyed by the option's **value** (the stored code). Prefer the **string** form (`"active": "Активний"`): the `{ label, … }` form is valid, but the VS Code extension's translation panel counts it as missing, and `module validate` does not check option translations at all. An option list several columns share belongs in a column domain, translated once under `domains.<code>.options`.

```json
"entities": {
    "position": {
        "fields": {
            "status": {
                "label": "Status",
                "options": {
                    "on_hold": { "label": "In Wartestellung", "color": "#f90" },
                    "draft":   "Entwurf"
                }
            }
        }
    }
}
```

- An override is a **partial merged over the base** — a bare string is shorthand for `{ "label": … }`; any field it omits (icon/color) falls through to the authored option. Only `label`, `icon`, `color` are translatable; **`value` is the stored code and is never translated** (translations match on it).
- **Opt-in, never mandatory** — an option with no override keeps its authored label; nothing warns or fails.
- Resolved once at metadata-load time and cached per culture, so the localized labels show up identically in the grid, the form, **and** print templates (`_fmt.<col>` / bare field refs) — which previously always rendered the base English label.
- `optionSets` conditional narrowing is unaffected: it filters by `value`, which translation never touches.

### Column domain labels + options ARE translatable (opt-in) — and shared

If a column uses a **domain** (see `column-domains.md`), translate the domain **once** under a top-level `domains` section — its label and per-option labels then flow to *every* column that references it, instead of once per column:

```json
"domains": {
    "doc_status": {
        "label": "Belegstatus",
        "options": { "draft": "Entwurf", "posted": { "label": "Gebucht", "color": "#0a0" } }
    }
}
```

- Keys are domain codes from this module's `domains.json`. The `options` map uses the same value-keyed, partial-override shape as field options above.
- This is the whole point of domains for localization: the shared option list is authored and translated in one place. Don't also translate the consuming columns' options — they inherit from the domain. **Nor the params bound to it** — an action or report parameter declared as `domain <domainCd>` inherits from the same place.

### Action / report PARAM option labels ARE translatable (opt-in)

A `dropdown` **parameter** carries per-value labels exactly like a column, and translates them under an `options` map next to the param's `label`:

```json
"actions": {
    "distribute_payment": {
        "params": {
            "payment_method": {
                "label": "Zahlungsart",
                "options": {
                    "bank_transfer": { "label": "Überweisung" },
                    "cash": "Bar"
                }
            }
        }
    }
}
```

- Same shape and rules as field options: value-keyed, partial override merged over the base, bare string = `{ "label": … }`, only `label`/`icon`/`color` translatable, `value` never.
- The same section works for `reports.<report_cd>.params.<param_cd>.options`.
- A param may translate **only** its options and keep the authored caption — omit `label`.
- **This requires base labels in the DSL.** `options=bank_transfer,cash` stores bare codes, and the dialog shows `bank_transfer` in *every* locale including English until you write `options=[bank_transfer:Bank transfer, cash:Cash]` (or the JSON object form). See `action-dsl.md`.
- **Prefer a domain.** If the param's choices are the same list a column uses — which they usually are, since the value normally ends up written to that column — declare the param as `domain <domainCd>` and skip this section entirely: it inherits the domain's translated options. Reach for per-param `options` only when the list belongs to that one parameter and matches no column.

### Report panel titles (opt-in)

A report panel has no code, so its title is translated by the title itself: under `reports.<report_cd>.panels`, the key is the panel's `title` exactly as written in `ui/reports.json` `layout.panels[]`, the value the translation. Not required by `module pack` / `validate`. A user's saved layout keeps translating as long as the panel still carries the authored title; a panel the user renamed shows as typed. Changing a panel's authored title orphans its translations — update the keys with it. Translations are written at install, so a module ships them with a version bump.

### Action messages ARE translatable (opt-in)

The text an action passes to `info()`, `warn()`, `error()` or `exit()` is the base text **and the key**. Translate it under `messages` in each non-English file, keyed by the exact English text; `{name}` placeholders are filled from the call's second argument (`exit()`: third, after the level) and may be reordered:

```json
"messages": {
    "Item processed successfully": "Товар успішно оброблено",
    "Recount completed: {count} line(s) checked": "Перерахунок завершено: перевірено рядків — {count}"
}
```

- Lookup is in the **action's own module** (a bridge module's action uses the bridge's `messages`), in the user's language; a queued action uses the language of the user who queued it, a scheduled job the workspace default. No entry → the English text. Needs platform 1.26.0.
- A message joined from text and values (`'Bill ' + [bill_number]`) cannot be translated — rewrite it with placeholders.
- A link label must be data (a record number), not a word: links are placed after translation.
- **Opt-in, never mandatory.** With `supportedLocales`, install and `dforge_module_validate` warn about untranslated and joined messages; both always warn about `messages` entries no script uses (an English wording change leaves one behind) and about placeholders with no value. `dforge_translation_sync` adds every fixed message text to the non-English files.

### Seed data rows are NOT translated

Translation files cover definitions (labels, options, domains, messages, reports, settings), not data. A seed row's text is stored once, as written, and `dforge_translation_sync` does not list it. A fixed list whose labels must be translated (a 1–5 scale, a category list) is a dropdown or a column domain with option labels, not a seeded lookup entity.

### Roles ARE translated — and completeness is enforced

Role labels are **required and localized** (this changed — older docs said roles were skipped; they are not). `SecurityRegistrar` gives every role a `res_id`, so `TranslationRegistrar` wires the role label exactly like entities/views/menus:

```json
"roles": {
    "crm.admin":      { "label": "CRM Administrator" },
    "crm.sales-rep":  { "label": "Sales Representative" }
}
```

- **Keys are the role codes** from `security/roles.json` — already module-qualified (e.g. `crm.admin`, `crm.sales-rep`). They match `module_role.name`.
- **Value is `{ "label": ... }`** — the localized display name. It supersedes the `description` from `roles.json` in that locale; `description` is the English text.
- **Completeness is enforced.** `TranslationCompletenessValidator` requires `roles.<code>.label` for **every** role in `security/roles.json`, in **every** translation file install reads — each locale in `supportedLocales`. A missing role label fails install with `Label for role '<code>'.` English needs nothing here: it is the role's `description`.

### Card layout headings and tabs

A `columnGroup` section of `ui/card_layouts.json` that has a `label` is translated under `entities.<entity>.columnGroups.<section_code>.label`, and **completeness is enforced** for the module's own entities (a layout on another module's entity cannot be translated from here). A tab of a `tabGroup` has no title of its own:

- a tab of type `section` shows that section's heading, so the section **must have a `label`** and must exist in the layout — `module pack` refuses a tab that would show its code (`details` on the tab bar, in every language) or no content;
- a tab of type `set` shows the set column's label, which is the column's own `entities.<e>.fields.<column>.label`.

### Export template names ARE translated — and completeness is enforced

```json
"export_templates": {
    "invoices": { "label": "Rechnungen" }
}
```

- **Keys are the template codes** from `ui/export_templates.json`; the English name is the template's `description` (the code when it has none). A code the module does not declare is ignored.
- **Required for every `supportedLocales` entry.** `module pack` and `dforge_module_validate` refuse a missing one: `Name of Excel export template '<code>', as the grid's Export menu shows it.` Install only warns and shows the English name.

### Print template titles ARE translated — and completeness is enforced

```json
"print_templates": {
    "quote":    { "label": "Angebot" },
    "delivery": { "label": "Lieferschein" }
}
```

- **Keys are the template codes** from `ui/print_templates.json`; the English title is the template's `description`. A `snippet` has no title: it needs no key, and one written for it is ignored, as is a code the module does not declare.
- **Required for every `supportedLocales` entry.** `module pack` and `dforge_module_validate` refuse a template with no title in a locale: `Title of print template '<code>', as the Print menu shows it.` Install only warns and shows the English title, so a package packed before the rule still installs.
- A title the user renamed in the template editor shows as typed until the module is installed again.

`settings` **is** translated: completeness is checked for each declared locale (ship `settings.<cd>.label`), and the setting's English text is its `description` in `settings.json` — the registrar never reads a `label` there.

## German example (de-DE)

```json
{
    "entities": {
        "contact": {
            "label": "Kontakt",
            "desc": "Personen bei Konten",
            "fields": {
                "contact_id": { "label": "Kontakt-ID" },
                "first_name": { "label": "Vorname" },
                "last_name": { "label": "Nachname" },
                "email": { "label": "E-Mail" },
                "phone": { "label": "Telefon" },
                "account": { "label": "Konto" },
                "owner_id": { "label": "Besitzer" },
                "created_date": { "label": "Erstellt am" },
                "last_updated": { "label": "Zuletzt aktualisiert" }
            }
        }
    },
    "folders": {
        "crm": { "label": "Vertrieb CRM" }
    },
    "roles": {
        "crm.admin": { "label": "CRM-Administrator" },
        "crm.sales-rep": { "label": "Vertriebsmitarbeiter" }
    },
    "views": {
        "contacts": { "label": "Kontakte", "desc": "Personen, die mit Kunden verknüpft sind" }
    },
    "menus": {
        "crm_menu": {
            "label": "Vertrieb CRM",
            "items": {
                "customers": { "label": "Kunden" },
                "contacts": { "label": "Kontakte" }
            }
        }
    },
    "actions": {
        "create_quote_from_opp": { "label": "Angebot erstellen" }
    }
}
```

## Manifest declaration

Non-English locales are declared in `supportedLocales` (an array of `ll-CC` tags) — **not** a `translations` object. The manifest schema has no `translations` key and rejects it (`additionalProperties: false`). Translation files are auto-discovered at `translations/<locale>.json`. Do **not** list `en`/`en-US` in `supportedLocales` and do not ship an English file — English is the definitions' own text (see above); the schema rejects `en`/`en-US` entries.

```json
"supportedLocales": ["de-DE", "fr-FR"]
```

Every listed locale MUST have a matching `translations/<locale>.json` with a label for each translatable resource, or install fails completeness validation.

### The README in each language
`README.md` is the English storefront page. For every non-English locale in `supportedLocales`, add `translations/README.<locale>.md` (same code as the JSON beside it, e.g. `README.de-DE.md`). The marketplace page, dforge.io and the installed module's own pages (its folder page and Administration → Modules) show it to a reader of that language (`de` finds `de-DE`) and fall back to `README.md` for any other. A module installed before core #1773 shows its translated README after a reinstall or an upgrade. A missing file is a **warning** at `module pack` / `module validate` (`No README for de-DE: readers in that language get the English page`), never an error. Keep image and `assets/` paths as in `README.md` (relative to the package root, so one set of diagrams serves every language), leave callout markers (`> [!NOTE]`) and code untranslated, and take entity, action and role names from the locale's JSON so the page uses the words of the UI. The card text (`shortDescription`) is not translated.

### Stored-procedure names and column headers

A procedure with a `description` also needs `storedProcedures.<sp_cd>.label`, its name in the report editor's source picker; `module pack` / `module validate` require it for each non-English supported locale, install only warns. A result column's header belongs to the procedure, not to a report. `module pack` / `module validate` require one `storedProcedures.<sp_cd>.columns.<column_cd>.label` per declared column for each non-English supported locale; install only warns (also when a translation names a column the module lacks). A dataset's `columnsDef` label is a literal and overrides it, so leave the label out to keep the column translated.

### Keys naming nothing

A key for a view, folder, menu, action, report, setting, print/export template or stored procedure the module does not declare is ignored, and install logs a warning (pack does not refuse it). It is a typo or a leftover of an item that moved to another module: delete it, and translate an item in the module that declares it. Views, folders, menus, reports and settings match ignoring case; the rest match exactly. Needs core with admin 1.45.1.

## Rules

1. **English is the definitions' text** — no `en-US.json`. Write a short English label into each definition (see the table above); other languages fall back to it for missing keys.
2. **Locale format is `ll-CC`** (e.g. `de-DE`, `uk-UA`, `fr-FR`) — language code + country code, hyphen-separated.
3. **Translate everything user-visible**: entity labels, every field label (including trait-provided fields like `created_date`, `last_updated`), view names, menu items, action labels, **role labels (required — completeness-enforced, `roles.<code>.label` for every role in every declared locale)**, setting labels, folder names.
4. **Include virtual columns** (references, sets, formulas) in field translations — they appear in the UI just like physical columns.
5. **Menu translations are FLAT** — root key → `items` → one entry per item code (sections and leaves alike), never nested `items` inside an item. Item codes must be unique across the menu for this reason.
6. **Missing keys fall back** to the definition's English text, then to the raw code name. So it's safe to ship partial translations — untranslated items show in English rather than breaking.
7. **Don't translate column codes** — only the `label` values. Codes stay as-is in all languages.
8. **File naming**: `translations/<locale>.json` (e.g. `de-DE.json`) — each non-English file must match a locale listed in `supportedLocales`.
9. **Constraint messages are opt-in** — localize them under `entities.<e>.constraints.<c>.message` when you want a per-locale violation message; otherwise the base `message` from the entity JSON is used. Missing overrides warn (non-fatal), they don't fail install. See "Constraint violation messages ARE translatable" above.

## When to create translations

- **Never** create `translations/en-US.json` — install skips it. Give every definition a short English label instead, so nothing falls back to a column code.
- **On request** create additional languages: declare them in `supportedLocales` (`dforge_manifest_set`) and run `dforge_translation_sync`, which seeds each file from the definitions' English text for you to translate in place. It covers entity/field labels, views, flat menu items, roles, folders, settings, actions **and their param labels**, reports (label, param labels, dataset captions), registers, constraint messages and dropdown option labels. `prune: true` removes only orphaned keys. It also lists action messages that join text and values, which cannot be translated as one string.
- **Include all fields** in each language file, including trait-provided fields (`created_date`, `last_updated`, `created_by`, etc.) — users see these columns and they need labels.
