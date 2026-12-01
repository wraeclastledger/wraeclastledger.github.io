# Pages workflow guide

Source CI validates without deploying. `.github/workflows/pages.yml` publishes a
reviewed static artifact; `.github/workflows/maintenance.yml` publishes the bounded
maintenance notice. Both are manual workflows. Files under `ops/*.yml.example`
are reference copies, not active workflows.

## Build profiles

- `npm run validate` uses same-origin `/web/v2` for strategy reads and `/web/v1`
  only for the closed community summary.
- `npm run validate:pages` uses those same paths at `https://api.wraeclastledger.com`.
- Export builds reject local review flags and alternative API addresses.
- Both write `dist/client`; preserve a candidate before building another profile.
  Generated reports remain outside the website in `outputs/<profile>/`.

The build makes no API requests. Passing does not prove production CORS, headers
or browser behavior. See [release checks](../PRODUCTION_READINESS.md).

## Artifact review

`artifact-manifest.json` lists file sizes and SHA256 hashes. `release-policy.json`
records the selected profile, strategy and summary API URLs, manifest digest and proposed headers.
Both HTML exports use same-origin, content-hashed bootstrap files. The script
policy is stable across builds. The Pages workflow retrieves the last successful
publication's release evidence and compares its index with the live page. It
copies one generation of verified static assets for older tabs, including chunks,
workers, CSS and WASM. The new generation list excludes those inherited files.
The checked maintenance page is also a valid starting point for restoring the
website. If GitHub confirms the previous run or archive is absent or the archive
has expired, preparation checks that the live homepage returns HTTP 200 with a
body, reports the skipped byte comparison in the job summary, and builds without
inherited assets. An open tab may need a reload. Lookup and download failures,
incomplete responses, mismatched files and failed live checks stop preparation.
Retain previous release evidence for exact rollback.

For the first deployment of external scripts, serve the candidate under the
existing policy. Verify the home, strategy and 404 pages and the previous assets.
Allow ten minutes after verifying the new HTML is live. Make fresh requests on
the apex and www, verify redirects and page bytes, and exercise the home page,
a strategy and the 404 page before approving removal of the retired inline
hashes. Restoring an inline-script release also requires
restoring its compatible policy before serving its HTML.

Vite metadata remains in build evidence rather than the static directory. Hidden
entries are rejected because Pages packaging omits them. Compare the downloaded
release evidence and the actual Pages package with the manifest before publishing.

The scanner checks bounded known review/private content, linked files, source maps
and profile mix-ups. It does not replace source/artifact review. Public repository
content should be useful to users or contributors; internal planning, operational
records and personal data belong outside this repository.

## Manual publication

Dispatch from main with the full tested source SHA. The preparation job verifies
main ancestry and the configured website target, then validates and retains the
candidate and manifest/policy evidence. Repository workflow definitions specify
the exact permissions, pinned tools and artifact-retention period.

Review the generated artifact and compatible response policy before approving the
protected deployment job. That job publishes the packaged bytes without rebuilding.
Header proposals are evidence files; GitHub Pages does not apply them automatically.

After publication, verify file identity, API/browser behavior and actual policy
enforcement using the [release checklist](LAUNCH_CHECKLIST.md). Keep operational
account configuration and internal acceptance records in maintainer documentation.

## Recovery

Retain each accepted artifact, manifest, source revision and compatible policy.
A rebuild of an older source revision is not necessarily byte-identical recovery.
Use a reviewed path that restores the identified artifact without rerunning its
build, and verify the resulting website. Recovery must not roll back application data.

The maintenance workflow packages only the two checked static documents under
`ops/maintenance/`, without application dependency installation or builds.
`scripts/check-maintenance.mjs` rejects changed, extra or linked files. This is
a static replacement, not proof that a site was unpublished or cached copies removed.
