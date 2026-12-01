import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// Keep the HTML byte-for-byte outside the original script tags. In particular,
// a generated bootstrap must execute at the same point during HTML parsing.
export function externalizeScripts(root, pages) {
  for (const file of pages) {
    const documentPath = path.join(root, file);
    const html = fs.readFileSync(documentPath, 'utf8');
    const dom = new JSDOM(html, { includeNodeLocations: true });
    try {
      let output = html;
      for (const script of [...dom.window.document.scripts].reverse()) {
        if (script.hasAttribute('src') || !script.textContent) continue;
        if (script.attributes.length) throw Error('Unsupported inline bootstrap attributes');
        const location = dom.nodeLocation(script);
        if (!location?.endTag) throw Error('Incomplete inline bootstrap');
        const bytes = Buffer.from(script.textContent);
        const asset = '_next/static/bootstrap/' + digest(bytes) + '.js';
        writeAsset(root, asset, bytes);
        output = output.slice(0, location.startOffset) + '<script src="/' + asset + '"></script>' + output.slice(location.endOffset);
      }
      if (output !== html) fs.writeFileSync(documentPath, output);
    } finally { dom.window.close(); }
  }
}

function writeAsset(root, file, bytes) {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target)) fs.writeFileSync(target, bytes, { flag: 'wx' });
  else if (!fs.readFileSync(target).equals(bytes)) throw Error('Conflicting static assets at the same URL');
}

const isStatic = file => /^_next\/static\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:js|css|wasm)$/.test(file);

export function generationAssets(manifest) {
  return manifest.filter(({ file }) => {
    if (!file.startsWith('_next/static/')) return false;
    if (!isStatic(file)) throw Error('Unexpected static asset type');
    return true;
  });
}

// The previous release evidence contains both the uploaded bytes and its manifest.
// Only its own generation is carried forward, never an inherited grandparent.
export function retainPreviousAssets(root, previous) {
  const reports = path.join(previous, 'outputs/pages');
  const manifestBytes = fs.readFileSync(path.join(reports, 'artifact-manifest.json'));
  const policy = JSON.parse(fs.readFileSync(path.join(reports, 'release-policy.json'), 'utf8'));
  if (policy.profile !== 'pages' || policy.artifactId !== digest(manifestBytes)) throw Error('Previous Pages manifest mismatch');
  const manifest = JSON.parse(manifestBytes);
  const published = new Map(generationAssets(manifest).map(row => [row.file, row]));
  const ownList = path.join(reports, 'generation-assets.json');
  // The last inline-bootstrap release had no inherited files or generation list.
  const legacy = policy.artifactId === '3df97d36de0f17b26f75482fd00aee53e5f3ea034a0818f7c8e0ebeaa0341a35';
  const files = legacy ? [...published.keys()] : JSON.parse(fs.readFileSync(ownList, 'utf8'));
  if (!Array.isArray(files) || !files.length || new Set(files).size !== files.length) throw Error('Invalid previous asset list');
  for (const file of files) {
    const row = published.get(file);
    if (!row) throw Error('Previous asset missing from published manifest');
    const bytes = fs.readFileSync(path.join(previous, 'dist/client', file));
    if (row.bytes !== bytes.length || row.sha256 !== digest(bytes)) throw Error('Previous asset bytes differ from manifest');
    writeAsset(root, file, bytes);
  }
}
