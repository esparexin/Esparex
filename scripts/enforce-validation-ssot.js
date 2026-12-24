#!/usr/bin/env node

/**
 * Validation SSOT Governance Gate
 * 
 * 1. Verifies that configured forms and named transport contracts derive from
 *    the canonical Single Source of Truth (@esparex/contracts).
 * 2. Static analysis check ensuring optional string schemas with constraints (.min, .regex, authNameSchema)
 *    safely handle empty string form values via z.union([..., z.literal("")]) or .or("").
 */

const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");

const ts = require('typescript');
const { workspaces } = require('../.agents/policy_engine/POLICY_ENGINE.json');

function schemaOrigins(sources) {
    const options = { noLib: true, noResolve: true, types: [], target: ts.ScriptTarget.Latest };
    const host = ts.createCompilerHost(options);
    host.getSourceFile = file => sources.has(file)
        ? ts.createSourceFile(file, sources.get(file), options.target, true) : undefined;
    const program = ts.createProgram([...sources.keys()], options, host);
    const checker = program.getTypeChecker();
    const owners = new Map();
    const canonical = new Set();
    const shapes = new Map();
    const printer = ts.createPrinter({ removeComments: true });
    function shape(item) {
        // Compare declared wire members without binding names, comments or field order.
        if (item.heritageClauses || item.typeParameters) return;
        let members = item.members || item.type?.members;
        const call = item.initializer;
        if (call && ts.isCallExpression(call) && /^(?:z|zod)\.(?:strictObject|object)$/.test(call.expression.getText())) {
            members = call.arguments[0]?.properties;
        }
        if (!members?.length || !members.every(m => ts.isPropertySignature(m) || ts.isPropertyAssignment(m))) return;
        return members.map(m => printer.printNode(ts.EmitHint.Unspecified, m, item.getSourceFile())).sort().join('\n');
    }
    for (const source of program.getSourceFiles()) {
        const declarations = new Map();
        owners.set(source.fileName, declarations);
        for (const statement of source.statements) {
            if (!statement.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
            const items = ts.isVariableStatement(statement) ? statement.declarationList.declarations : [statement];
            for (const item of items) {
                if (!item.name || !ts.isIdentifier(item.name)) continue;
                declarations.set(item.name.text, item);
                if (source.fileName.includes('/packages/contracts/src/')) {
                    canonical.add(item.name.text);
                    const key = shape(item);
                    if (key && /(Schema|DTO|Payload|Request|Response)$/i.test(item.name.text)) shapes.set(key, item.name.text);
                }
            }
        }
    }
    function originates(node, seen, expected) {
        if (!node || seen.has(node)) return false;
        seen.add(node);
        if (ts.isIdentifier(node)) {
            if (ts.isPropertyAssignment(node.parent) && node.parent.name === node) return false;
            if (ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) return false;
            const symbol = ts.isShorthandPropertyAssignment(node.parent)
                ? checker.getShorthandAssignmentValueSymbol(node.parent) : checker.getSymbolAtLocation(node);
            return symbol?.declarations?.some(declaration => {
                if (ts.isImportSpecifier(declaration)) {
                    const from = declaration.parent.parent.parent.moduleSpecifier.text;
                    const name = (declaration.propertyName || declaration.name).text;
                    if (/^@esparex\/contracts(?:\/|$)/.test(from)) return canonical.has(name) && (!expected || name === expected || name === expected + "Schema");
                    if (!from.startsWith('.')) return false;
                    const target = path.resolve(path.dirname(node.getSourceFile().fileName), from);
                    const owner = owners.get(target + '.ts')?.get(name);
                    return originates(owner?.initializer, seen, expected);
                }
                if (ts.isVariableDeclaration(declaration)) return originates(declaration.initializer, seen, expected);
                return false;
            });
        }
        return ts.forEachChild(node, child => originates(child, seen, expected));
    }
    const failures = [];
    for (const [file, symbols] of owners) {
        if (file.includes('/packages/contracts/src/')) continue;
        for (const [name, item] of symbols) {
            const duplicate = shapes.get(shape(item));
            if (duplicate && /(Schema|DTO|Payload|Request|Response)$/i.test(name)) {
                failures.push(path.relative(repoRoot, file) + ': ' + name + ' copies ' + duplicate);
                continue;
            }
            const form = file.includes('/schemas/') && /Schema$/i.test(name);
            const mutation = /\/validators\/(auth|business)\.validator\.ts$/.test(file) &&
                /^(createBusiness|updateBusiness|login|verifyOtp)Schema$/.test(name);
            const collision = canonical.has(name) && /(Schema|DTO|Payload|Request|Response)$/i.test(name);
            if (!form && !mutation && !collision) continue;
            // A Mongoose persistence schema is not an API transport contract.
            if (file.includes('/adapters/outbound/persistence/') && item.initializer &&
                ts.isNewExpression(item.initializer) && item.initializer.expression.getText() === 'Schema') continue;
            const roots = item.heritageClauses || [item.initializer || item.type];
            if (!roots.some(root => originates(root, new Set(), collision ? name : null))) failures.push(path.relative(repoRoot, file) + ': ' + name);
        }
    }
    return failures;
}

function run() {
    const roots = Object.values(workspaces).map(rule => path.join(repoRoot, rule.path.replace('/**', ''), 'src'));
    const appSchemaRoots = roots.map(root => path.join(root, 'schemas'));
    const violations = [];

    // 2. Scan schema directories for forbidden Zod empty-string optional traps
    const schemaScanDirs = [
        ...appSchemaRoots,
        path.join(repoRoot, "packages", "contracts", "src", "v1", "authentication"),
        path.join(repoRoot, "packages", "contracts", "src", "v1", "businesses"),
        path.join(repoRoot, "packages", "contracts", "src", "v1", "common", "schema"),
    ];

    const walk = (dir) => {
        let results = [];
        if (!fs.existsSync(dir)) return results;
        for (const file of fs.readdirSync(dir)) {
            const full = path.join(dir, file);
            const stat = fs.statSync(full);
            if (stat.isDirectory()) {
                results = results.concat(walk(full));
            } else if (/\.(ts|tsx)$/.test(file)) {
                results.push(full);
            }
        }
        return results;
    };

    const sources = new Map();
    for (const file of roots.flatMap(walk)) {
        if (/\/(__tests__|__mocks__|tests)\/|\.(test|spec|d)\.tsx?$/.test(file)) continue;
        const text = fs.readFileSync(file, 'utf8');
        if (file.includes('/packages/contracts/src/') || file.includes('/schemas/') || file.includes('/validators/') ||
            /export\s+(?:type|interface|const|enum)\s+\w*(?:Schema|DTO|Payload|Request|Response)\b/i.test(text)) {
            sources.set(file, text);
        }
    }
    for (const name of ['business', 'auth']) {
        const required = path.join(repoRoot, 'core/src/validators', name + '.validator.ts');
        if (!sources.has(required)) violations.push('Missing core validator: ' + name);
    }
    violations.push(...schemaOrigins(sources));

    const allSchemaFiles = schemaScanDirs.flatMap(walk);

    for (const file of allSchemaFiles) {
        const content = fs.readFileSync(file, "utf8");
        const rel = path.relative(repoRoot, file);
        const lines = content.split("\n");

        lines.forEach((line, idx) => {
            // Flag direct usage of authNameSchema.optional() without empty string union
            if (/\bauthNameSchema\.optional\(\)/.test(line) && !/z\.literal\(["']["']\)/.test(line) && !/\.or\(/.test(line)) {
                violations.push(
                    `[ZOD EMPTY-STRING TRAP] ${rel}:${idx + 1} uses authNameSchema.optional() without z.literal(""). Use z.union([authNameSchema, z.literal("")]).optional() instead.`
                );
            }
            // Flag constrained optional STRING chains that reject "" from form inputs
            // (min/length/email/regex/url/uuid/datetime). Array/object/number chains
            // (z.array/z.object/z.number/z.enum) are excluded — "" never binds to them.
            const isStringChain = /z\.string\(\)/.test(line) && !/z\.(array|object|number|enum|boolean)\(/.test(line);
            const hasRejectingConstraint = /\.(min|length|email|regex|url|uuid|datetime)\(/.test(line);
            const hasOptional = /\.optional\(\)/.test(line);
            const hasEmptyEscape = /z\.literal\(["']["']\)/.test(line) || /\.or\(/.test(line) || /z\.union\(/.test(line) || /z\.preprocess\(/.test(line);
            if (isStringChain && hasRejectingConstraint && hasOptional && !hasEmptyEscape) {
                violations.push(
                    `[ZOD EMPTY-STRING TRAP] ${rel}:${idx + 1} uses a constrained z.string().optional() without z.literal(""). Use z.union([<schema>, z.literal("")]).optional() instead.`
                );
            }
        });
    }

    if (violations.length > 0) {
        console.error("❌ Validation SSOT Governance Gate Violation!");
        console.error("Validation schemas must import and extend canonical contracts from @esparex/contracts and handle empty strings on optional fields.\n");
        for (const v of violations) {
            console.error(`- ${v}`);
        }
        process.exit(1);
    } else {
        console.log("✅ Validation SSOT Governance Gate Passed — Checked configured contract symbols and optional fields.");
    }
}

if (require.main === module) run();
module.exports = { schemaOrigins };
