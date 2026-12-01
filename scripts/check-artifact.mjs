import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { inspectArtifact } from './artifact-policy.mjs';
import { retainBuildMetadata } from './static-metadata.mjs';
import { externalizeScripts, generationAssets, retainPreviousAssets } from './static-scripts.mjs';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--profile')) {
  throw new Error('Usage: node scripts/check-artifact.mjs [--profile same-origin|pages]');
}
const profile = args[1] || 'same-origin';
const root = new URL('../dist/client/', import.meta.url);
const output = new URL(`../outputs/${profile}/`, import.meta.url);
fs.mkdirSync(output, { recursive: true });
retainBuildMetadata(fileURLToPath(root), fileURLToPath(output));
const original = inspectArtifact(root, profile, { allowBuildScripts: true });
externalizeScripts(fileURLToPath(root), original.manifest.map(row => row.file).filter(file => file.endsWith('.html')));
let result = inspectArtifact(root, profile);
if (profile === 'pages') {
  const files = generationAssets(result.manifest).map(row => row.file);
  fs.writeFileSync(new URL('generation-assets.json', output), JSON.stringify(files, null, 2) + '\n');
  if (process.env.PREVIOUS_PAGES_EVIDENCE) {
    retainPreviousAssets(fileURLToPath(root), process.env.PREVIOUS_PAGES_EVIDENCE);
    result = inspectArtifact(root, profile);
  }
}
const manifestText = JSON.stringify(result.manifest, null, 2) + '\n';
fs.writeFileSync(new URL('artifact-manifest.json', output), manifestText);
fs.writeFileSync(new URL('release-policy.json', output), JSON.stringify({
  profile, apiUrl: result.apiUrl, summaryApiUrl: result.summaryApiUrl,
  artifactId: createHash('sha256').update(manifestText).digest('hex'),
  headers: result.headers,
  deploymentStatus: 'prepared-only',
}, null, 2) + '\n');
fs.writeFileSync(new URL('../tests/artifact-manifest.json', import.meta.url), manifestText);
console.log(`Static ${profile} artifact: ${result.manifest.length} files; content/profile checks passed. Header policy prepared, not applied.`);
