// server.json (MCP registry manifest) repeats package.json's version and name.
// scripts/publish.sh keeps them in step; this fails if they drift anyway.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));

describe("server.json is in sync with package.json", () => {
	const pkg = read("package.json");
	const server = read("server.json");

	it("top-level version matches", () => {
		expect(server.version).toBe(pkg.version);
	});

	it("every npm package entry matches name and version", () => {
		const npm = server.packages.filter((p: { registryType: string }) => p.registryType === "npm");
		expect(npm.length).toBeGreaterThan(0);
		for (const p of npm) {
			expect(p.identifier).toBe(pkg.name);
			expect(p.version).toBe(pkg.version);
		}
	});
});
