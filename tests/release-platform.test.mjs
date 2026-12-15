import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';import {join,dirname} from 'node:path';import {scratch} from './helpers.mjs';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url)),pkg=JSON.parse(readFileSync(join(root,'package.json'))),app=pkg.name==='@hanamesh/dsh-app-host',lock=app?'pnpm-lock.yaml':'package-lock.json';
const sha='42f9cbb8bc22e21f030430a4733fbecb2ef5b7ae2e50aa71a15ae44974585937',spec='file:vendor/hanamesh-release-platform-gate-0.1.13.tgz';
const tool=()=>dirname(fileURLToPath(import.meta.resolve('@hanamesh/release-platform-gate')));
function receipt(r){assert.ok(r.stdout.trim(),'structured output: '+r.stderr);const v=JSON.parse(r.stdout);assert.equal(v.invariant,'DSH_PNPM_PLATFORM_CLOSURE');assert.equal(v.disableable,false);assert.match(v.reason,/cannot be disabled/);assert.match(v.reason,/pnpm 11\.7\.0/);assert.match(v.reason,/pnpm#12297/);assert.match(v.reason,/11\.23\.0/);assert.equal(v.installationRiskContract?.id,'dsh-pnpm-platform-exit-v1');assert.equal(v.dependencyShapeContract?.id,'dependency-shapes-v1');assert.equal(v.platformClosureContract?.id,'optional-platform-paths-v1');return v}
async function fixture(extra={}){const dir=await scratch('hm-gate0113-');writeFileSync(join(dir,'.run-state.json'),'{"session":"I","scope":"synthetic release gate negative","keep":true}\n');mkdirSync(join(dir,'package'));const manifest={name:'hm-gate-fixture',version:'1.0.0',...extra};writeFileSync(join(dir,'package/package.json'),JSON.stringify(manifest));const archive=join(dir,'fixture.tgz'),frozen=join(dir,'package-lock.json');const r=spawnSync(process.platform==='win32'?join(process.env.SystemRoot,'System32','tar.exe'):'/usr/bin/tar',['-czf',archive,'-C',dir,'package'],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);writeFileSync(frozen,JSON.stringify({name:manifest.name,version:manifest.version,lockfileVersion:3,packages:{'':manifest}}));return {dir,archive,frozen}}
function run(f,extra=[],env={}){return spawnSync(process.execPath,[join(tool(),'cli.mjs'),'--tarball',f.archive,'--lockfile',f.frozen,...extra],{cwd:root,encoding:'utf8',env:{...process.env,...env}})}

test('release gate pin and immutable archive provenance match reviewed main source',()=>{
 assert.equal(pkg.devDependencies['@hanamesh/release-platform-gate'],spec);for(const k of ['dependencies','optionalDependencies','peerDependencies'])assert.equal(pkg[k]?.['@hanamesh/release-platform-gate'],undefined);
 const provenance=JSON.parse(readFileSync(join(root,'vendor/release-platform-gate.json')));
 assert.equal(provenance.version,'0.1.13');
 assert.equal(provenance.archiveSha256,sha);
 assert.match(provenance.sourceCommit,/^[a-f0-9]{40}$/);
 assert.equal(provenance.sourceRef,'main');
 assert.equal(provenance.sourceCommit,'620820e73f958fb14a9fd86e2036319be842560b');
 assert.equal(provenance.reviewTargetCommit,provenance.sourceCommit);
 assert.equal(provenance.previousReview.reviewCommit,'95e54102f9380ea2e8e4d8a2e36eacd387c3f7e7');
 assert.equal(provenance.previousReview.reviewDocs,'a24716374e2d35b8dfaa21131ae654f8b141ba67');
 assert.equal(provenance.platformClosureContract,'optional-platform-paths-v1');
 assert.equal(provenance.installationRiskContract,'dsh-pnpm-platform-exit-v1');
 assert.equal(provenance.disableable,false);
 assert.equal(provenance.dependencyShapeContract,'dependency-shapes-v1');
 assert.equal(createHash('sha256').update(readFileSync(join(root,spec.slice(5)))).digest('hex'),sha);
 assert.equal(provenance.reviewStatus,'PASS');
 assert.equal(provenance.reviewCommit,provenance.reviewTargetCommit);
 assert.match(provenance.reviewDocs,/^[a-f0-9]{40}$/);
 assert.notEqual(provenance.reviewDocs,provenance.previousReview.reviewDocs);
 assert.equal(provenance.reviewDocs,'80dc879eec9b9b0c01d84f1bd711103bddc65b7c');
 assert.equal(provenance.reviewReport,'prd/2026-12-15-TLG13独审.md');
})
test('release hard gate is mandatory in publishing and the normal CI package path',()=>{
 assert.equal(pkg.scripts['release:check'],'npm run verify:closure && hanamesh-release check --lockfile '+lock+' --installation-targets release/installation-targets.json');assert.equal(pkg.scripts['release:publish'],'npm run verify:closure && hanamesh-release publish --lockfile '+lock+' --installation-targets release/installation-targets.json');assert.equal(pkg.scripts.prepublishOnly,'npm run verify:closure && hanamesh-release source-guard');const ci=readFileSync(join(root,'.github/workflows/ci.yml'),'utf8');assert.doesNotMatch(ci,/continue-on-error|skip-platform|disable-platform|--retry/);assert.match(ci,app?/pnpm run verify:pack/:/npm run preflight/);
 const verifier=readFileSync(join(root,app?'scripts/verify-package.mjs':'package.json'),'utf8');assert.match(verifier,app?/checkRelease\(/:/npm run release:check/);assert.doesNotMatch(verifier,/catch\s*\(|\.catch\(|skip-platform/);
 const readme=readFileSync(join(root,'README.md'),'utf8');assert.match(readme,/0\.1\.13/);assert.match(readme,/UNSUPPORTED_DEPENDENCY_SHAPE/);assert.match(readme,/shape.*why.*action.*contract/);assert.match(readme,/pnpm 11\.7\.0/);assert.match(readme,/不可关闭/)
})
test('normal neutral fixture output explains the immutable trigger reason',async()=>{const r=run(await fixture());const v=receipt(r);assert.equal(r.status,0,r.stderr);assert.equal(v.status,'PASS')})
for(const [field,value] of [['os',['darwin']],['cpu',['x64']],['libc',['musl']]])test('cannot disable actual '+field+' restriction via environment',async()=>{const r=run(await fixture({[field]:value}),[],{DSH_SKIP_PLATFORM_CHECK:'1',HANAMESH_DISABLE_PLATFORM_CHECK:'1'}),v=receipt(r);assert.equal(r.status,1);assert.equal(v.status,'FAIL');assert.ok(v.findings.some(f=>f.code==='PLATFORM_FIELD'&&f.path.endsWith('/'+field)))})
for(const platform of ['darwin-arm64','win32-x64','linux-x64-musl'])test('platform optional '+platform+' is refused even if absent locally',async()=>{const r=run(await fixture({optionalDependencies:{['native-'+platform]:'1.0.0'}})),v=receipt(r);assert.equal(r.status,1);assert.equal(v.status,'FAIL');assert.ok(v.findings.some(f=>f.code==='PLATFORM_OPTIONAL'&&f.package==='hm-gate-fixture'))})
test('contract-outside dependency shape has exact named guidance',async()=>{const r=run(await fixture({dependencies:{helper:'catalog:default'}})),v=receipt(r);assert.equal(r.status,1);const f=v.findings.find(f=>f.code==='UNSUPPORTED_DEPENDENCY_SHAPE');assert.ok(f,JSON.stringify(v));assert.equal(f.shape,'declaration.catalog');for(const k of ['package','path','why','action'])assert.equal(typeof f[k],'string');assert.equal(f.contract,'dependency-shapes-v1');assert.match(f.action,/reviewed contract extension/);assert.equal(v.status,'FAIL')})
test('contract-outside frozen grammar is named instead of silently accepted',async()=>{const f=await fixture(),data=JSON.parse(readFileSync(f.frozen));data.unknownResolver={enabled:true};writeFileSync(f.frozen,JSON.stringify(data));const r=run(f),v=receipt(r);assert.equal(r.status,1);const finding=v.findings.find(f=>f.code==='UNSUPPORTED_DEPENDENCY_SHAPE');assert.ok(finding);assert.match(finding.shape,/unknownResolver/);assert.equal(finding.contract,'dependency-shapes-v1');assert.ok(finding.why&&finding.action)})
test('a disable CLI option refuses instead of bypassing the mandatory check',async()=>{const r=run(await fixture(),['--skip-platform-check']),v=receipt(r);assert.equal(r.status,1);assert.ok(v.findings.some(f=>f.code==='ARGUMENT_INVALID'));assert.equal(v.status,'FAIL')})
test('source directory guard refuses publication before npm can publish',()=>{const r=spawnSync(process.execPath,[join(tool(),'release.mjs'),'source-guard'],{cwd:root,encoding:'utf8'}),v=receipt(r);assert.equal(r.status,1);assert.ok(v.findings.some(f=>f.code==='SOURCE_PUBLISH_FORBIDDEN'));assert.equal(v.status,'FAIL')})
