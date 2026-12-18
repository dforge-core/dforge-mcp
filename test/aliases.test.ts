// Entity aliases (`aliasOf` + `filter`): module_validate gives an alias its base's columns, so views and toString
// placeholders over an alias resolve, and refuses what the installer's AliasRegistrar refuses.

import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { moduleValidate } from "../src/tools/module-validate";

let dir: string;

const BASE = {
	description: "Act",
	toString: "{number}",
	traits: ["identity"],
	fields: {
		number: { dbDatatype: "varchar", fieldTypeCd: "text", flags: "VEM", description: "Number" },
		doc_kind: { dbDatatype: "varchar", fieldTypeCd: "text", flags: "VE", description: "Kind" },
		direction: { dbDatatype: "varchar", fieldTypeCd: "text", flags: "VE", description: "Direction" },
	},
};

function makeModule(aliases: Record<string, Record<string, unknown>>, view?: Record<string, unknown>): void {
	mkdirSync(join(dir, "entities"), { recursive: true });
	mkdirSync(join(dir, "ui"), { recursive: true });
	mkdirSync(join(dir, "security"), { recursive: true });
	const entities: Record<string, string> = { common_act: "./entities/common_act.json" };
	writeFileSync(join(dir, "entities", "common_act.json"), JSON.stringify(BASE));
	for (const [code, def] of Object.entries(aliases)) {
		entities[code] = `./entities/${code}.json`;
		writeFileSync(join(dir, "entities", `${code}.json`), JSON.stringify(def));
	}
	writeFileSync(join(dir, "manifest.json"), JSON.stringify({ code: "ops", displayName: "Ops", entities }));
	writeFileSync(
		join(dir, "security", "roles.json"),
		JSON.stringify({ "ops.admin": { description: "Ops Admin", rights: { common_act: "SIUDC" } } }),
	);
	if (view) writeFileSync(join(dir, "ui", "data_views.json"), JSON.stringify(view));
}

const validate = () => JSON.parse(moduleValidate({ moduleDir: dir }).files["_validate.json"]);
const errors = () => (validate().errors as Array<{ message: string }>).map((x) => x.message).join("\n");

const OUT = { aliasOf: "common_act", description: "Acts, outgoing", filter: { doc_kind: "Out" } };

beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), "dforge-mcp-aliases-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("an alias has its base's columns", () => {
	it("accepts a data view over an alias that shows the base's columns", () => {
		makeModule(
			{ act_out: OUT },
			{
				act_out_list: {
					dataSources: [{ entityCode: "act_out", columns: [{ column_cd: "number" }, { column_cd: "direction" }] }],
				},
			},
		);
		const e = errors();
		expect(e).not.toContain("is not a field on entity 'act_out'");
		expect(e).not.toContain("no visible column");
	});

	it("still refuses a view column the base does not have", () => {
		makeModule({ act_out: OUT }, { v: { dataSources: [{ entityCode: "act_out", columns: [{ column_cd: "nope" }] }] } });
		expect(errors()).toContain("column 'nope' is not a field on entity 'act_out'");
	});

	it("takes the base's toString when the alias has none, and resolves its own against the base's columns", () => {
		makeModule({ act_out: OUT, act_in: { ...OUT, filter: { doc_kind: "In" }, toString: "{number} {direction}" } });
		expect(errors()).not.toContain("toString");
		makeModule({ act_out: { ...OUT, toString: "{missing}" } });
		expect(errors()).toContain("'toString' references {missing}, which is not a column on 'act_out'");
	});

	it("accepts the module's own qualified code as aliasOf", () => {
		makeModule(
			{ act_out: { ...OUT, aliasOf: "ops.common_act" } },
			{ v: { dataSources: [{ entityCode: "act_out", columns: ["number"] }] } },
		);
		expect(errors()).not.toContain("is not a field on entity");
	});

	it("does not check the columns of an alias of another module's entity", () => {
		makeModule(
			{ act_out: { ...OUT, aliasOf: "fin.act" } },
			{ v: { dataSources: [{ entityCode: "act_out", columns: ["anything"] }] } },
		);
		const e = errors();
		expect(e).not.toContain("is not a field on entity 'act_out'");
		expect(e).not.toContain("is not a column on 'act_out'");
	});
});

describe("alias refusals mirror the installer", () => {
	it.each([
		[
			"fields",
			{ ...OUT, fields: { x: { dbDatatype: "varchar", fieldTypeCd: "text", flags: "V", description: "x" } } },
			"declares fields",
		],
		["views", { ...OUT, views: { v: { columns: { number: {} } } } }, "declares views"],
		["no filter", { aliasOf: "common_act", description: "x" }, 'has no "filter"'],
		["empty filter", { ...OUT, filter: {} }, 'has no "filter"'],
		["unknown filter column", { ...OUT, filter: { nope: "x" } }, "filter.nope: 'nope' is not a column"],
		["unknown default column", { ...OUT, defaults: { nope: "x" } }, "defaults.nope: 'nope' is not a column"],
		["filter and defaults overlap", { ...OUT, defaults: { doc_kind: "Out" } }, 'is in both "filter" and "defaults"'],
		["non-scalar value", { ...OUT, filter: { doc_kind: ["a"] } }, "must be a string, number or boolean"],
		[
			"unknown numberSequence column",
			{ ...OUT, numberSequence: { column: "nope", pattern: "{seq:4}" } },
			"numberSequence column 'nope' is not a column of 'common_act'",
		],
		["overlap differing only by case", { ...OUT, defaults: { DOC_KIND: "In" } }, 'is in both "filter" and "defaults"'],
		["missing base", { ...OUT, aliasOf: "ghost" }, "is not in this module's manifest"],
	])("%s", (_label, def, message) => {
		makeModule({ act_out: def as Record<string, unknown> });
		expect(errors()).toContain(message);
	});

	it("refuses an alias of an alias", () => {
		makeModule({ act_out: OUT, act_out2: { ...OUT, aliasOf: "act_out" } });
		expect(errors()).toContain("which is itself an alias");
	});

	it("compares column names case-insensitively, as the installer does", () => {
		makeModule({
			act_out: {
				...OUT,
				filter: { DOC_KIND: "Out" },
				defaults: { Direction: "out" },
				numberSequence: { column: "NUMBER", pattern: "{seq:4}" },
			},
		});
		expect(errors()).not.toMatch(/alias|filter|defaults|numberSequence|not a column/);
	});

	it("catches a filter/defaults overlap differing by case on an alias of another module's entity", () => {
		makeModule({ act_out: { ...OUT, aliasOf: "fin.act", defaults: { DOC_KIND: "In" } } });
		expect(errors()).toContain('is in both "filter" and "defaults"');
	});

	it("accepts a numberSequence on a column of the base", () => {
		makeModule({ act_out: { ...OUT, numberSequence: { column: "number", pattern: "{seq:4}" } } });
		expect(errors()).not.toContain("numberSequence");
	});

	it("does not check the numberSequence column of an alias of another module's entity", () => {
		makeModule({ act_out: { ...OUT, aliasOf: "fin.act", numberSequence: { column: "anything", pattern: "{seq:4}" } } });
		expect(errors()).not.toContain("numberSequence");
	});

	it("accepts a well-formed alias", () => {
		makeModule({ act_out: { ...OUT, defaults: { direction: "out" } } });
		const e = errors();
		expect(e).not.toMatch(/alias|filter|defaults/);
		expect(validate().errors.filter((x: { where: string }) => x.where.includes("act_out"))).toEqual([]);
	});
});
