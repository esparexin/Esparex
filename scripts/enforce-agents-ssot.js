#!/usr/bin/env node

// Markdown policy belongs to guard-doc-hygiene. Check non-Markdown tool surfaces here.
const { execFileSync } = require('node:child_process');

const paths = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
const forbidden = [
  /^(?:\.config|\.kilo|\.kombai|\.claude|\.cursor)\//,
  /^\.vscode\/esparex-lockdown\.code-snippets$/,
  /(^|\/)\.cursorrules$/i,
  /(^|\/)AI[-_](CONTEXT|RULES|PROMPT|GOVERNANCE|BRAIN|SOP|SSOT|WORKFLOW)\.(json|ya?ml|txt)$/i,
  /(^|\/).*(ANTIGRAVITY|CURSOR|CLAUDE|KOMBAI|KILO).*\.(json|ya?ml)$/i,
];

for (const file of paths) {
  if (forbidden.some(pattern => pattern.test(file))) {
    console.error('Unexpected AI configuration:', file);
    process.exitCode = 1;
  }
}
