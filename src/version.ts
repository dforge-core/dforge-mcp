import { readFileSync } from "node:fs";
import * as path from "node:path";

/**
 * This server's package version. Read from package.json one level above the
 * running file: `src/` under the tests, `dist/` in the bundle.
 */
export const PKG_VERSION: string = (() => {
	try {
		return (JSON.parse(readFileSync(path.join(__dirname, "..", "package.json"), "utf8")) as { version: string })
			.version;
	} catch {
		return "0.0.0";
	}
})();
