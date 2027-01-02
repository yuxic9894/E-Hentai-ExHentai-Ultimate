import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const artifactPath = resolve(root, 'e-hentai-exhentai-ultimate.user.js');
const metaPath = resolve(root, 'src/meta.js');
const packagePath = resolve(root, 'package.json');

const artifact = readFileSync(artifactPath, 'utf8');
const meta = readFileSync(metaPath, 'utf8');
const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));

const errors = [];
function check(condition, message) {
  if (!condition) errors.push(message);
}

function parseMetadata(text, label) {
  const lines = text.split('\n');
  if (lines[0] !== '// ==UserScript==') {
    errors.push(`${label}: first line must be "// ==UserScript=="`);
  }
  const end = lines.indexOf('// ==/UserScript==');
  if (end < 0) {
    errors.push(`${label}: missing "// ==/UserScript=="`);
    return {};
  }
  const fields = {};
  for (const line of lines.slice(1, end)) {
    const match = line.match(/^\/\/\s+@(\S+)\s+(.*)$/);
    if (!match) continue;
    const key = match[1];
    const value = match[2].trim();
    if (!fields[key]) fields[key] = [];
    fields[key].push(value);
  }
  return fields;
}

const artifactMeta = parseMetadata(artifact, 'artifact');
const sourceMeta = parseMetadata(meta, 'src/meta.js');

const requiredFields = [
  'name',
  'namespace',
  'homepageURL',
  'supportURL',
  'version',
  'icon',
  'updateURL',
  'downloadURL',
  'description',
  'compatible',
  'author',
  'license',
  'include',
  'connect',
  'grant',
];
for (const field of requiredFields) {
  check(artifactMeta[field] && artifactMeta[field].length > 0, `artifact: missing @${field}`);
  check(sourceMeta[field] && sourceMeta[field].length > 0, `src/meta.js: missing @${field}`);
}

const version = artifactMeta.version && artifactMeta.version[0];
check(version === pkg.version, `artifact @version (${version}) must match package.json (${pkg.version})`);
check(
  sourceMeta.version && sourceMeta.version[0] === pkg.version,
  `src/meta.js @version (${sourceMeta.version && sourceMeta.version[0]}) must match package.json (${pkg.version})`
);

const localizedLocales = ['zh-CN', 'en', 'ja', 'ko'];
for (const [label, fields] of [['artifact', artifactMeta], ['src/meta.js', sourceMeta]]) {
  for (const locale of localizedLocales) {
    const name = fields[`name:${locale}`];
    const description = fields[`description:${locale}`];
    check(name && name.length === 1 && name[0].length > 0, `${label}: missing @name:${locale}`);
    check(description && description.length === 1 && description[0].length > 0, `${label}: missing @description:${locale}`);
    if (name && description) {
      check(description[0] !== name[0], `${label}: @description:${locale} must differ from @name:${locale}`);
    }
  }
  check(
    fields['name:en'] && fields.name && fields['name:en'][0] === fields.name[0],
    `${label}: @name:en must match @name`
  );
  check(
    fields['description:en'] && fields.description && fields['description:en'][0] === fields.description[0],
    `${label}: @description:en must match @description`
  );
}

const rawMainUrl =
  'https://raw.githubusercontent.com/yuxic9894/e-hentai-exhentai-ultimate/main/e-hentai-exhentai-ultimate.user.js';
check(
  artifactMeta.updateURL && artifactMeta.updateURL[0] === rawMainUrl,
  `artifact @updateURL must be ${rawMainUrl}`
);
check(
  artifactMeta.downloadURL && artifactMeta.downloadURL[0] === rawMainUrl,
  `artifact @downloadURL must be ${rawMainUrl}`
);
check(
  artifactMeta.license && artifactMeta.license[0] === 'GPL-3.0',
  'artifact @license must be GPL-3.0'
);

const expectedIncludes = [
  'http://exhentai.org/*',
  'http://e-hentai.org/*',
  'http://g.e-hentai.org/*',
  'http://r.e-hentai.org/*',
  'http://exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion/*',
  'https://exhentai.org/*',
  'https://e-hentai.org/*',
  'https://g.e-hentai.org/*',
  'https://r.e-hentai.org/*',
];
for (const include of expectedIncludes) {
  check(
    artifactMeta.include && artifactMeta.include.includes(include),
    `artifact: missing @include ${include}`
  );
  check(
    sourceMeta.include && sourceMeta.include.includes(include),
    `src/meta.js: missing @include ${include}`
  );
}
check(
  artifactMeta.include && !artifactMeta.include.some((value) => value.endsWith('/g/*')),
  'artifact: @include must not be limited to /g/*'
);
check(
  sourceMeta.include && !sourceMeta.include.some((value) => value.endsWith('/g/*')),
  'src/meta.js: @include must not be limited to /g/*'
);
check(
  artifactMeta.include && artifactMeta.include.length === expectedIncludes.length,
  `artifact: expected ${expectedIncludes.length} @include entries`
);
check(
  sourceMeta.include && sourceMeta.include.length === expectedIncludes.length,
  `src/meta.js: expected ${expectedIncludes.length} @include entries`
);

const expectedConnects = [
  'e-hentai.org',
  '*.e-hentai.org',
  'exhentai.org',
  '*.exhentai.org',
  'ehgt.org',
  'hath.network',
  '*.hath.network',
  'exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion',
];
for (const connect of expectedConnects) {
  check(
    artifactMeta.connect && artifactMeta.connect.includes(connect),
    `artifact: missing @connect ${connect}`
  );
  check(
    sourceMeta.connect && sourceMeta.connect.includes(connect),
    `src/meta.js: missing @connect ${connect}`
  );
}
check(
  artifactMeta.connect && !artifactMeta.connect.includes('*'),
  'artifact: @connect must not contain wildcard *'
);
check(
  sourceMeta.connect && !sourceMeta.connect.includes('*'),
  'src/meta.js: @connect must not contain wildcard *'
);
check(
  artifactMeta.connect && new Set(artifactMeta.connect).size === artifactMeta.connect.length,
  'artifact: duplicate @connect entries'
);
check(
  sourceMeta.connect && new Set(sourceMeta.connect).size === sourceMeta.connect.length,
  'src/meta.js: duplicate @connect entries'
);
const expectedCompatible = ['safari', 'chrome', 'edge'];
for (const [label, fields] of [['artifact', artifactMeta], ['src/meta.js', sourceMeta]]) {
  for (const browser of expectedCompatible) {
    check(
      fields.compatible && fields.compatible.some((value) => value.toLowerCase() === browser),
      `${label}: missing @compatible ${browser}`
    );
  }
  check(
    fields.compatible &&
      fields.compatible.length === expectedCompatible.length &&
      fields.compatible.every((value) => expectedCompatible.includes(value.toLowerCase())),
    `${label}: expected only ${expectedCompatible.join(', ')} @compatible entries`
  );
}
const expectedGrants = ['GM_getValue', 'GM_setValue', 'GM_xmlhttpRequest', 'GM_info'];
for (const grant of expectedGrants) {
  check(artifactMeta.grant && artifactMeta.grant.includes(grant), `artifact: missing @grant ${grant}`);
  check(sourceMeta.grant && sourceMeta.grant.includes(grant), `src/meta.js: missing @grant ${grant}`);
}
for (const [label, fields] of [['artifact', artifactMeta], ['src/meta.js', sourceMeta]]) {
  check(
    fields.grant &&
      fields.grant.length === expectedGrants.length &&
      fields.grant.every((grant) => expectedGrants.includes(grant)),
    `${label}: expected only ${expectedGrants.join(', ')} @grant entries`
  );
}

check(
  artifact.includes('Based on E-Hentai Downloader by 864907600cc'),
  'artifact: missing GPL attribution comment'
);
check(artifact.includes('JSZip v3.10.2'), 'artifact: missing JSZip license header');
check(artifact.includes('jsQR v1.4.0'), 'artifact: missing jsQR license header');
check(artifact.includes('https://github.com/cozmo/jsQR'), 'artifact: missing jsQR attribution URL');
check(!artifact.includes('FileSaver.js'), 'artifact: must not include FileSaver.js');
check(!artifact.includes('requestFileSystem'), 'artifact: must not include legacy requestFileSystem');
check(artifact.includes('showSaveFilePicker'), 'artifact: missing File System Access API support');
check(
  artifact.includes('gh_2215_make_GM_xhr_more_parallel_again.js'),
  'artifact: missing Tampermonkey patch header'
);

if (errors.length) {
  console.error('Userscript metadata check failed:');
  for (const error of errors) console.error(' - ' + error);
  process.exit(1);
}

console.log(
  `Userscript metadata OK: @name="${artifactMeta.name[0]}", @version=${version}, ` +
    `${artifactMeta.include.length} @include, ${artifactMeta.connect.length} @connect, ${artifactMeta.grant.length} @grant, ` +
    `@compatible=${artifactMeta.compatible.join('/')}`
);
