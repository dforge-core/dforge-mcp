# A role that sees only its own records

**Use when** the user says "an employee sees only their own card / requests /
payslips" or wants a self-service area ("My HR": my profile, my pay slips, my leave).
Source: core `ct_selfsvc` test fixture and `SelfServiceFolderTests` (a "My HR" folder built this way).

## The self-service folder

A folder takes `"personal": true`: the app lists it in the **My Work** space beside the reader's tasks and leaves it out of the
folder tree. It is presentation only; the row filters decide what the reader sees. Every entity it lists needs a `rowFilter` that
requires `isCurrentUser` (the filter itself or a member of its top-level AND), directly or through ONE reference, or validate,
pack and install refuse the folder.

```json
{
	"label": "My HR",
	"personal": true,
	"inheritSecurity": false,
	"entities": {
		"employee": { "rowFilter": { "c": "user_id", "o": "f", "v": { "fn": "isCurrentUser" } } },
		"payslip": { "rowFilter": { "c": "employee.user_id", "o": "f", "v": { "fn": "isCurrentUser" } } },
		"leave_request": { "quickAdd": true, "rowFilter": { "c": "employee.user_id", "o": "f", "v": { "fn": "isCurrentUser" } } }
	}
}
```

- **Actions and guarded reports need an assigned role.** A role granted to everyone gives entity and folder rights only; its `action:` / `report:` / `sp:` grants count only for a user the role is also assigned to (`security.md` § A role everyone holds). The installing user is assigned every role, so test as another user. Self-service reading and editing work through it; a button on the card needs an ordinary role, and so does a report with a stored-procedure dataset, one in a module with `report-security`, or one listed in the record's report menu.
- **The reader opens it without an admin:** a role with `"grantedTo": "everyone"` and `"folder:<code>": "E"` (the code is
  `<module>_<child>`, see `references/security.md`), plus the entity rights (`"payslip": "S"`, `"leave_request": "SIU"`).
- **A view of one record:** `"viewConfig": { "singleRecord": true }` on a "My Profile" data view opens the reader's one row as its
  card instead of a list of one (with none or several rows it stays a list).
- **Records created in the folder are the reader's:** `data.insert` fills the column an `isCurrentUser` condition compares
  (`owner_id`; for `employee.user_id`, the key of the one `employee` the caller may read whose `user_id` is theirs), so the form does
  not ask for it. Nothing found, or several, and a NOT NULL column is refused as missing. See `references/filters.md`.
- The older notes below (assigning the role per folder, `inheritSecurity`) still apply when the role is not `grantedTo: everyone`.

## Mechanism

The module scopes rows; the **tenant admin still assigns** the role to the user in
that folder (`user_role(user, role, folder)`) — the module cannot do it.

1. The entity needs a column holding the **tenant user id** of its owner: type
   `user` or a number/`cuid` column. A guid column makes the condition unusable: in a **folder `rowFilter` the read or
   write is refused (fails closed)**, but the same condition in a **view `filter` is silently
   ignored and shows more rows (fails open)** — so keep this scoping in the folder, never in a
   view alone, and check the column type. There is no
   "linked record" variable, but a path through ONE reference (`employee.user_id`) works in a folder filter,
   so a child entity need not carry its own `user` column. `CURRENT_USER_ID()` exists in
   `F` formulas, not in row filters.
2. A folder for this role binds the entity with a row filter:

```json
{
	"entities": {
		"payslip": { "rowFilter": { "c": "user_id", "o": "f", "v": { "fn": "isCurrentUser" } } }
	}
}
```

(`rowFilter` may also be a SQL string; the `{c,o,v}` / `{g,i:[]}` tree is the
same as in `ui/data_views.json`.) Plain equality only: "my subordinates" through a
`manager_id` cannot be expressed.

   **The owner column is filled by `data.insert`** from the folder's `isCurrentUser` condition (card, quick add, REST). A
   DSL `insert()` or an import is not filled: set it there. Ids of users come from the `user` lookup (RPC `user.getAll`).
3. The role holds `S` on the entity as usual; the folder narrows the rows. A role
   with the same rights but **no folder assignment sees every row**: say so in the
   design as an admin task, never as something the module guarantees.

## `inheritSecurity`: where the role is assigned

Write the own-card folder as a **child** of the module folder (`children.my_card`).

- `"inheritSecurity": false` is the right choice when the people in this folder must **not** be
  able to reach the parent's rows: a role assigned on the parent does not reach the child (verified: the manager
  holding the role on `wf` got `ENTITY_NOT_ACCESSIBLE` in the child), so the tenant admin assigns the role
  in the child folder (`user_role(user, role, child folder)`) for exactly those people. Needs a core with commit
  `d192478be` (2026-11-15): from then on the **installer** (the admin who installed) also receives the module's roles in such a
  child and so sees the folder and can assign roles in it. Before that fix the folder was hidden from every user
  without a grant, the tenant admin included (`folder.getAll` filters by access), and nobody could assign a role in it. Verified:
  after reinstall the admin sees `wf/my_expenses` and reads it through the row filter.
- `"inheritSecurity": true`: the role assigned on the parent reaches the child, so a user with the
  role on the parent sees all rows there; the child only offers the narrowed view.
- Other users never get the child's roles automatically: the admin assigns them.

## Design rows

- Fields per Entity: `user_id` (owner) on every entity the role reads, or a reference to the entity that carries it (`employee`).
- Visibility: "<role> sees only records where `user_id` is the current user, in folder `<code>`".
- Permissions Matrix: only `S` (plus whatever it may change) on those entities; a
  note that the folder assignment is made by the tenant admin, unless the role is `grantedTo: "everyone"`.
- Outputs: an export or Excel template run by this role is limited by the folder's row filter (exports always run in a folder).

## Pitfalls

- Verification: the test runner acts only as admin, so this is `manual:` (log in
  as the employee, check the grid).
- The whole check was done with RPC calls as two real users; a module test cannot do it.
- A `folder:` key must name a folder of the module and take `E`; a `roles` map in `folders.json` is refused.
