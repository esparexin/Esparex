import fs from "node:fs";
import path from "node:path";

export const WEB_SRC = path.resolve(__dirname, "..");

export const ADMIN_SRC = path.resolve(WEB_SRC, "../../admin/src");

export const UI_SRC = path.resolve(WEB_SRC, "../../../packages/ui/src");

export function collectSourceFiles(dir: string, ext: string[]): string[] {
    const results: string[] = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (entry.name !== "node_modules" && entry.name !== ".next" && entry.name !== "__tests__") {
                results.push(...collectSourceFiles(fullPath, ext));
            }
        } else if (ext.some((e) => entry.name.endsWith(e))) {
            results.push(fullPath);
        }
    }
    return results;
}

// Include same-directory component sections so splitting a page cannot hide checked behavior.
export function readComponentSource(file: string, seen = new Set<string>()): string {
    if (seen.has(file)) return "";
    seen.add(file);
    const source = fs.readFileSync(file, "utf8");
    const sections = [...source.matchAll(/from ["'](\.\/[^"'/]+)["']/g)]
        .flatMap(([, name]) => [".ts", ".tsx"].map(ext => path.resolve(path.dirname(file), name + ext)))
        .filter((section) => fs.existsSync(section))
        .map((section) => readComponentSource(section, seen));
    return [source, ...sections].join("\n");
}
