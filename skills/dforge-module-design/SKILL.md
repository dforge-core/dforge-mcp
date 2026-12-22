---
name: dforge-module-design
description: Phase 0 of dForge module authoring — module identity, requirements intake, the design document, and pre-scaffold validation. Use when starting a NEW dForge module, or when dforge_module_plan reports a currentPhase of 0a/0b/0c/0d. Produces CLAUDE.md, docs/REQUIREMENTS.md, docs/DESIGN.md and docs/VALIDATION.md, and ends by unlocking dforge_module_create. Do not use for building entities or views — that is dforge-module-build.
---

# dForge module — Design (Phase 0)

You are designing a module **before any code exists**. The output is four
documents. Nothing here creates entities, views, or JSON artifacts.

Phase 0 is driven by the **`dforge_module_plan`** tool: call it, ask what it
returns, write what it tells you to write. It is the source of truth for the
question lists, the design template, the gap checks, and the gate — don't
re-derive them from memory.

> **Prerequisite:** you should have arrived here from `dforge-mcp-author` after
> `dforge_module_plan({ action: "check", moduleDir })` reported a Phase 0
> `currentPhase`. If you haven't made that call yet, make it now.

> **When a reference and a tool disagree, find out which side is behind.** The
> installed skills are a copy (`~/.claude/skills`) that carries no version and is not
> checked against the server at runtime. A reference that contradicts what a tool
> returns, or names a limit the tool does not have, has three possible causes:
> - **The MCP server is behind.** Check this first: `dforge_module_plan({ action: "check", moduleDir })`
>   returns `serverVersion`; compare it with `npm view @dforge-core/dforge-mcp version`. No
>   `serverVersion` in the answer means a server older than 0.2.75. If the published
>   version is newer, the user upgrades the server, then reinstalls the skills from
>   it. Until then the installed skills may be the newer side, so do not overwrite them.
> - **The server is current and the skills copy is behind** (the usual case after an
>   upgrade). Compare the reference with the server's own copy
>   (`dforge://reference/<name>`). A difference then means the installed copy is the old
>   one: ask the user to run `npx -y -p @dforge-core/dforge-mcp dforge-install-skills`.
> - **The server is current, both copies match, and the reference is still wrong.** That
>   is a docs defect: mark the point **unverified** in Gaps & Proposals and tell the user
>   (see *No "to confirm in Phase N"* below).
>
> A feature the target tenant refuses although the tools accept it is a third version,
> the platform's: a reference names the platform version a feature needs where it
> matters. Do not ask for a reinstall before knowing which of these it is.

## The loop

| Sub-phase | You do | Then call |
|---|---|---|
| **0a** Identity | Ask the 5 returned questions, ONE at a time | `write_identity` with `apply: true` (the tool writes `CLAUDE.md`; without `apply` write the returned file yourself before the next call) |
| **0b** Intake | Ask the returned questions in free-form prose; write `docs/REQUIREMENTS.md` to disk; get an explicit YES | `write_requirements { userConfirmed: true }` |
| **0c** Design | Draft `docs/DESIGN.md` from the returned `designTemplate` covering all 8 `designItems`; run the write-path check, then the gap scan; write to disk; get an explicit YES | `write_design { userConfirmed: true }` |
| **0d** Validate | `validate` (structural) → evaluate the returned `semanticChecks` against the docs → `validate` again with `checkResults` | unlocks `readyToScaffold: true` |

After every user answer: **restate what you understood and confirm** before
moving on.

Pass `apply: true` on every `dforge_module_plan` call that returns files, so
`CLAUDE.md` and `docs/phase.json` are written for you. Without it, write the
returned files to disk BEFORE the next call (the next call reads them). Never run
two `dforge_module_plan` calls in parallel.

## Document-write ordering (the one exception to preview-first)

For `REQUIREMENTS.md` and `DESIGN.md` you **write the file to disk first**, then
ask the user to review the file and reply YES — do not paste the full document
into chat. Give them a short orientation instead: section headings, counts, and
gap status ("No gaps" or a one-line list).

On a change request, **edit the file directly** with targeted edits, summarize
the change in one line, and ask again. Loop until they confirm.

`userConfirmed: true` means the user actually said yes to the written file. The
tool has no way to check that — it is on you.

## 0b intake — guardrails the tool can't enforce

**Free-form prose only.** Ask every 0b question as a plain sentence. Do **NOT**
use `AskUserQuestion`, picker UIs, multiple-choice tabs, or any predefined-option
tool. Predefined buckets bias the answer into your taxonomy and destroy the verbs
Phase 5 needs to derive roles. Resume normal tool use in Phase 1.

Forbidden picker variants that have leaked before: _"Single role / Two roles /
Three+ roles"_; _"admin / manager / user / viewer"_.

**Capture user types as verb-form sentences, never role labels.** Write each as
`<descriptor of the person> <verb phrase>`:

✅ Good:
```
- Anyone in the company submits purchase requests and tracks their own.
- Department managers approve or reject pending requests for their team.
- Buyers in procurement manage suppliers, collect quotes, and issue purchase orders.
```

❌ Bad (role-noun headings pre-commit Phase 5 to exactly those roles):
```
- **Requester** — submits purchase requests
- **Approver** — approves pending requests
```

Push back on verb-less answers: "admins and users" → _"What does an admin do
that a user can't?"_

**Hard forbidden in 0b:** role codes (`<code>.admin`), role-noun bullet heads, a
rights matrix, or a "Target user roles" section. Roles are derived from entities
plus verbs in Phase 5 — and entities don't exist yet.

**But do capture access needs.** After the user-type verbs, ask per user type:
_"What must they be able to reach to do this work, and what must they NOT see or
change?"_ Write the answers in `docs/REQUIREMENTS.md` under **`## Access Needs`**,
one bullet per user type — `needs: …` / `must not: …`, verb-led, still no role
codes. Define each id once: refer to a user type by its `U-` id inside the sentence, never at the start of a bullet (a leading `U-1` counts as a second definition); new access needs get `P-` (permission) or `V-` (visibility) ids so a matrix row can cite them.
This is what the Permissions Matrix in 0c and the Phase 5 check are measured
against; `dforge_module_plan validate` warns when the section is missing.

**And capture outputs.** Ask what the module must *produce*, not only what people
do on screens: printed documents (hire/dismissal orders, contracts, acts,
invoices), management and statutory reports (tax, accounting), data exports
(Excel/CSV/XML, to another system), feeds and mails. For each, ask: who receives it,
in what format, how often or on what event, and **ask for a real sample or the
regulatory form it must follow** — a sample is the only reliable source of the
fields. Write them in `docs/REQUIREMENTS.md` under **`## Outputs`**, ids `O-1`,
`O-2` …, one bullet each (or `None` when it is screens only). Do not guess legal
forms from memory: a regulatory report or a labour order has exact fields, a form
version and a signatory — ask for them, and if the user has none yet, record that
as a Gap instead of inventing the layout.

### Requirements gap scan

Run before writing `REQUIREMENTS.md`. Surface each finding inline as
**"Gap:** … **Proposal:** … Confirm or change?"**

- **Approval recovery** — is a reject terminal, or can it be re-submitted?
- **Audit depth** — does the user need to record *who* changed each row, not just
  when? Only then `audit-full`. And if such an entity is also seeded, every seed
  record must set `created_by`/`last_updated_by: 0` (the System user) — otherwise
  use plain `audit`.
- **Integration codes** — the exact `module.entity` codes for anything external.
- **Implied-but-unnamed entities.**
- **Reference-number scale** → does it need a number sequence?

## 0c design — every mechanism comes from the references

The design is where the platform mechanisms are chosen: a trigger or an action, a
check constraint or a refusal, which role and folder, a report or a data view. Each
choice is a claim about the platform, and a wrong one is the most expensive backtrack
there is. So the design skill **does** need the platform detail, for the mechanisms it
picks: before a mechanism goes into `DESIGN.md`, read its reference.

| The design uses | Read |
|---|---|
| a trigger (`before_*`, `insert`/`update`, `async`) | `action-dsl.md` § Write paths and § Before-write triggers; `dforge://schema/triggers` |
| an action or a job writing other records | `action-dsl.md` § Data operations, § Atomicity; `jobs.md` |
| `canExecute` | `action-dsl.md` § `canExecute:` |
| roles, folders, a role granted to everyone, row filters, entity views | `security.md`, `filters.md`, `patterns/own-card-role.md` |
| a column only scripts may write | `flags.md` (`E`, and the two insert exceptions) |
| a formula or a total over children | `formulas.md`, `column-types.md` |
| a report, a stored procedure, report rights | `reports.md`, `queries.md`, `manifest.md` § Feature opt-ins |
| a data view, kanban, matrix | `data-views.md` |
| seed data, translated values | `translations.md` |
| a notification | `action-dsl.md` § Messaging |
| a setting | `settings.md` |

**Write paths.** A rule holds only on the write paths its mechanism reaches: a grid or
API edit, an action's own write, or a DSL / job / import / seed write, and deletes
(including the ones a foreign key cascades). Read `action-dsl.md` § Write paths and name
the paths for every rule in Rules & Constraints. A rule that must hold on a DSL or job
write is a database constraint, or every script that writes the column says how it
enforces it.

**No "to confirm in Phase N" for what a reference answers.** When no reference
answers: if the dForge-core source is at hand, read it and cite `file:line` in the
design; otherwise mark the point **unverified** in Gaps & Proposals, do not promise it
to the user, and tell them the reference is missing it (a docs gap, to be fixed in
dforge-mcp, not worked around in the module).

**Facts that most often break a design** — read the section named, do not work from this list:
- Which writes skip `before_*` triggers, or all triggers: `action-dsl.md` § Write paths.
- What a role granted to everyone can and cannot be given: `security.md` § A role everyone holds.
- When `report:` rights are checked at all: `security.md` § A role everyone holds (the feature itself: `manifest.md` § Feature opt-ins).
- When a column without `E` still takes the caller's value: `flags.md` (`E`).
- Which texts can be translated (seed rows cannot): `translations.md`.
- What `notify()` can address and translate: `action-dsl.md` § Messaging.
- What context a stored-procedure dataset gets: `reports.md`.
- What the server checks on params: `action-dsl.md` § `params:`.

## 0c write-path check (run before the gap scan)

For every rule enforced by a trigger, a derived column or a job, do this on paper:

1. List every writer of the rows and columns the rule depends on: each action and job
   that writes or deletes them, imports, seed data, and each reference on the entity
   with `onDelete: "cascade"` or `"setNull"`.
2. For each, ask whether the rule's mechanism fires on **that** write
   (`action-dsl.md` § Write paths): a `before_update` trigger does not fire on an
   action's own `[field] = value`. No trigger at all is raised by a DSL `insert()` /
   `update()` / `delete()` on another record, a job write, an import, seed data, or
   the rows a foreign key removes (`cascade`) or clears (`setNull`) when a parent is
   deleted.
3. Where it does not fire, close that path with a mechanism that reaches it. Which
   one depends on the path:
   - **An action's own write**: a synchronous (`async: false`) `update` trigger (it
     fires here, and only on updates, never on an insert), a check constraint, or the
     action body itself.
   - **A DSL `insert()` / `update()` on another record, or a job write**: no trigger
     helps. A check constraint, or the writing script enforces the rule itself
     (shared through a function library).
   - **A DSL `delete()`, from an action or a job**: no trigger helps, and a check
     constraint cannot refuse a delete. A referential rule is held by the foreign key
     (`onDelete` off or `restrict`); a state-dependent rule ("an approved request
     cannot be deleted") only by the deleting script itself.
   - **An import or seed data**: there is no script. A check constraint (or unique /
     NOT NULL / foreign key), or the rule is a stated, deliberate exception on that
     path.
   - **A cascade or `setNull` that goes around a rule**: leave `onDelete` off or set
     `restrict` (§ Deletion is a write path too).

   Record, per rule, the paths and the mechanism that covers each in Rules &
   Constraints.

A derived value written by a trigger and also by a job needs the job to call the same
function directly.

## 0c design — the gap detection pass

After drafting and the write-path check above, run the gap detection the tool lists, and add a **Gaps &
Proposals** section for each finding. **All gaps must be resolved before 0d.**
The scan covers: FK optionality, status recovery paths, boolean-that-should-be-a-
status, set aggregation risk, deep navigation (2+ FK hops), self-referential FKs,
security coverage, and seed-data circular references.

**Check the pattern library.** When the user's words match a trigger in `dforge://pattern/` (an index is in `skills/dforge-mcp-author/patterns/README.md`: posted document with print form, Excel export, own-card role, approval status machine, approval by amount, multi-step approval, escalation by time), load that pattern and propose its design rows as a Gap/Proposal; adapt names to the domain, do not copy. Anything a pattern marks **unverified** is not promised to the user.

Two design decisions to get right here, because fixing them in Phase 1 is a
backtrack:

- **A total over child rows is a Generated column**, not a Formula. Note it as
  such in the design. (`dforge_entity_rollup_add` enforces it later.)
- **A field with 3+ discrete states is a status**, not a boolean — and a 3+ value
  status is the objective trigger for a kanban view in Phase 3.

## Statement IDs and the DESIGN.md sections

If `docs/REQUIREMENTS.md` (or `docs/SPEC.md`) numbers its statements with structured
IDs — `S-n` (system), `N-n` (notification), `V-n` (visibility), `U-n` (user), `R-n`
(rule), `P-n` (permission); output ids `O-n` are checked separately by the Outputs table — each ID must be defined once (at the start of a line,
list item, table cell or bold) and every ID `DESIGN.md` cites must be defined.
`validate` warns on duplicates and undefined references. Keep IDs stable; do not
renumber after confirmation.

The `designTemplate` has four sections older templates lacked; fill all of them (the
check is warn-level, but Phase 3-5 read them):

- **Visibility** — who sees which entities / columns / views (feeds views, entity views, folders).
- **Rules & Constraints** — every business rule, each with the **enforcing mechanism**
  (check constraint, unique, required flag, `canExecute`, action refusal, trigger, ...)
  **and the write paths it holds on**, from the list in `action-dsl.md` § Write paths: a
  user edit (card, grid, REST), an action's own write, a DSL write to another record, a
  job, an import, seed data, and deletes including foreign-key cascades. A rule with no
  mechanism is a gap, and so is a rule with a write path that nothing covers and the
  design does not state as an exception.
- **Notifications** — what notifies whom, on what event (feeds triggers / jobs / actions).
- **Permissions Matrix** — role x object rights, derived from `## Access Needs` (feeds Phase 5).
  One table `| Role | Object | Rights | Statements |`: Role = the full code the role
  will have (`<module>.<type>`), Object = the key exactly as `roles.json` spells
  it (`order`, `comm.contact`, `action:approve`, `report:summary`), Rights =
  `SIUDC` / `E`, or `-` for an explicit denial on an object the role has no other rights on ("must not edit" while it may read = just omit `I`/`U`/`D`),
  Statements = the ids behind the row. Include every action a person runs and every
  report; an action only a trigger or job fires needs no row (triggers do not check
  Execute). A role that writes an entity also
  needs `S` on every lookup target it fills. `dforge_module_validate` later
  compares `security/roles.json` to this table row by row.

- **Outputs** — one table row per `O-n` from REQUIREMENTS:
  `| Output | Kind | Source | Mechanism | Run by | Verified by |`. Kind = print /
  report / export / api / mail / file. Source = the entities or `entity.field` it
  reads — **every datum on the sample must exist as a field in Fields per Entity**
  (legal names, ids, dates, totals, reference numbers); add the missing ones now.
  Mechanism — what the platform can really do:
  `print:<code>` = a print template the user prints from a record (needs `S` on the
  entity; there is no separate print right); `action:<code>` = an action whose
  script calls `printPdf(entity, key, template)` (PDF, needs a signed-in user: **not
  in a scheduled job**) and/or `sendEmail(...)` (mail: queued, needs the workspace's
  mail provider configured; no `comm` dependency needed); `export:<entity>` =
  `data.export`, csv or xlsx of ONE entity (its visible, non-identity,
  non-formula/set/query columns, a filter, an order; **no export of a report or a
  view**); `xlsx:<template>` = an Excel form of ONE entity's rows (a `.xlsx` workbook in `export_templates/` registered in `ui/export_templates.json`; picked from the grid's Export menu or filled by `exportXlsx(entity, template, {filter, orderBy, fileName})` in an action, **not in a job**; same columns as `export:`; needs `S`; no child sets or per-record form, no mail attachment yet); `report:<code>`; `job:<code>`; `webhook:<code>`. Reading mail is
  `fetchMail()` inside an action (IMAP); inbound mail through `comm` is not
  ready, so do not promise it. Run by = the
  full role codes that run it (each needs a matching Permissions Matrix row:
  `E` on `report:`/`action:` keys, `S` on the source entity for print/export) or
  `system`/`schedule`/`external`. Verified by = `test:<scenario name>` (only when
  the output writes data a scenario can read back) or `manual: <how>`.
  `dforge_module_plan validate` warns when an id has no row, a source is
  unknown, or a runner has no access; `dforge_module_validate` later traces each
  row into the built module.

## 0d validation — what it does and doesn't certify

`docs/VALIDATION.md` / `readyToScaffold: true` certifies only that the **design
documents are internally consistent**. It runs *before* scaffolding and inspects
no entity / UI / security / DSL file.

`validate` also cannot see whether a trigger fires on an action's or a job's write:
when you evaluate the returned `semanticChecks`, re-run the 0c write-path check against
the final docs.

Artifact correctness is enforced by `dforge_module_validate` and by the platform
at install. **A green VALIDATION.md is not a signal that the module will
install.** Say so if the user reads it that way.

## Exit

When `validate` returns `readyToScaffold: true`:

1. With `apply: true` the tool wrote `CLAUDE.md`, `docs/VALIDATION.md` and `docs/phase.json`; otherwise write the returned files now.
2. Tell the user Phase 0 is complete and summarize the design in two lines.
3. **Hand off:** invoke the **`dforge-module-build`** skill to scaffold and build
   Phases 1–5. Do not call `dforge_module_create` from this skill.
