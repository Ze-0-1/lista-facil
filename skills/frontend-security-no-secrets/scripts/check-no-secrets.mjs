#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const targetDir = path.resolve(process.argv[2] || 'frontend');

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage']);
const FORBIDDEN_FILENAMES = new Set(['.env', '.env.local', 'cypress.env.json']);

const SECRET_PATTERNS = [
  { name: 'OpenAI / Stripe style secret key', regex: /\b(?:sk|rk)_(?:live|test|proj)?[A-Za-z0-9_-]{16,}\b/g },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { name: 'GitHub Token', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g },
  { name: 'AWS Access Key ID', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'Hardcoded Bearer JWT', regex: /Bearer\s+eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g },
  { name: 'Private Key Block', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { name: 'Hardcoded apiKey/secret/token assignment', regex: /\b(?:api[_-]?key|api[_-]?secret|client[_-]?secret|auth[_-]?token|access[_-]?token)\s*[:=]\s*['"`][A-Za-z0-9_.-]{12,}['"`]/gi },
];

const findings = [];

function scan(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scan(fullPath);
      continue;
    }
    if (FORBIDDEN_FILENAMES.has(entry.name)) {
      findings.push({ file: fullPath, issue: `Forbidden secret file present: ${entry.name}` });
      continue;
    }
    if (!/\.(js|jsx|ts|tsx|mjs|cjs|json|html|css|env\.example)$/i.test(entry.name)) continue;
    const content = fs.readFileSync(fullPath, 'utf8');
    for (const { name, regex } of SECRET_PATTERNS) {
      regex.lastIndex = 0;
      if (regex.test(content)) {
        findings.push({ file: fullPath, issue: name });
      }
    }
  }
}

scan(targetDir);

if (findings.length > 0) {
  console.error('Potential secrets or forbidden files detected:');
  for (const f of findings) {
    console.error(`- ${f.file}: ${f.issue}`);
  }
  process.exit(1);
}

console.log(`OK: No hardcoded tokens or API keys found in ${targetDir}`);
