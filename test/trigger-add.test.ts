// dforge_trigger_add: before_insert / before_update run ahead of the write and are never async
// (the platform refuses `async: true` on them at pack and install) — dForge-core #1909.

import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { triggerAdd } from "../src/tools/behavior";
import { applyToDisk } from "../src/tools/apply";

let dir: string;

beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), "dforge-trigger-"));
	writeFileSync(join(dir, "manifest.json"), JSON.stringify({ code: "shop", displayName: "Shop", entities: {} }));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const triggers = () => JSON.parse(readFileSync(join(dir, "logic/triggers.json"), "utf8")).triggers;
const add = (event: string, async?: boolean) =>
	triggerAdd({ moduleDir: dir, code: "t1", entity: "order", event: event as never, action: "fill", async });

describe("triggerAdd", () => {
	it("writes a before_insert trigger without an async flag", () => {
		applyToDisk(dir, add("before_insert"));

		expect(triggers()).toEqual([{ code: "t1", entity: "order", event: "before_insert", action: "fill" }]);
	});

	it("accepts async: false on a before trigger", () => {
		applyToDisk(dir, add("before_update", false));

		expect(triggers()[0].async).toBeUndefined();
	});

	it("refuses async: true on a before trigger", () => {
		expect(() => add("before_update", true)).toThrow(/cannot be async/);
	});

	it("keeps the async default for every other event", () => {
		applyToDisk(dir, add("update"));

		expect(triggers()[0].async).toBe(true);
	});
});
