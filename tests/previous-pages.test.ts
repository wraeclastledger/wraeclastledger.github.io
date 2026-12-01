import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { preparePreviousPages } from '../scripts/previous-pages.mjs';

const runs = [{ databaseId: 7, updatedAt: '2026-01-03T00:00:00Z' }, { databaseId: 8, updatedAt: '2026-01-01T00:00:00Z' }];
const available = { total_count: 1, artifacts: [{ name: 'release-evidence', expired: false }] };
let root: string;
beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'wl-pages-')); });
afterEach(() => { vi.restoreAllMocks(); fs.rmSync(root, {recursive:true, force:true}); });

function fixture() {
  const env = { GITHUB_REPOSITORY: 'example/site', RUNNER_TEMP: root,
    GITHUB_ENV: path.join(root, 'env'), GITHUB_STEP_SUMMARY: path.join(root, 'summary') };
  const gh = vi.fn((args: string[]) => {
    if (args[0] === 'api') return JSON.stringify(available);
    if (args[1] === 'list') return JSON.stringify(runs);
    const dir = path.join(root, 'previous-pages/dist/client');
    fs.mkdirSync(dir, {recursive:true});
    fs.writeFileSync(path.join(dir, 'index.html'), 'published');
    return '';
  });
  const live = vi.fn(async () => new Response('published'));
  return { env, gh, live, prepare: () => preparePreviousPages(env, gh, live) };
}

describe('previous Pages publication', () => {
  it.each(['published', 'maintenance'])('accepts the verified %s page', async page => {
    const f = fixture();
    if (page === 'maintenance') f.live.mockResolvedValue(new Response(fs.readFileSync('ops/maintenance/index.html', 'utf8')));
    await f.prepare();
    expect(f.gh).toHaveBeenCalledWith(['run','download','7','--name','release-evidence','--dir',path.join(root,'previous-pages')]);
    expect(fs.readFileSync(f.env.GITHUB_ENV,'utf8')).toBe('PREVIOUS_PAGES_EVIDENCE=' + path.join(root,'previous-pages') + '\n');
  });
  it.each(['absent run', 'absent archive', 'expired archive'])('warns and checks the live homepage for %s', async reason => {
    const f = fixture();
    if (reason === 'absent run') f.gh.mockReturnValueOnce('[]');
    else f.gh.mockReturnValueOnce(JSON.stringify(runs)).mockReturnValueOnce(JSON.stringify(reason === 'absent archive'
      ? {total_count:0, artifacts:[]} : {total_count:1, artifacts:[{name:'release-evidence',expired:true}]}));
    const warning = vi.spyOn(console,'warn').mockImplementation(() => {});
    await f.prepare();
    expect(f.live).toHaveBeenCalledOnce();
    expect(f.gh.mock.calls.some(([args]) => args.includes('download'))).toBe(false);
    expect(warning).toHaveBeenCalledOnce();
    expect(fs.readFileSync(f.env.GITHUB_STEP_SUMMARY,'utf8')).toContain('Skipped the byte comparison and previous assets');
    expect(fs.readFileSync(f.env.GITHUB_ENV,'utf8')).toBe('PREVIOUS_PAGES_EVIDENCE=\n');
  });
  it.each(['run listing','artifact listing','download'])('stops on a failed %s', async phase => {
    const f = fixture();
    if (phase !== 'run listing') f.gh.mockReturnValueOnce(JSON.stringify(runs));
    if (phase === 'download') f.gh.mockReturnValueOnce(JSON.stringify(available));
    f.gh.mockImplementationOnce(() => { throw Error('command failed'); });
    await expect(f.prepare()).rejects.toThrow('command failed');
    expect(fs.existsSync(f.env.GITHUB_ENV)).toBe(false);
    expect(fs.existsSync(f.env.GITHUB_STEP_SUMMARY)).toBe(false);
  });
  it.each(['{}','{"total_count":1,"artifacts":[]}','{"total_count":1,"artifacts":[{"name":"release-evidence"}]}'])(
    'rejects malformed or incomplete artifact metadata %s', async payload => {
      const f = fixture();
      f.gh.mockReturnValueOnce(JSON.stringify(runs)).mockReturnValueOnce(payload);
      await expect(f.prepare()).rejects.toThrow();
      expect(fs.existsSync(f.env.GITHUB_ENV)).toBe(false);
    });
  it.each([302, 503, 200])('requires a healthy nonempty homepage even without an archive (HTTP %i)', async status => {
    const f = fixture();
    f.gh.mockReturnValueOnce('[]');
    f.live.mockResolvedValue(new Response('', {status}));
    await expect(f.prepare()).rejects.toThrow(/Live index|Empty live index/);
    expect(fs.existsSync(f.env.GITHUB_ENV)).toBe(false);
  });
  it('stops on unexpected live bytes', async () => {
    const f = fixture();
    f.live.mockResolvedValue(new Response('different deployment'));
    await expect(f.prepare()).rejects.toThrow('Live index differs');
    expect(fs.existsSync(f.env.GITHUB_ENV)).toBe(false);
  });
});
