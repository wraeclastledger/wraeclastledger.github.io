import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectMaintenance } from './check-maintenance.mjs';
import { WEBSITE_ORIGIN } from './build-policy.mjs';

function findEvidence(repo, gh) {
  const runs = JSON.parse(gh(['run', 'list', '--workflow', 'pages.yml', '--branch', 'main',
    '--event', 'workflow_dispatch', '--status', 'success', '--limit', '100', '--json', 'databaseId,updatedAt']));
  if (!Array.isArray(runs) || runs.some(run => !Number.isSafeInteger(run?.databaseId) || run.databaseId <= 0 ||
      !Number.isFinite(Date.parse(run.updatedAt)))) throw Error('Invalid Pages run listing');
  if (!runs.length) return { reason: 'GitHub lists no previous successful Pages publication.' };
  const latest = runs.reduce((a, b) => Date.parse(a.updatedAt) >= Date.parse(b.updatedAt) ? a : b);
  const run = String(latest.databaseId);
  const result = JSON.parse(gh(['api', `repos/${repo}/actions/runs/${run}/artifacts?name=release-evidence&per_page=100`]));
  if (!Array.isArray(result?.artifacts) || result.total_count !== result.artifacts.length || result.total_count > 1) {
    throw Error('Incomplete or ambiguous release-evidence listing');
  }
  if (!result.artifacts.length) return { reason: 'GitHub lists no release-evidence archive for the previous publication.' };
  const [artifact] = result.artifacts;
  if (artifact?.name !== 'release-evidence' || typeof artifact.expired !== 'boolean') throw Error('Invalid release-evidence metadata');
  return artifact.expired ? { reason: 'GitHub marks the previous release-evidence archive expired.' } : { run };
}

export async function preparePreviousPages(env, gh, readLive) {
  const evidence = findEvidence(env.GITHUB_REPOSITORY, gh);
  const response = await readLive(WEBSITE_ORIGIN + '/', { redirect: 'error', signal: AbortSignal.timeout(30000) });
  if (response.status !== 200) throw Error(`Live index returned HTTP ${response.status}`);
  const live = Buffer.from(await response.arrayBuffer());
  if (!live.length) throw Error('Empty live index');

  if (evidence.reason) {
    const warning = evidence.reason + ' Live homepage returned 200. Skipped the byte comparison and previous assets. An open tab may need a reload.';
    console.warn('::warning::' + warning);
    fs.appendFileSync(env.GITHUB_STEP_SUMMARY, warning + '\n\n');
    fs.appendFileSync(env.GITHUB_ENV, 'PREVIOUS_PAGES_EVIDENCE=\n');
    return;
  }
  const directory = path.join(env.RUNNER_TEMP, 'previous-pages');
  gh(['run', 'download', evidence.run, '--name', 'release-evidence', '--dir', directory]);
  const archived = fs.readFileSync(path.join(directory, 'dist/client/index.html'));
  if (!archived.equals(live)) {
    const maintenance = fileURLToPath(new URL('../ops/maintenance/', import.meta.url));
    inspectMaintenance(maintenance);
    if (!live.equals(fs.readFileSync(path.join(maintenance, 'index.html')))) throw Error('Live index differs from the previous publication and reviewed maintenance page');
  }
  fs.appendFileSync(env.GITHUB_ENV, 'PREVIOUS_PAGES_EVIDENCE=' + directory + '\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await preparePreviousPages(process.env, args => execFileSync('gh', args, { encoding: 'utf8' }), fetch);
}
