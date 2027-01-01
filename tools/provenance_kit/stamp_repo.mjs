#!/usr/bin/env node
/**
 * stamp_repo.mjs
 * Portable, zero-dependency Node.js 22 ESM CLI for cryptographic repository
 * provenance, verification, and 1-command scaffolding across any GitHub repo.
 *
 * Modes:
 *   node stamp_repo.mjs [--repo <dir>]
 *     Generate/refresh PROVENANCE_MANIFEST.json anchored by CVE/1 canonical SHA-256.
 *
 *   node stamp_repo.mjs --verify [--repo <dir>]
 *     Verify every file in <dir> matches PROVENANCE_MANIFEST.json byte-for-byte.
 *
 *   node stamp_repo.mjs --init --repo <dir> [--title "..."] [--description "..."]
 *       [--author "Alexdere"] [--repo-url "..."] [--version "0.1.0"] [--force]
 *     Scaffold LICENSE (verbatim AGPL-3.0), COMMERCIAL_LICENSE.md, NOTICE,
 *     CITATION.cff, .zenodo.json, .github/workflows/provenance-release.yml,
 *     self-contained tools/provenance_kit/, and PROVENANCE_MANIFEST.json.
 */

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { hashCVE1 } from "./cve1_hash.mjs";

const KIT_DIR = path.dirname(fileURLToPath(import.meta.url));
const KIT_REPO_ROOT = path.resolve(KIT_DIR, "..", "..");

export const MANIFEST_FILENAME = "PROVENANCE_MANIFEST.json";
export const SCHEMA_ID = "provenance-manifest/1";

const EXCLUDED_DIRS = new Set([".git", "node_modules", "__pycache__"]);
const EXCLUDED_ROOT_FILES = new Set([
  "PROVENANCE_MANIFEST.json",
  "PROVENANCE_MANIFEST.json.ots",
  "PROVENANCE_MANIFEST.json.tsr",
  "PROVENANCE_MANIFEST.json.tsq",
  "PROVENANCE_MANIFEST.json.asc",
  "SHA256SUMS.txt",
]);

function sha256Buffer(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function toPosix(relPath) {
  return relPath.split(path.sep).join("/");
}

function walkFiles(rootDir, currentDir = rootDir, out = []) {
  for (const ent of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(ent.name)) continue;
    const full = path.join(currentDir, ent.name);
    if (ent.isDirectory()) {
      walkFiles(rootDir, full, out);
    } else if (ent.isFile()) {
      const rel = toPosix(path.relative(rootDir, full));
      if (EXCLUDED_ROOT_FILES.has(rel)) continue;
      out.push({ full, rel });
    }
  }
  return out;
}

export function scanInventory(repoDir) {
  const absRoot = path.resolve(repoDir);
  const raw = walkFiles(absRoot);
  const files = raw.map(({ full, rel }) => {
    const data = fs.readFileSync(full);
    return {
      path: rel,
      bytes: data.length,
      sha256: sha256Buffer(data),
    };
  });
  // Strict raw UTF-8 byte order to match CVE/1 canonical sorting
  files.sort((a, b) =>
    Buffer.compare(Buffer.from(a.path, "utf8"), Buffer.from(b.path, "utf8"))
  );
  return files;
}

function tryGit(repoDir, args) {
  try {
    return execFileSync("git", args, {
      cwd: repoDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

function readGitMetadata(repoDir) {
  const inside = tryGit(repoDir, ["rev-parse", "--is-inside-work-tree"]);
  if (inside !== "true") {
    return {
      remote_url: null,
      branch: null,
      parent_commit: null,
      milestone_tags: [],
    };
  }
  const remote_url = tryGit(repoDir, ["remote", "get-url", "origin"]) || null;
  const branch = tryGit(repoDir, ["rev-parse", "--abbrev-ref", "HEAD"]) || null;
  const parent_commit = tryGit(repoDir, ["rev-parse", "HEAD"]) || null;
  const tagLines = tryGit(repoDir, [
    "tag",
    "-l",
    "--sort=creatordate",
    "--format=%(refname:short)|%(objectname)|%(creatordate:iso-strict)",
  ]);
  const milestone_tags = tagLines
    ? tagLines
        .split("\n")
        .filter(Boolean)
        .map((line) => {
          const [tag, commit, date] = line.split("|");
          return { tag, commit, date: date || null };
        })
    : [];
  return { remote_url, branch, parent_commit, milestone_tags };
}

function extractYamlScalar(text, key) {
  const re = new RegExp(`^${key}:\\s*(?:"([^"]*)"|'([^']*)'|([^\\n#]+))`, "m");
  const m = text.match(re);
  if (!m) return null;
  return (m[1] ?? m[2] ?? m[3] ?? "").trim() || null;
}

function readProjectMetadata(repoDir) {
  let title = path.basename(path.resolve(repoDir));
  let author = null;
  let license = null;
  let version = null;
  let repository_url = null;
  let doi = null;

  const zenodoPath = path.join(repoDir, ".zenodo.json");
  if (fs.existsSync(zenodoPath)) {
    try {
      const z = JSON.parse(fs.readFileSync(zenodoPath, "utf8"));
      if (z.title) title = z.title;
      if (z.license) license = z.license;
      if (Array.isArray(z.creators) && z.creators[0]?.name) {
        author = z.creators[0].name;
      }
      if (Array.isArray(z.related_identifiers)) {
        const rel = z.related_identifiers.find((r) => r.scheme === "url");
        if (rel?.identifier) repository_url = rel.identifier;
      }
    } catch {
      // Leave defaults if .zenodo.json is malformed
    }
  }

  const cffPath = path.join(repoDir, "CITATION.cff");
  if (fs.existsSync(cffPath)) {
    const cff = fs.readFileSync(cffPath, "utf8");
    title = extractYamlScalar(cff, "title") || title;
    license = extractYamlScalar(cff, "license") || license;
    version = extractYamlScalar(cff, "version") || version;
    repository_url = extractYamlScalar(cff, "repository-code") || repository_url;
    doi = extractYamlScalar(cff, "doi") || null;
    if (!author) {
      const m = cff.match(/^authors:\s*\n\s*-\s*name:\s*(?:"([^"]*)"|'([^']*)'|([^\n#]+))/m);
      if (m) author = (m[1] ?? m[2] ?? m[3] ?? "").trim() || null;
    }
  }

  return { title, author, license, version, repository_url, doi };
}

export function buildManifest(repoDir) {
  const absRoot = path.resolve(repoDir);
  const files = scanInventory(absRoot);
  const content_cve1_root = hashCVE1(files);
  const total_bytes = files.reduce((acc, f) => acc + f.bytes, 0);
  const project = readProjectMetadata(absRoot);
  const git = readGitMetadata(absRoot);

  const manifest = {
    schema: SCHEMA_ID,
    hash_algorithm: "CVE/1+SHA-256 (domain: graphmap/cve1\\0)",
    project,
    git,
    summary: {
      file_count: files.length,
      total_bytes,
    },
    content_cve1_root,
    note: "content_cve1_root is a pure deterministic function of the sorted `files` inventory (excluding PROVENANCE_MANIFEST.json and detached timestamp proofs). Committing this manifest never invalidates the root.",
    files,
  };

  const json = JSON.stringify(manifest, null, 2) + "\n";
  const outPath = path.join(absRoot, MANIFEST_FILENAME);
  fs.writeFileSync(outPath, json, "utf8");
  const manifest_sha256 = sha256Buffer(Buffer.from(json, "utf8"));

  return { manifest, outPath, manifest_sha256 };
}

export function verifyManifest(repoDir) {
  const absRoot = path.resolve(repoDir);
  const manifestPath = path.join(absRoot, MANIFEST_FILENAME);
  if (!fs.existsSync(manifestPath)) {
    return {
      ok: false,
      errors: [`Missing ${MANIFEST_FILENAME} in ${absRoot}`],
    };
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const expectedFiles = Array.isArray(manifest.files) ? manifest.files : [];
  const actualFiles = scanInventory(absRoot);

  const expectedMap = new Map(expectedFiles.map((f) => [f.path, f]));
  const actualMap = new Map(actualFiles.map((f) => [f.path, f]));
  const errors = [];

  for (const f of expectedFiles) {
    const act = actualMap.get(f.path);
    if (!act) {
      errors.push(`MISSING: ${f.path}`);
    } else if (act.bytes !== f.bytes || act.sha256 !== f.sha256) {
      errors.push(
        `MODIFIED: ${f.path} (expected ${f.bytes}B/${f.sha256.slice(0, 12)}, got ${act.bytes}B/${act.sha256.slice(0, 12)})`
      );
    }
  }
  for (const f of actualFiles) {
    if (!expectedMap.has(f.path)) {
      errors.push(`EXTRA: ${f.path}`);
    }
  }

  const actualRoot = hashCVE1(actualFiles);
  if (actualRoot !== manifest.content_cve1_root) {
    errors.push(
      `ROOT_MISMATCH: expected ${manifest.content_cve1_root}, got ${actualRoot}`
    );
  }
  if (expectedFiles.length !== actualFiles.length) {
    errors.push(
      `COUNT_MISMATCH: expected ${expectedFiles.length}, got ${actualFiles.length}`
    );
  }

  const manifest_sha256 = sha256Buffer(fs.readFileSync(manifestPath));
  return {
    ok: errors.length === 0,
    errors,
    file_count: actualFiles.length,
    content_cve1_root: actualRoot,
    manifest_sha256,
  };
}

function writeIfAllowed(targetPath, content, force, written, skipped) {
  if (fs.existsSync(targetPath) && !force) {
    skipped.push(targetPath);
    return;
  }
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, "utf8");
  written.push(targetPath);
}

function readBundledAgpl() {
  const candidates = [
    path.join(KIT_REPO_ROOT, "LICENSE"),
    path.join(KIT_DIR, "LICENSE.AGPL-3.0"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const txt = fs.readFileSync(p, "utf8");
      if (txt.includes("GNU AFFERO GENERAL PUBLIC LICENSE")) return txt;
    }
  }
  throw new Error(
    "Could not locate verbatim AGPL-3.0 LICENSE alongside provenance_kit."
  );
}

function renderReleaseWorkflow() {
  return `name: Provenance & Release Timestamp

on:
  push:
    tags:
      - "v*"
  workflow_dispatch:

permissions:
  contents: write

jobs:
  provenance-release:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Verify CVE/1 PROVENANCE_MANIFEST.json
        run: node tools/provenance_kit/stamp_repo.mjs --verify

      - name: Generate SHA256SUMS.txt
        run: |
          sha256sum PROVENANCE_MANIFEST.json LICENSE COMMERCIAL_LICENSE.md NOTICE CITATION.cff .zenodo.json > SHA256SUMS.txt
          cat SHA256SUMS.txt

      - name: Request RFC-3161 FreeTSA timestamp receipt
        continue-on-error: true
        run: |
          openssl ts -query -data PROVENANCE_MANIFEST.json -no_nonce -sha256 -cert -out PROVENANCE_MANIFEST.json.tsq
          curl -fsSL -H "Content-Type: application/timestamp-query" \\
            --data-binary @PROVENANCE_MANIFEST.json.tsq \\
            https://freetsa.org/tsr -o PROVENANCE_MANIFEST.json.tsr
          ls -lh PROVENANCE_MANIFEST.json.tsq PROVENANCE_MANIFEST.json.tsr

      - name: Stamp OpenTimestamps Bitcoin-anchored receipt
        continue-on-error: true
        run: |
          python3 -m pip install --quiet opentimestamps-client
          ots stamp PROVENANCE_MANIFEST.json
          ls -lh PROVENANCE_MANIFEST.json.ots

      - name: Publish or attach provenance artifacts to GitHub Release
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
        run: |
          TAG="\${GITHUB_REF_NAME}"
          if [[ "\${GITHUB_REF_TYPE}" != "tag" ]]; then
            echo "workflow_dispatch run (not a tag): skipping GitHub Release upload."
            exit 0
          fi
          ASSETS=(PROVENANCE_MANIFEST.json SHA256SUMS.txt)
          for f in PROVENANCE_MANIFEST.json.tsq PROVENANCE_MANIFEST.json.tsr PROVENANCE_MANIFEST.json.ots; do
            [[ -f "$f" ]] && ASSETS+=("$f")
          done
          if gh release view "$TAG" >/dev/null 2>&1; then
            gh release upload "$TAG" "\${ASSETS[@]}" --clobber
          else
            gh release create "$TAG" "\${ASSETS[@]}" \\
              --title "$TAG" \\
              --generate-notes
          fi
`;
}

export function scaffoldRepo(opts) {
  const targetDir = path.resolve(opts.repo);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const repoName = path.basename(targetDir);
  const author = opts.author || "Alexdere";
  const authorUrl = opts.authorUrl || `https://github.com/${author}`;
  const repoUrl = opts.repoUrl || `${authorUrl}/${repoName}`;
  const title = opts.title || repoName;
  const description =
    opts.description || `${title} — open-source research and software by ${author}.`;
  const version = opts.version || "0.1.0";
  const dateReleased = opts.date || new Date().toISOString().slice(0, 10);
  const year = dateReleased.slice(0, 4);
  const force = Boolean(opts.force);

  const written = [];
  const skipped = [];

  writeIfAllowed(
    path.join(targetDir, "LICENSE"),
    readBundledAgpl(),
    force,
    written,
    skipped
  );

  const commercialLicense = `# Dual-Licensing Policy — Open Source (\`AGPL-3.0-or-later\`) & Commercial License

This repository (\`${repoName}\`) is offered under a **dual-licensing model** maintained by **${author}** (\`${authorUrl}\`).

## 1. Open-Source & Non-Commercial License (Free)

All original code, weights, schemas, and documentation are licensed under the **GNU Affero General Public License, Version 3 or (at your option) any later version** (\`SPDX-License-Identifier: AGPL-3.0-or-later\`). See [\`LICENSE\`](./LICENSE) for the binding full text.

- Free to use, study, modify, benchmark, and redistribute (including non-commercial and research use).
- Derivatives and network-accessible services must remain open under \`AGPL-3.0-or-later\` and retain copyright, [\`NOTICE\`](./NOTICE), and attribution.

## 2. Commercial / Proprietary License Option

To embed or operate this software inside a closed-source, proprietary, or commercial product/service without \`AGPL-3.0-or-later\` copyleft obligations, contact **${author}** via [${authorUrl}](${authorUrl}) for a separate commercial license.

## 3. Open Disclosure & Provenance

Public timestamped releases (\`PROVENANCE_MANIFEST.json\`, GitHub Releases, optional Zenodo DOI via \`.zenodo.json\`, RFC-3161 \`.tsr\`, and OpenTimestamps \`.ots\`) establish verifiable authorship lineage and defensive prior art.

*Disclaimer: Summary policy only, not legal advice. [\`LICENSE\`](./LICENSE) is the binding open-source license text.*
`;
  writeIfAllowed(
    path.join(targetDir, "COMMERCIAL_LICENSE.md"),
    commercialLicense,
    force,
    written,
    skipped
  );

  const notice = `${title}
Copyright (c) ${year} ${author} (${authorUrl})

SPDX-License-Identifier: AGPL-3.0-or-later
Dual-Licensing: See COMMERCIAL_LICENSE.md for proprietary/commercial licensing.
Citation Metadata: See CITATION.cff and .zenodo.json.
Cryptographic Manifest: See PROVENANCE_MANIFEST.json (CVE/1 canonical SHA-256).
Repository: ${repoUrl}

Pursuant to GNU AGPL-3.0-or-later (Sections 5 and 7), retain this NOTICE file
and all original copyright, authorship, and provenance attribution notices
intact when redistributing, modifying, or serving modified versions.
`;
  writeIfAllowed(
    path.join(targetDir, "NOTICE"),
    notice,
    force,
    written,
    skipped
  );

  const contributing = `# Contributing to \`${repoName}\`

Thank you for your interest in contributing!

## 1. Dual-Licensing Inbound Contribution Grant (Required for All PRs)

This repository is **dual-licensed** under GNU **\`AGPL-3.0-or-later\`** ([\`LICENSE\`](./LICENSE)) with a separate commercial/proprietary licensing option ([\`COMMERCIAL_LICENSE.md\`](./COMMERCIAL_LICENSE.md)).

To preserve the maintainer's ability to offer both open-source and commercial licenses (and to relicense components under permissive licenses such as MIT or Apache-2.0 in the future), **by submitting a pull request, patch, or other contribution, you agree that:**

1. Your contribution is your original work (or you have the legal right to submit it under these terms).
2. You grant **${author}** (\`${authorUrl}\`) a **perpetual, irrevocable, worldwide, non-exclusive, royalty-free, sublicensable license** to use, reproduce, modify, distribute, and sublicense your contribution under \`AGPL-3.0-or-later\`, a separate commercial license per [\`COMMERCIAL_LICENSE.md\`](./COMMERCIAL_LICENSE.md), and any future open-source license selected by the maintainer.
3. You retain copyright to your own contribution (this is a non-exclusive inbound grant, not a copyright assignment).

## 2. Provenance Verification

Before committing changes, refresh and verify the repository manifest:
\`\`\`bash
node tools/provenance_kit/stamp_repo.mjs
node tools/provenance_kit/stamp_repo.mjs --verify
\`\`\`
`;
  writeIfAllowed(
    path.join(targetDir, "CONTRIBUTING.md"),
    contributing,
    force,
    written,
    skipped
  );

  const cff = `cff-version: 1.2.0
title: ${JSON.stringify(title)}
message: "If you use, benchmark, or build upon this repository, please cite it using the metadata below."
type: software
# Entity-style author validates cleanly on GitHub CFF 1.2.0.
authors:
  - name: ${JSON.stringify(author)}
    alias: ${JSON.stringify(author)}
    website: ${JSON.stringify(authorUrl)}
repository-code: ${JSON.stringify(repoUrl)}
url: ${JSON.stringify(repoUrl)}
license: "AGPL-3.0-or-later"
version: ${JSON.stringify(version)}
date-released: ${JSON.stringify(dateReleased)}
# After enabling Zenodo and publishing a GitHub Release, uncomment and fill:
# doi: "10.5281/zenodo.XXXXXXX"
abstract: ${JSON.stringify(description)}
`;
  writeIfAllowed(
    path.join(targetDir, "CITATION.cff"),
    cff,
    force,
    written,
    skipped
  );

  const zenodo = {
    title,
    upload_type: "software",
    description: `${description} Dual-licensed: free under GNU AGPL-3.0-or-later (LICENSE); separate commercial license available per COMMERCIAL_LICENSE.md.`,
    creators: [{ name: author }],
    license: "AGPL-3.0-or-later",
    access_right: "open",
    related_identifiers: [
      {
        scheme: "url",
        identifier: repoUrl,
        relation: "isSupplementTo",
        resource_type: "software",
      },
    ],
  };
  writeIfAllowed(
    path.join(targetDir, ".zenodo.json"),
    JSON.stringify(zenodo, null, 2) + "\n",
    force,
    written,
    skipped
  );

  // Copy workflow from current repo if available, else emit built-in template
  const repoWorkflowPath = path.join(
    KIT_REPO_ROOT,
    ".github",
    "workflows",
    "provenance-release.yml"
  );
  const workflowText = fs.existsSync(repoWorkflowPath)
    ? fs.readFileSync(repoWorkflowPath, "utf8")
    : renderReleaseWorkflow();
  writeIfAllowed(
    path.join(targetDir, ".github", "workflows", "provenance-release.yml"),
    workflowText,
    force,
    written,
    skipped
  );

  // Copy self-contained provenance kit scripts into target repo
  const targetKitDir = path.join(targetDir, "tools", "provenance_kit");
  for (const scriptName of ["cve1_hash.mjs", "stamp_repo.mjs"]) {
    const src = path.join(KIT_DIR, scriptName);
    const dst = path.join(targetKitDir, scriptName);
    if (path.resolve(src) !== path.resolve(dst)) {
      writeIfAllowed(dst, fs.readFileSync(src, "utf8"), force, written, skipped);
    }
  }

  const stamped = buildManifest(targetDir);
  return { written, skipped, ...stamped };
}

function parseArgs(argv) {
  const opts = {
    mode: "stamp",
    repo: process.cwd(),
    force: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--verify") opts.mode = "verify";
    else if (a === "--init") opts.mode = "init";
    else if (a === "--force") opts.force = true;
    else if (a === "--repo") opts.repo = argv[++i];
    else if (a === "--title") opts.title = argv[++i];
    else if (a === "--description") opts.description = argv[++i];
    else if (a === "--author") opts.author = argv[++i];
    else if (a === "--author-url") opts.authorUrl = argv[++i];
    else if (a === "--repo-url") opts.repoUrl = argv[++i];
    else if (a === "--version") opts.version = argv[++i];
    else if (a === "--date") opts.date = argv[++i];
    else if (a === "--help" || a === "-h") opts.mode = "help";
    else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.mode === "help") {
    console.log(
      [
        "Usage:",
        "  node stamp_repo.mjs [--repo <dir>]",
        "  node stamp_repo.mjs --verify [--repo <dir>]",
        "  node stamp_repo.mjs --init --repo <dir> [--title ...] [--description ...] [--author Alexdere] [--repo-url ...] [--version 0.1.0] [--force]",
      ].join("\n")
    );
    return;
  }

  if (opts.mode === "verify") {
    const res = verifyManifest(opts.repo);
    if (!res.ok) {
      console.error("FAIL PROVENANCE_MANIFEST verification:");
      for (const e of res.errors) console.error("  - " + e);
      process.exit(1);
    }
    console.log(
      `PASS PROVENANCE_MANIFEST (${res.file_count} files)\n` +
        `  content_cve1_root : ${res.content_cve1_root}\n` +
        `  manifest_sha256   : ${res.manifest_sha256}`
    );
    return;
  }

  if (opts.mode === "init") {
    const res = scaffoldRepo(opts);
    console.log(
      `Scaffolded provenance stack into ${path.resolve(opts.repo)}\n` +
        `  written           : ${res.written.length} files\n` +
        `  skipped (exists)  : ${res.skipped.length} files\n` +
        `  files stamped     : ${res.manifest.summary.file_count}\n` +
        `  content_cve1_root : ${res.manifest.content_cve1_root}\n` +
        `  manifest_sha256   : ${res.manifest_sha256}`
    );
    return;
  }

  const res = buildManifest(opts.repo);
  console.log(
    `Wrote ${res.outPath} (${res.manifest.summary.file_count} files, ${res.manifest.summary.total_bytes} bytes)\n` +
      `  content_cve1_root : ${res.manifest.content_cve1_root}\n` +
      `  manifest_sha256   : ${res.manifest_sha256}`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
