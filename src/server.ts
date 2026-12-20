import { McpServer, type ToolCallback } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AnySchema, ZodRawShapeCompat } from "@modelcontextprotocol/sdk/server/zod-compat.js";
import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { createModuleSchema, createModuleFiles } from "./tools/create-module";
import { planModuleSchema, planModule } from "./tools/plan-module";
import { addEntitySchema, addEntityFiles } from "./tools/add-entity";
import { moduleImportSchema, moduleImport, dbmlImportSchema, dbmlImport } from "./tools/import";
import { packModuleSchema, packModule, installModuleSchema, installModule, cliValidate } from "./tools/native-shell";
import { entityFieldAddSchema, entityFieldAdd, entityFieldModifySchema, entityFieldModify } from "./tools/entity-field";
import {
	entityReferenceAddSchema,
	entityReferenceAdd,
	entityRollupAddSchema,
	entityRollupAdd,
	entityStatusAddSchema,
	entityStatusAdd,
} from "./tools/entity-compose";
import {
	entityFieldRenameSchema,
	entityFieldRename,
	entityFieldRemoveSchema,
	entityFieldRemove,
	entityRenameSchema,
	entityRename,
	entityDeleteSchema,
	entityDelete,
} from "./tools/refactor";
import { actionAddSchema, actionAdd, actionModifySchema, actionModify } from "./tools/action-add";
import { entityConfigureSchema, entityConfigure, manifestSetSchema, manifestSet } from "./tools/configure";
import { actionCheckSchema, actionCheck } from "./tools/action-check";
import { viewAddSchema, viewAdd, viewModifySchema, viewModify } from "./tools/view";
import { menuAddSchema, menuAdd } from "./tools/menu";
import { translationSyncSchema, translationSync } from "./tools/translations";
import { seedAddSchema, seedAdd } from "./tools/seed";
import {
	reportAddSchema,
	reportAdd,
	settingAddSchema,
	settingAdd,
	folderAddSchema,
	folderAdd,
	folderModifySchema,
	folderModify,
	diagramAddSchema,
	diagramAdd,
	dependencyAddSchema,
	dependencyAdd,
	roleAddSchema,
	roleAdd,
} from "./tools/adds";
import { roleRightSetSchema, roleRightSet } from "./tools/role-right";
import { moduleInspectSchema, moduleInspect } from "./tools/module-inspect";
import { moduleValidateSchema, moduleValidate } from "./tools/module-validate";
import { triggerAddSchema, triggerAdd, jobAddSchema, jobAdd, webhookAddSchema, webhookAdd } from "./tools/behavior";
import { makeResult } from "./tools/_helpers";
import { applyInput } from "./tools/apply";
import { envelope, toStructured, toolOutputSchema, type PatchArgs } from "./tools/envelope";
import { resources } from "./resources";
import { readFileSync } from "node:fs";
import * as path from "node:path";

const PKG_VERSION: string = (() => {
	try {
		return (JSON.parse(readFileSync(path.join(__dirname, "..", "package.json"), "utf8")) as { version: string })
			.version;
	} catch {
		return "0.0.0";
	}
})();

/** Small inline icon (data URI) shared by the server, its tools and resources. */
const ICON_SRC =
	"data:image/svg+xml;base64," +
	Buffer.from(
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#1f2937"/>' +
			'<path d="M9 8h8a8 8 0 0 1 0 16H9z" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linejoin="round"/></svg>',
	).toString("base64");
const ICONS = [{ src: ICON_SRC, mimeType: "image/svg+xml", sizes: ["any"] }];

const server = new McpServer({
	name: "dforge-mcp",
	title: "dForge module authoring",
	version: PKG_VERSION,
	description: "Scaffold, patch, validate, pack and install dForge modules.",
	icons: ICONS,
});

// Tools are queued and registered in name order (see the flush before connect):
// the 2026-07-28 spec asks servers to return a deterministic tools/list so
// clients and LLM prompt caches can reuse it. Every tool also gets the
// loose `{ summary, ... }` output schema; the handlers
// return the same object as `structuredContent`. (Per-tool icons are omitted:
// SDK 1.32 drops them from tools/list; the server and resources carry one.)
// The wrapper keeps McpServer.registerTool's generic signature, so each call
// site is still checked (handler args against its inputSchema) at compile time;
// only the registration itself is deferred, as a typed closure.
const queuedTools: Array<{ name: string; register: () => void }> = [];
function registerTool<InputArgs extends undefined | ZodRawShapeCompat | AnySchema = undefined>(
	name: string,
	config: {
		title?: string;
		description?: string;
		inputSchema?: InputArgs;
		annotations?: ToolAnnotations;
		_meta?: Record<string, unknown>;
	},
	cb: ToolCallback<InputArgs>,
): void {
	queuedTools.push({
		name,
		register: () => {
			server.registerTool(name, { ...config, outputSchema: toolOutputSchema }, cb);
		},
	});
}

// ── Envelopes ───────────────────────────────────────────────────────
//
// Every tool returns a ToolResult; these wrap it as MCP content
// (JSON-in-text) so the LLM can parse it, and keep the registration wiring
// below to one line per tool.

/**
 * Tools whose result shape is their OWN contract rather than a ToolResult, and
 * which never take `apply` — the inspect/validate/check reports, the pack
 * result, and dforge_module_plan's lifecycle state. Serializes the return value
 * as-is. Read-only-ness is declared by the `annotations`, not by this wrapper,
 * so a tool here may still hand back files for the client to write.
 */
function serialize<T>(fn: (a: T) => unknown) {
	return async (args: T) => {
		try {
			const value = fn(args);
			return {
				content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
				structuredContent: toStructured(value),
			};
		} catch (e) {
			return {
				content: [{ type: "text" as const, text: `Error: ${(e as Error).message}` }],
				isError: true,
			};
		}
	};
}

const READ_ONLY = { readOnlyHint: true, idempotentHint: true } as const;
const DESTRUCTIVE = { destructiveHint: true } as const;
const EXTERNAL = { openWorldHint: true } as const;

// ── Module-level tools ──────────────────────────────────────────────

registerTool(
	"dforge_module_plan",
	{
		title: "Plan module (lifecycle orchestrator)",
		description:
			"Lifecycle owner — CALL THIS FIRST for any new or resumed module task. 'check' returns the current " +
			"phase, the exact next steps, and which authoring skill to run next (design → build → ship). Phase " +
			"0: 'write_identity' (0a) writes CLAUDE.md; 'write_requirements' (0b) confirms docs/REQUIREMENTS.md " +
			"(already written to disk by the agent) after the user confirms YES and ticks CLAUDE.md; " +
			"'write_design' (0c) confirms docs/DESIGN.md the same way; 'validate' (0d) runs pre-scaffold checks " +
			"and writes docs/VALIDATION.md when all pass. Phases 1-6: 'complete_phase' records a phase as done " +
			"or deliberately skipped, so a resumed session never re-proposes finished work. Pass apply:true to " +
			"have the tool write docs/phase.json and CLAUDE.md itself; without it the caller MUST write the " +
			"returned files before the next call, and complete_phase calls must never run in parallel. 'check' " +
			"also reports a ledger that lags behind the module on disk. On a finished module 'begin_change' " +
			"(note required, optional statements) / 'end_change' open and close an iteration, recorded in " +
			"`iterations` in docs/phase.json; `statements` passed to complete_phase or to 'note_change' are " +
			"appended (deduped) to the open iteration. The DESIGN.md template has Visibility, Rules & " +
			"Constraints (with the enforcing mechanism per rule), Notifications and Permissions Matrix sections; " +
			"structured statement IDs (S-/N-/V-/U-/R-/P-n) are checked for duplicates and undefined references. " +
			"dforge_module_create is blocked until this tool reports readyToScaffold: true.",
		inputSchema: planModuleSchema,
	},
	serialize(planModule),
);

registerTool(
	"dforge_module_create",
	{
		title: "Scaffold a new module",
		description:
			"Scaffold a new dForge module (Phase 1). ⛔ REQUIRES Phase 0 complete — call dforge_module_plan " +
			"first. Blocked until CLAUDE.md, docs/REQUIREMENTS.md, docs/DESIGN.md, and docs/VALIDATION.md " +
			"(all-pass) exist in moduleDir. `dependencies` items are {module, version?, entities}: each writes " +
			"deps/<module>.json together with its manifest entry (a bare non-system code is refused). " +
			"`supportedLocales` sets the translation locales. No empty seed stubs or column-less views are " +
			"generated. Each entity gets a stub `name` field and toString '{name}' unless it sets `nameField: " +
			"false` (no stub field; toString is `toStringTemplate` or the PK; add the first visible field with " +
			"dforge_entity_field_add before validating). Returns { files: { '<relPath>': '<contents>' } } — " +
			"preview with the user before writing, or pass apply: true to write directly.",
		inputSchema: { ...createModuleSchema, ...applyInput },
	},
	envelope((args: Parameters<typeof createModuleFiles>[0] & PatchArgs) => {
		const files = createModuleFiles(args);
		return makeResult(
			`Generated ${Object.keys(files).length} files for module '${args.code}' (preset: ${args.preset}, ${args.entities.length} entit${args.entities.length === 1 ? "y" : "ies"}).`,
			files,
		);
	}),
);

registerTool(
	"dforge_module_inspect",
	{
		title: "Inspect module state",
		description:
			"Read the current state of an existing module from disk and return a structured summary — entities + " +
			"fields, views + sources, roles + rights, actions, triggers, jobs, webhooks, reports, settings, " +
			"queries, print templates, domains, seed files, translations. Call this BEFORE any patch tool so you " +
			"know what already exists. The full structured state is in files['_inspect.json']; `summary` is " +
			"one-line stats.",
		inputSchema: moduleInspectSchema,
		annotations: READ_ONLY,
	},
	serialize(moduleInspect),
);

registerTool(
	"dforge_module_validate",
	{
		title: "Validate module (offline)",
		description:
			"Validate the whole module OFFLINE before packing/installing. Runs every check the per-field tools " +
			"can't see: dangling FK/reference targets, a missing hidden-FK column, view dataSources/columns " +
			"pointing at unknown entities/fields, menu dataViewCode → missing view, role rights on unknown " +
			"objects, entities with no Select grant, field-spec rules re-run across EVERY field (catching " +
			"anything that entered via import or a hand edit), toString templates, Formula-vs-Generated set " +
			"aggregates over virtual child columns, action script files missing from disk, triggers/jobs firing " +
			"actions that don't exist, DSL static checks, translation completeness (role labels are " +
			"install-blocking), and the CLI's own static checks — the same set dforge_module_pack runs (errors " +
			"under 'cli: <check>'). Also validates tests/*.test.json, runs every module JSON file against the " +
			"vendored schemas (schema findings are WARNINGS; the CLI's validate/pack does NOT run schema " +
			"validation), and flags empty seed stubs, views with `columns: []`, a role granted to everyone with no `folder:` key, a `folder:` key naming no folder, " +
			"manifest dependencies without deps/<code>.json, and menu/folder/entity coverage gaps (grouped per " +
			"folder; fix by restricting the menu with `folders` or adding the entity to the folder). Known false " +
			"warnings 'X() is not a DSL host function' for functions from logic/functions/*.dsl remain until the " +
			"metadata package accepts a library-function list. The summary line carries the warning count and " +
			"its families, e.g. '0 error(s), 364 warning(s) (schema: 234 in 27 files; dsl: 129)': '0 errors' " +
			"does not mean clean, read the schema count. Returns errors + warnings in _validate.json; `format: " +
			"'summary'` groups repeated findings and writes the full list to a file. Fix every error BEFORE " +
			"dforge_module_pack — it saves a slow pack/install round trip.",
		inputSchema: moduleValidateSchema,
		annotations: READ_ONLY,
	},
	serialize((a: Parameters<typeof moduleValidate>[0]) => moduleValidate(a, cliValidate)),
);

registerTool(
	"dforge_module_pack",
	{
		title: "Pack module to .dforge",
		description:
			"Pack a module directory into a .dforge tarball. Uses the bundled dforge-cli package, PATH fallback, " +
			"or DFORGE_CLI_BINARY override. Refuses to build if any entity lacks a role granting Select (the " +
			"Phase 5a gate).",
		inputSchema: packModuleSchema,
		annotations: EXTERNAL,
	},
	serialize(packModule),
);

registerTool(
	"dforge_module_install",
	{
		title: "Install module to a tenant",
		description:
			"PHASE 6: Install a module (directory or .dforge tarball) to a running tenant. Runs the FULL " +
			"server-side validator — the only real validator. Reads DFORGE_URL / DFORGE_TOKEN env if not passed " +
			"as args. Always returns raw CLI output, exitCode, and command so the agent can fix module defects " +
			"and retry.",
		inputSchema: installModuleSchema,
		annotations: { ...EXTERNAL, ...DESTRUCTIVE },
	},
	async (args) => {
		try {
			const result = installModule(args);
			return {
				content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
				structuredContent: toStructured(result),
				isError: !result.ok,
			};
		} catch (e) {
			return {
				content: [{ type: "text" as const, text: `Error: ${(e as Error).message}` }],
				isError: true,
			};
		}
	},
);

// ── Entity patch tools (PHASE 1) ────────────────────────────────────

registerTool(
	"dforge_entity_add",
	{
		title: "Add an entity",
		description:
			"PHASE 1: Add an entity to an existing module. Reads manifest from disk, returns the updated file " +
			"map. ADDITIVE: the entity is merged into ui/*.json and security/roles.json, existing content is " +
			"never regenerated. Formula columns never get dbDatatype; a baseDatatypeCd outside the entity-schema " +
			"enum is rejected (use string, timestamp, number, bool; NOT text/datetime). Other files on disk are " +
			"NOT touched. `adminRights` (default 'SIUDC') sets what the module admin role gets on the new " +
			"entity. `entity.nameField: false` skips the stub `name` field (then toString is " +
			"`entity.toStringTemplate` or the PK).",
		inputSchema: { ...addEntitySchema, ...applyInput },
	},
	envelope((args: Parameters<typeof addEntityFiles>[0] & PatchArgs) => {
		const { files, warning } = addEntityFiles(args);
		return makeResult(`Adds entity '${args.entity.name}' to ${args.moduleDir}.`, files, warning);
	}),
);

registerTool(
	"dforge_module_import",
	{
		title: "Import a table-spec as entities",
		description:
			"Import a normalized table-spec (tables → columns → relationships) into an existing module as " +
			"entities. Infers each column's fieldTypeCd from an explicit code, a source SQL type (sqlType), " +
			"sample values, and name heuristics (validated against the metadata registry; dbDatatype derived), " +
			"and generates the FK+Reference two-column pattern for each relationship. The front-end that " +
			"produces the table-spec can be DBML/SQL, an Excel/CSV upload, or hand-authored. Scaffold a minimal " +
			"module first; this is ADDITIVE: it merges new entities into ui/*.json and security/roles.json and " +
			"never regenerates existing content. `onExisting: error|skip|replace` decides what happens with an " +
			"entity that already exists. Review inferred types and run dforge_module_validate after.",
		inputSchema: { ...moduleImportSchema, ...applyInput },
	},
	envelope(moduleImport),
);

registerTool(
	"dforge_entity_rename",
	{
		title: "Rename an entity (refactor-safe)",
		description:
			"Refactor-safe rename of an entity code. Moves the entity file (old is listed in the response's " +
			"`deletes` — delete it), renames the manifest key, cascades the identity PK {old}_id → {new}_id " +
			"wherever an FK targets it, and repoints every reference: other entities' link.entity / " +
			"references.to, view entityCode, role rights keys, action entity, folder bindings, diagram entity " +
			"keys and relation endpoints (docs/diagrams/*.json — refused if a diagram already draws the new code " +
			"next to the old), and seed-data entityCode + PK keys. Reports/translations/menu labels/DSL are NOT " +
			"rewritten (warned). Apply `files` AND `deletes` (or pass apply: true), then run " +
			"dforge_module_validate.",
		inputSchema: { ...entityRenameSchema, ...applyInput },
		annotations: DESTRUCTIVE,
	},
	envelope(entityRename),
);

registerTool(
	"dforge_entity_delete",
	{
		title: "Delete an entity (refactor-safe)",
		description:
			"Refactor-safe deletion of an entity. Removes the entity file + its seed files (listed in " +
			"`deletes`), drops the manifest entry, role rights key, folder binding, diagram entries and the " +
			"relations touching it (docs/diagrams/*.json), and data-view sources (deleting a view left with no " +
			"source). Cross-entity FKs targeting it, actions on it, and menus pointing at removed views are " +
			"surfaced as warnings — fix those by hand. Apply `files` AND `deletes` (or pass apply: true), then " +
			"run dforge_module_validate.",
		inputSchema: { ...entityDeleteSchema, ...applyInput },
		annotations: DESTRUCTIVE,
	},
	envelope(entityDelete),
);

registerTool(
	"dforge_entity_field_add",
	{
		title: "Add a field",
		description:
			"PHASE 1 / backtrack: Add a single new field to an existing entity. Use this (not entity_add) when " +
			"refining an existing entity — it preserves the rest of the definition. `orderNum` (next free: " +
			"max+10) and `description` (from the code) are filled in when omitted because entity.schema.json " +
			"requires both. For a RELATION, a ROLL-UP total, or a STATUS column, prefer the composite tools " +
			"(dforge_entity_reference_add / _rollup_add / _status_add): each of those concepts spans several " +
			"coordinated keys, and the composite tools emit the whole shape so the broken variants aren't " +
			"representable.",
		inputSchema: { ...entityFieldAddSchema, ...applyInput },
	},
	envelope(entityFieldAdd),
);

registerTool(
	"dforge_entity_field_modify",
	{
		title: "Modify a field",
		description:
			"PHASE 1 / backtrack: Replace an existing field's spec on an entity. Pass the full desired field " +
			"shape; `params` is MERGED into the existing params (a null value removes a key). Warns about " +
			"data/dbSchemaVersion/migrations implications of a type change. A formula column never gets " +
			"dbDatatype and a baseDatatypeCd outside the entity-schema enum is rejected.",
		inputSchema: { ...entityFieldModifySchema, ...applyInput },
	},
	envelope(entityFieldModify),
);

registerTool(
	"dforge_entity_field_remove",
	{
		title: "Remove a field (refactor-safe)",
		description:
			"Refactor-safe field removal. Removes the field AND cascade-cleans the safe dependents: the paired " +
			"Reference column when you remove its hidden FK, the references entry, entity-view columns, every " +
			"ui/data_views.json dataSource column/order/filter that names the field (the result lists each view " +
			"touched), and seed-data keys. Formula references and other entities' FKs pointing at the field are " +
			"surfaced as warnings (not auto-deleted); the result lists the remaining `references` to the removed " +
			"field. Run dforge_module_validate after.",
		inputSchema: { ...entityFieldRemoveSchema, ...applyInput },
		annotations: DESTRUCTIVE,
	},
	envelope(entityFieldRemove),
);

registerTool(
	"dforge_entity_field_rename",
	{
		title: "Rename a field (refactor-safe)",
		description:
			"Refactor-safe rename of a field. Unlike field_modify, this PROPAGATES the new name to every " +
			"reference: the paired Reference column's link.thisKey + references block, same-entity formula " +
			"columns ([oldName] → [newName]), data view columns + order arrays, seed-data records for the " +
			"entity, and OTHER entities' FKs that target this field. Returns the full set of changed files plus " +
			"the remaining `references` it could not rewrite; review then write, and run dforge_module_validate " +
			"after to confirm nothing dangles.",
		inputSchema: { ...entityFieldRenameSchema, ...applyInput },
	},
	envelope(entityFieldRename),
);

// ── Composite entity tools — one call per CONCEPT ───────────────────
//
// Each of these spans several coordinated keys that hand-authoring gets wrong.
// They exist so the invalid shapes can't be expressed at all.

registerTool(
	"dforge_entity_reference_add",
	{
		title: "Add a relation (FK + Reference)",
		description:
			"PHASE 1: Add a relation between two entities in ONE call. Emits the complete FK+Reference pattern — " +
			"the documented #1 source of broken modules — as all three of its parts: the hidden FK column " +
			"(dbDatatype 'cuid', flags 'EM'/'E', no fieldTypeCd), the visible Reference column (columnType 'R', " +
			"fieldTypeCd 'lookup', flags 'VEM'/'VE', link{entity,thisKey,otherKey}), and the `references` block " +
			"entry. `required` sets 'M' on both halves in step — 'M' resolves to isNullable:false at install, so " +
			"it is what makes the FK NOT NULL. Use this instead of two dforge_entity_field_add calls — it can't " +
			"emit the one-column form that fails install.",
		inputSchema: { ...entityReferenceAddSchema, ...applyInput },
	},
	envelope(entityReferenceAdd),
);

registerTool(
	"dforge_entity_rollup_add",
	{
		title: "Add a roll-up total",
		description:
			"PHASE 1: Add a roll-up total over child rows (SUM/COUNT/AVG/MIN/MAX) in ONE call. Emits a GENERATED " +
			"('G') column — never a Formula ('F'), whose set-aggregates silently render empty — and creates the " +
			"parent's Set column if it doesn't exist yet. Refuses to aggregate a virtual F/R/S child column, the " +
			"documented `column old.<field> does not exist` install failure. COUNT over the child's primary key " +
			"is allowed.",
		inputSchema: { ...entityRollupAddSchema, ...applyInput },
	},
	envelope(entityRollupAdd),
);

registerTool(
	"dforge_entity_status_add",
	{
		title: "Add a status column",
		description:
			"PHASE 1: Add a status/stage column in ONE call. Emits a dropdown with params.options ({value,label} " +
			"objects, never bare strings at the field root) and the initial value as a `formula` — entity fields " +
			"have NO defaultValue key, which the entity schema rejects outright. Pass `editable: false` for a " +
			"status changed only by actions. An entity with a 3+ value status is also the objective trigger for " +
			"a kanban view in Phase 3.",
		inputSchema: { ...entityStatusAddSchema, ...applyInput },
	},
	envelope(entityStatusAdd),
);

// ── Behavior (PHASE 2) ──────────────────────────────────────────────

registerTool(
	"dforge_action_add",
	{
		title: "Add a DSL action",
		description:
			"PHASE 2: Add a DSL action targeting an entity. Writes logic/actions/<code>.dsl plus an entry in " +
			"ui/actions.json, and runs the DSL static checker first — errors reject the call. An existing code " +
			"is refused: use dforge_action_modify. **Load dforge://docs/dsl before authoring.** Each call reads " +
			"ui/actions.json from disk: PREVIEWS issued in parallel each return an actions.json WITHOUT the " +
			"other's action (the file map is a snapshot), so call action_add sequentially, and with apply:true " +
			"one call at a time (never in parallel).",
		inputSchema: { ...actionAddSchema, ...applyInput },
	},
	envelope(actionAdd),
);

registerTool(
	"dforge_action_modify",
	{
		title: "Modify an existing action",
		description:
			"PHASE 2 / backtrack: Update an EXISTING action instead of hand-editing logic/actions/<script>.dsl " +
			"or ui/actions.json. Pass only what changes: label, description, entityCode, executionMode, icon, " +
			"isAsync, isTransacted, orderNum, and/or dslBody (FULL replacement source, not a patch). The DSL " +
			"gets the same static check as dforge_action_add (errors reject the call; warnings ride along) — " +
			"also when only executionMode/entityCode change, in which case the .dsl on disk is re-checked. Each " +
			"call reads ui/actions.json from disk and the returned map is a snapshot: do not run action_add / " +
			"action_modify previews in parallel, and with apply:true call them one at a time.",
		inputSchema: { ...actionModifySchema, ...applyInput },
	},
	envelope(actionModify),
);

registerTool(
	"dforge_action_check",
	{
		title: "Check action DSL",
		description:
			"PHASE 2: Statically check an action's DSL — either a draft `dslBody` BEFORE calling " +
			"dforge_action_add, or an `actionCode` already on disk. Catches the documented install/runtime " +
			"failures without a tenant round trip: TODAY()/NOW() inside execute: ('TODAY is not defined'), " +
			"[field] record-context in batch mode or a scheduled job, block order/duplication, top-level return, " +
			"':param' SQL placeholders (dForge binds '@param'), and unknown host functions. Read " +
			"files['_action_check.json'].",
		inputSchema: actionCheckSchema,
		annotations: READ_ONLY,
	},
	serialize(actionCheck),
);

registerTool(
	"dforge_trigger_add",
	{
		title: "Add a DB-event trigger",
		description:
			"PHASE 2: Add a trigger that fires an action on a DB event (insert/update/delete/status_change/any) " +
			"optionally gated by a condition formula. Appends to logic/triggers.json. **Use a trigger when the " +
			"platform should react to data changes WITHOUT user interaction**; use jobs for cron-driven; use " +
			"webhooks for outbound HTTP. The target action must already exist in ui/actions.json.",
		inputSchema: { ...triggerAddSchema, ...applyInput },
	},
	envelope(triggerAdd),
);

registerTool(
	"dforge_job_add",
	{
		title: "Schedule a job",
		description:
			"PHASE 2: Schedule an existing action to fire on a 5-field cron. Appends to logic/jobs.json. The " +
			"action must NOT use record-context (`[field]`) syntax — scheduled jobs run as the system user with " +
			"no current record (dforge_module_validate flags this).",
		inputSchema: { ...jobAddSchema, ...applyInput },
	},
	envelope(jobAdd),
);

registerTool(
	"dforge_webhook_add",
	{
		title: "Add an outbound webhook",
		description:
			"PHASE 2: Subscribe an outbound HTTP endpoint to a DB event. Appends to logic/webhooks.json. Use for " +
			"integrations with external systems (Slack, Zapier, custom dashboards).",
		inputSchema: { ...webhookAddSchema, ...applyInput },
	},
	envelope(webhookAdd),
);

registerTool(
	"dforge_entity_configure",
	{
		title: "Configure entity-level keys",
		description:
			"PHASE 1 / backtrack: Set entity-level keys that no other tool owns, instead of editing " +
			"entities/<code>.json by hand: `toStringTemplate` (writes `toString`; every {placeholder} must be an " +
			"existing, non-set column, trait columns included; refused on extension entities), `numberSequence` " +
			"({column, defaultPrefix, prefixSettingCd?, pattern?, resetPeriod?} — defaultPrefix is REQUIRED by " +
			"entity.schema.json although the reference omits it; pattern placeholders are checked; null removes " +
			"it), `constraints` ({add: {name: {type:'unique'|'check', fields, expression (check), message}}, " +
			"remove: [names]} — unique needs existing physical columns, check needs an expression; remove+add " +
			"replaces) and `description`. Validated against the vendored entity schema; no invented keys.",
		inputSchema: { ...entityConfigureSchema, ...applyInput },
	},
	envelope(entityConfigure),
);

registerTool(
	"dforge_manifest_set",
	{
		title: "Set manifest metadata",
		description:
			"Set manifest.json metadata instead of hand-editing it: displayName, description, shortDescription " +
			"(<=1000 chars), version, dbSchemaVersion, category, tags, icon, license, author, auditHistory, " +
			"comments, supportedLocales (non-English only — 'en'/'en-*' are refused; warns when " +
			"translations/<locale>.json is missing), features (only 'report-security'; warns when a report has " +
			"no role granting report:<code> 'E'), security ({roles, folders} paths) and `unset` to drop optional " +
			"keys. Identity and content keys (code, moduleId, packageFormat, entities, dependencies) are NOT " +
			"settable — use the dedicated tools. Unknown keys are rejected by the input schema.",
		inputSchema: { ...manifestSetSchema, ...applyInput },
	},
	envelope(manifestSet),
);

// ── Views, menus + reports (PHASE 3) ────────────────────────────────

registerTool(
	"dforge_view_add",
	{
		title: "Add a data view",
		description:
			"PHASE 3: Add a data view to ui/data_views.json. viewType-specific viewConfig is supplied verbatim — " +
			"pull dforge://schema/data-views first to know the shape. Every entity needs a default grid before " +
			"any specialized view. An empty dataSources[].entityCode is rejected; a grid source with `columns: " +
			"[]` is filled with the entity's visible scalar columns (or a warning is returned when they can't be " +
			"derived).",
		inputSchema: { ...viewAddSchema, ...applyInput },
	},
	envelope(viewAdd),
);

registerTool(
	"dforge_view_modify",
	{
		title: "Modify a data view",
		description: "PHASE 3 / backtrack: Replace an existing view spec. Pass the full desired shape.",
		inputSchema: { ...viewModifySchema, ...applyInput },
	},
	envelope(viewModify),
);

registerTool(
	"dforge_menu_add",
	{
		title: "Add a menu item",
		description:
			"PHASE 3: Add a leaf or section to ui/menus.json. Pass dataViewCode for a view leaf (validated " +
			"against ui/data_views.json, itemType 'V') OR reportCode for a report leaf (validated against " +
			"ui/reports.json, itemType 'R'); omit both for a section node (which correctly omits itemType). " +
			"`folders` scopes the ROOT menu to folder codes (menu-level `folders`, validated against " +
			"ui/folders.json; omit to link every folder). Bootstrap icon names are normalized to the bare form " +
			"menus require — a leading 'bi-' is stripped, unlike action icons which keep it.",
		inputSchema: { ...menuAddSchema, ...applyInput },
	},
	envelope(menuAdd),
);

registerTool(
	"dforge_report_add",
	{
		title: "Add a report",
		description:
			"PHASE 3: Add a report to ui/reports.json. Give it a short `label` (its name: page title, " +
			"breadcrumb, parameter dialog) and a `description` of what it shows, which appears under the label; " +
			"without a label the description becomes the title and pack/validate/install warn. Read " +
			"dforge://schema/reports for the layout/datasets/parameters shape.",
		inputSchema: { ...reportAddSchema, ...applyInput },
	},
	envelope(reportAdd),
);

// ── Polish (PHASE 4) ────────────────────────────────────────────────

registerTool(
	"dforge_setting_add",
	{
		title: "Add a module setting",
		description:
			"PHASE 4 (polish): Add a configurable module-level setting to settings.json. Settings are " +
			"folder-scoped at runtime — values inherit through the folder tree. The setting is checked against " +
			"the vendored settings.schema.json: baseDatatypeCd must be one of string, number, bool, date, " +
			"dateTime, time, json (cuid is rejected; typing a user-picker setting is an open question, use " +
			"string).",
		inputSchema: { ...settingAddSchema, ...applyInput },
	},
	envelope(settingAdd),
);

registerTool(
	"dforge_translation_sync",
	{
		title: "Sync translation files",
		description:
			"PHASE 4: Generate or refresh translations/<locale>.json from what the module actually contains — " +
			"entity + field labels (including trait-provided columns), views, menus, roles, actions (including " +
			"action param labels), reports (label, param labels, dataset captions), registers, constraint " +
			"messages, dropdown option labels, folders, settings. Menu items are FLAT " +
			"`menus.<menu>.items.<code>.label` keys; reports never carry `description` in translations. `prune` " +
			"removes only orphaned keys. Seeds `messages` for the info/warn/error/exit texts of action scripts " +
			"AND of logic/functions/*.dsl libraries. Lists action messages that join text and values (they " +
			"cannot be translated as one string). Existing translated text is NEVER overwritten; missing keys " +
			"are seeded with the English source so the file is immediately installable. Defaults to every " +
			"manifest.supportedLocales entry — exactly the set install requires. Writes no English file: install " +
			"never reads translations/en*.json, English text lives in the definitions (entity/field/role/setting " +
			"`description`, menu/action/report `label`). Run it after any entity/view/role change: role labels " +
			"are completeness-enforced and a missing one FAILS install.",
		inputSchema: { ...translationSyncSchema, ...applyInput },
	},
	envelope(translationSync),
);

registerTool(
	"dforge_seed_add",
	{
		title: "Add seed data",
		description:
			"PHASE 4: Write a seed-data file for one entity. Enforces the four documented seed traps: an " +
			"explicit NUMERIC PK under '{entity}_id' (cuid is int8, not a UUID), parent-before-child load order " +
			"via the NN- filename prefix, created_by/last_updated_by = 0 (System user) on every record of an " +
			"audit-full entity, and FK values that point at an already-seeded parent. Also rejects seeding a " +
			"virtual Reference column instead of its hidden FK.",
		inputSchema: { ...seedAddSchema, ...applyInput },
	},
	envelope(seedAdd),
);

// ── Security (PHASE 5) ──────────────────────────────────────────────

registerTool(
	"dforge_role_add",
	{
		title: "Add a role",
		description:
			"PHASE 5: Add a role to security/roles.json. Roles are namespaced (e.g. 'crm.admin'). Rights are " +
			"S/I/U/D/C for entities, E for actions/reports/SPs/folders (which use a COLON prefix). A 'folder:<code>' " +
			'key opens a folder of this module for the role (E only). `grantedTo: "everyone"` makes every ' +
			"signed-in user hold the role, in the folders it has a 'folder:' right on; such a role must name at " +
			"least one. Derive roles from " +
			"the intake's user types — never a generic admin/contributor/viewer taxonomy the user didn't ask for.",
		inputSchema: { ...roleAddSchema, ...applyInput },
	},
	envelope(roleAdd),
);

registerTool(
	"dforge_role_right_set",
	{
		title: "Grant or revoke one right",
		description:
			"PHASE 5 / backtrack: Grant or revoke a single right on a single object for a role. Cheaper than " +
			"role_add when iterating on the rights matrix, and the correct tool for amending the scaffolded " +
			"admin role (role_add fails on an existing code). A 'folder:<code>' object opens a folder of this " +
			"module for the role ('E' only; the code is the module code for the root, <module>_<child> below).",
		inputSchema: { ...roleRightSetSchema, ...applyInput },
	},
	envelope(roleRightSet),
);

registerTool(
	"dforge_folder_add",
	{
		title: "Add a security folder",
		description:
			"PHASE 5 (optional): Add a sub-folder to ui/folders.json. Folders are SECURITY boundaries (row-level " +
			"filters; a role opens one with a 'folder:<code>' right). Most modules don't need any beyond the root — " +
			"only use when intake said data must be separated per folder. `personal: true` makes a folder about " +
			"the reader (own profile, pay slips): listed in My Work, every entity needs an isCurrentUser rowFilter.",
		inputSchema: { ...folderAddSchema, ...applyInput },
	},
	envelope(folderAdd),
);

registerTool(
	"dforge_folder_modify",
	{
		title: "Modify a security folder",
		description:
			"PHASE 5 / backtrack: Edit an EXISTING folder in ui/folders.json (dforge_folder_add only creates). " +
			"Address it with `parentPath` + `code` (omit `code` for the root). `addEntities` binds entities to " +
			"the folder ({entity: {viewName?, quickAdd?, rowFilter?}}, merged into an existing binding) — this " +
			"is how you satisfy the menu/folder coverage rule; `removeEntities` drops bindings; set " +
			"label/description/icon/color/inheritSecurity/personal, `unset` removes optional keys. The result is " +
			"checked against folders.schema.json (it has no `roles` key: a role opens a folder with a " +
			"'folder:<code>' right in security/roles.json). " +
			"Unknown folders/entities, undeclared viewName and no-op calls are refused.",
		inputSchema: { ...folderModifySchema, ...applyInput },
	},
	envelope(folderModify),
);

// ── Cross-cutting ───────────────────────────────────────────────────

registerTool(
	"dforge_dependency_add",
	{
		title: "Add a module dependency",
		description:
			"Add a dependency on another dForge module. Writes BOTH halves the platform requires: the " +
			"manifest.json entry and the deps/<module>.json contract declaring what this module consumes — a " +
			"manifest dependency without a contract fails validate, pack and install. Name the consumed entities " +
			"in `entities`; do not declare a dependency you cannot name one for, and do not depend on the system " +
			"modules (admin, metadata, workspace, sys-billing) except to gate a minimum platform version — a " +
			"gate for a feature that introduced no entity passes `entities: []`. Idempotent: a repeat call is a " +
			"no-op and a missing contract file is repaired.",
		inputSchema: { ...dependencyAddSchema, ...applyInput },
	},
	envelope(dependencyAdd),
);

registerTool(
	"dforge_diagram_add",
	{
		title: "Add or extend an entity diagram",
		description:
			"Create or extend a named entity diagram, docs/diagrams/<code>.json — one file per diagram, drawing " +
			"a chosen subset of entities. Design-time only (install ignores it). Use it on a LARGE module to " +
			"give each functional area its own readable diagram (e.g. 'billing', 'inventory'); a small module " +
			"needs none. Pass `entities` (own code, or 'module.entity' for a declared dependency) and/or " +
			"`fromFolder` to take a folder's entities plus all its descendants'. On an existing diagram it only " +
			"appends missing entities — positions already set are kept and nothing is removed. Leave layout to " +
			"the editor: new entities get no x/y. An entity key that resolves to nothing is rejected and nothing " +
			"is written.",
		inputSchema: { ...diagramAddSchema, ...applyInput },
	},
	envelope(diagramAdd),
);

registerTool(
	"dforge_dbml_import",
	{
		title: "Import entities from DBML",
		description:
			"Generate entities from DBML schema text (a front-end to dforge_module_import). Parses Table blocks, " +
			"typed columns with [settings], inline [ref: > t.c] and top-level Ref: lines; drops the source PK " +
			"(the identity trait provides {entity}_id), infers field types via the metadata registry, and builds " +
			"the FK+Reference pair per relationship. Carries Enum (dropdown), unique, default (formula), varchar " +
			"length, numeric(p,s), int/bigint, simple CHECK and notes; the otherKey of a relationship is " +
			"`<entity>_id`. Returns a loss report of what could not be carried. ADDITIVE like module_import; " +
			"`onExisting: error|skip|replace`. Pass `module` when the dir has no manifest (greenfield). Review " +
			"inferred types + run dforge_module_validate after.",
		inputSchema: { ...dbmlImportSchema, ...applyInput },
	},
	envelope(dbmlImport),
);

// ── Resources ───────────────────────────────────────────────────────
//
// registerResource (unlike the deprecated `resource()`) carries the
// description + mimeType into the client's resource listing, so the agent can
// tell what a dforge:// URI is for before pulling it.

for (const res of resources) {
	server.registerResource(
		res.name,
		res.uri,
		{ description: res.description, mimeType: res.mimeType, icons: ICONS },
		async (uri) => ({
			contents: [{ uri: uri.href, mimeType: res.mimeType, text: res.read() }],
		}),
	);
}

// ── Boot ────────────────────────────────────────────────────────────

queuedTools.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
for (const t of queuedTools) t.register();

(async () => {
	const transport = new StdioServerTransport();
	await server.connect(transport);
	// MCP servers must NOT log to stdout — stdout is the JSON-RPC wire.
	// stderr is safe for diagnostics.
	process.stderr.write("[dforge-mcp] connected via stdio\n");
})().catch((err) => {
	process.stderr.write(`[dforge-mcp] fatal: ${(err as Error).message}\n`);
	process.exit(1);
});
