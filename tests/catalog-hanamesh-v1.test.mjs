// Source: C-WEB-CATALOG major 0, formally appended edition 1 (D-179/Q-333).
// Independent provider JSON mock; these examples are not an installable product sample.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createLibraryService} from '../src/library/service.js';
import {loadCatalog,validateCatalogManifest,validateProviderPage,itemKind,isApplication} from '../src/library/catalog.js';
import {reviewedNpmItem} from './fixtures/catalog/reviewed-item.mjs';
const base='https://market.example';
function manifest(){return {manifestVersion:'1.0.0',providerId:'com.hanamesh.market',name:'HanaMesh',description:'FIXTURE: inclusion is not authorization',homepage:base,attribution:{name:'HanaMesh',url:base,notice:'Public source links'},transport:{kind:'https-json',endpoint:base+'/v1/plugins?view=hanamesh',method:'GET'},query:{supported:['q','category','cursor','limit'],defaultLimit:50,maxLimit:200,sorts:[]},limits:{maxBodyBytes:2097152,maxSourceLinks:500}};}
function item(){return {id:'00000000-0000-4000-8000-000000000001',itemId:'00000000-0000-4000-8000-000000000001',packageName:'@example/ordinary-app',name:'@example/ordinary-app',displayName:'Ordinary application',summary:'FIXTURE only',catalogKind:'application',categories:['hanamesh-app'],package:{registry:'npm',name:'@example/ordinary-app'},source:{sourceId:'awesome',sourceRef:'example/app',sourceLinks:[{sourceId:'awesome',sourceRef:'example/app',sourceUrl:'https://awesome.example/app',firstSeenAt:'2026-10-11T00:00:00.000Z',lastSeenAt:'2026-10-11T00:00:00.000Z'}]}};}
const page=(items=[item()],pagination={})=>({schemaVersion:'hanamesh.catalog.v1',items,page:pagination});
function provider(pages){const calls=[];return {calls,fetchImpl:async(url,options)=>{const u=new URL(url);calls.push({url:u.href,options});assert.equal(u.origin,base,'source backlinks must never become fetch/install commands');if(u.pathname==='/catalog-source.json')return Response.json(manifest());assert.equal(u.pathname,'/v1/plugins');assert.equal(u.searchParams.get('view'),'hanamesh');const next=pages.shift();assert.ok(next,'no unsolicited retry or fallback request');return next instanceof Response?next:Response.json(next);}};}
const source=[{manifestUrl:base+'/catalog-source.json?view=hanamesh',enabled:true}];
test('HC01 formal HanaMesh discovery manifest retains explicit view, limits and exact DTO',()=>{const m=manifest();assert.deepEqual(validateCatalogManifest(m),m);assert.deepEqual(validateProviderPage(page()),page());});
test('HC29 current Indexer target-unavailable reason survives catalog validation without authorizing installation',()=>{
 const row={...item(),installMethods:[{channel:'hanamesh',kind:'github',spec:'github:acme/unavailable#missing',command:null,allowBuild:[],sourceId:'hanamesh',sourceRef:'acme/unavailable',targetUnavailableReason:'github-ref-unresolved'}],oneClickInstall:{allowed:false,reason:'github-ref-unresolved'}};
 assert.deepEqual(validateProviderPage(page([row])).items[0],row);
 assert.equal(itemKind(row),'listing');
 assert.throws(()=>validateProviderPage(page([{...row,installMethods:[{...row.installMethods[0],targetUnavailableReason:42}]}])),{code:'INVALID_CATALOG_PAGE'});
});
test('HC30 Antigravity agent installation fact (api-contracts 0.38.0 channel antigravity) is a listing, not a DSH install',()=>{
 const row={...item(),installMethods:[{channel:'antigravity',kind:'agent',spec:'https://github.com/acme/agy-plugin',command:'agy plugin install https://github.com/acme/agy-plugin',allowBuild:[],sourceId:'antigravity-official',sourceRef:'acme/agy-plugin'}],oneClickInstall:{allowed:false,reason:null}}
 assert.deepEqual(validateProviderPage(page([row])).items[0],row);
 assert.equal(itemKind(row),'listing');
 assert.throws(()=>validateProviderPage(page([{...row,installMethods:[{...row.installMethods[0],channel:'gemini'}]}])),{code:'INVALID_CATALOG_PAGE'});
});
test('HC02 application without npm remains visible; category/source do not authorize installation',()=>{const p=page();delete p.items[0].package;p.items[0].packageName=null;assert.deepEqual(validateProviderPage(p),p);assert.equal(p.items[0].catalogKind,'application');assert.equal(itemKind(p.items[0]),'listing','C-MARKET browse-only kind is distinct from catalog classification');assert.equal(isApplication(p.items[0]),false,'existing installable-app predicate must retain package requirement');});
test('HC03 duplicate npm names preserve different directory identities and sources',()=>{const a=item(),b={...item(),id:'00000000-0000-4000-8000-000000000002',itemId:'00000000-0000-4000-8000-000000000002',source:{...item().source,sourceRef:'another/entry'}};assert.deepEqual(validateProviderPage(page([a,b])).items,[a,b]);});
test('HC04 mismatching public directory/package identities and private payload are rejected',()=>{for(const mutate of [i=>{i.itemId='another';},i=>{i.packageName='@example/other';},i=>{i.ownerPrincipalId='private';},i=>{i.contentHash='private';},i=>{i.source.privateRaw={};}]){const p=page();mutate(p.items[0]);assert.throws(()=>validateProviderPage(p),{code:'INVALID_CATALOG_PAGE'});}});
test('HC05 source backlink must be credential-free HTTPS with strict timestamps',()=>{for(const change of [{sourceUrl:'http://awesome.example/app'},{sourceUrl:'https://user:secret@awesome.example/app'},{firstSeenAt:'yesterday'},{lastSeenAt:'2026-99-99T00:00:00Z'}]){const p=page();Object.assign(p.items[0].source.sourceLinks[0],change);assert.throws(()=>validateProviderPage(p),{code:'INVALID_CATALOG_PAGE'});}});
test('HC06 empty items with provider-issued nextCursor continues; only page={} exhausts',async()=>{const cursor=randomUUID(),mock=provider([page([],{nextCursor:cursor,total:1}),page()]);const first=await loadCatalog({sources:source,fetchImpl:mock.fetchImpl});assert.equal(first.page.nextCursor,cursor);assert.equal(first.items.length,0);const next=await loadCatalog({sources:source,cursor:first.page.nextCursor,fetchImpl:mock.fetchImpl});assert.equal(new URL(mock.calls[3].url).searchParams.get('cursor'),cursor);assert.deepEqual(next.page,{});assert.equal(next.items[0].itemId,item().itemId);assert.equal(mock.calls.length,4);});
test('HC07 valid empty directory is a successful empty state, never fallback fixture',async()=>{const mock=provider([page([])]);const result=await loadCatalog({sources:source,fetchImpl:mock.fetchImpl});assert.deepEqual(result.items,[]);assert.deepEqual(result.page,{});assert.equal(result.source.kind,'remote');});
test('HC08 query is not silently truncated; anonymous requests never copy client credentials',async()=>{const mock=provider([page()]),query='x'.repeat(200);await loadCatalog({sources:source,query,category:'hanamesh-app',fetchImpl:mock.fetchImpl});const call=mock.calls[1],u=new URL(call.url);assert.equal(u.searchParams.get('q'),query);assert.equal(u.searchParams.get('category'),'hanamesh-app');assert.equal(u.searchParams.get('limit'),'50');const headers=new Headers(call.options.headers);for(const name of ['cookie','authorization','origin'])assert.equal(headers.has(name),false);});
for(const [status,code] of [[400,'INVALID_REQUEST'],[400,'INVALID_CATALOG_ORIGIN'],[409,'CATALOG_CHANGED'],[503,'UPSTREAM_UNAVAILABLE'],[500,'CATALOG_RESPONSE_TOO_LARGE']])test(`HC09 formal HTTP ${status}/${code} remains distinguishable without retry or partial success`,async()=>{const mock=provider([Response.json({error:{code,...(status===503?{missing:['CATALOG_DB']}: {})}},{status})]);await assert.rejects(loadCatalog({sources:source,fetchImpl:mock.fetchImpl}),e=>e.code===code);assert.equal(mock.calls.length,2);});
test('HC10 formal view never silently switches to legacy catalog after malformed DTO',async()=>{const mock=provider([{schemaVersion:'hanamesh.catalog.v1',items:[{...item(),packageName:'https://evil.example/install'}],page:{}}]);await assert.rejects(loadCatalog({sources:source,fetchImpl:mock.fetchImpl}),{code:'INVALID_CATALOG_PAGE'});assert.equal(mock.calls.length,2);});
test('HC11 view selection is exact; credentials, duplicate/unknown view and extra token refused',()=>{for(const url of [base+'/v1/plugins?view=other',base+'/v1/plugins?view=hanamesh&view=hanamesh','https://user:secret@market.example/v1/plugins?view=hanamesh',base+'/v1/plugins?view=hanamesh&token=secret'])assert.throws(()=>validateCatalogManifest({...manifest(),transport:{...manifest().transport,endpoint:url}}));});

test('HC12 cross-origin endpoint is refused before any fetch of that origin',async()=>{let calls=0;await assert.rejects(loadCatalog({sources:source,fetchImpl:async()=>{calls++;assert.equal(calls,1);return Response.json({...manifest(),transport:{...manifest().transport,endpoint:'https://other.example/v1/plugins?view=hanamesh'}});}}));assert.equal(calls,1);});
test('HC13 repeated category values and provider-issued long opaque cursor are preserved',async()=>{const cursor=randomUUID()+'x'.repeat(2200),mock=provider([page()]);await loadCatalog({sources:source,category:['hanamesh-app','tools'],cursor,fetchImpl:mock.fetchImpl});const url=new URL(mock.calls[1].url);assert.deepEqual(url.searchParams.getAll('category'),['hanamesh-app','tools']);assert.equal(url.searchParams.get('cursor'),cursor);});
test('HC14 invalid local queries are rejected before network instead of silent slicing',async()=>{for(const options of [{query:'x'.repeat(201)},{category:Array.from({length:21},(_,i)=>`c${i}`)}]){let calls=0;await assert.rejects(loadCatalog({sources:source,...options,fetchImpl:async()=>{calls++;throw Error('invalid input reached network');}}));assert.equal(calls,0);}});
test('HC15 complete optional public fields and nullable ordinary applications survive projection',()=>{const p=page();Object.assign(p.items[0],{description:'Description',homepage:'https://app.example',keywords:['notes'],repository:{url:'https://github.com/example/ordinary-app',subdirectory:'app'},publisher:{name:'Example',url:'https://publisher.example'},updatedAt:'2026-10-11T00:00:00.000Z'});assert.deepEqual(validateProviderPage(p),p);});
test('HC16 source bounds and private/invalid fields fail closed in the formal view',()=>{for(const mutate of [i=>{i.source.sourceId='x'.repeat(121);},i=>{i.source.sourceRef='x'.repeat(513);},i=>{i.source.sourceLinks=Array.from({length:501},()=>item().source.sourceLinks[0]);},i=>{i.repository={url:'https://github.com/example/app',subdirectory:'../escape'};},i=>{i.homepage='https://user:secret@app.example';}]){const p=page();mutate(p.items[0]);assert.throws(()=>validateProviderPage(p),{code:'INVALID_CATALOG_PAGE'});}});

test('HC17 public configuration errors expose only known missing names and no raw internal message',async()=>{const sentinel='FIXTURE_PRIVATE_MESSAGE',mock=provider([Response.json({error:{code:'UPSTREAM_UNAVAILABLE',missing:['CATALOG_DB','UNKNOWN_PRIVATE_NAME'],message:sentinel}},{status:503})]);await assert.rejects(loadCatalog({sources:source,fetchImpl:mock.fetchImpl}),error=>{assert.equal(error.code,'UPSTREAM_UNAVAILABLE');assert.deepEqual(error.details?.missing,['CATALOG_DB']);assert.equal(JSON.stringify(error).includes(sentinel),false);assert.equal(JSON.stringify(error).includes('UNKNOWN_PRIVATE_NAME'),false);return true;});});
test('HC18 formal empty summary is preserved without inventing a minimum length',()=>{const p=page();p.items[0].summary='';assert.deepEqual(validateProviderPage(p),p);});
test('HC19 formal page rejects undocumented top-level/private fields',()=>{for(const key of ['ownerPrincipalId','contentHash','revision']){const p=page();p[key]='not-published';assert.throws(()=>validateProviderPage(p),{code:'INVALID_CATALOG_PAGE'});}});

// C-MARKET edition 1: exercise only public service methods and formal provider JSON.
// The in-memory own domain is not a product installed/registered table or sample preparation.
async function library(mock){const service=createLibraryService({domain:{global:{get:async()=>({revision:0,sources:source}),set:async()=>{}},close:async()=>{}},host:{instanceList:()=>[]},config:{fetchImpl:mock.fetchImpl}});await service.init();return service;}
test('HC20 C-MARKET package-only target traverses all pages and rejects ambiguous identities',async t=>{const b={...item(),id:'another-directory-identity',itemId:'another-directory-identity'},mock=provider([page([item()],{nextCursor:randomUUID(),total:2}),page([b])]);const service=await library(mock);t.after(()=>service.close());await assert.rejects(service.resolveTarget({packageName:item().packageName}),{code:'CATALOG_TARGET_AMBIGUOUS'});assert.equal(mock.calls.length,4);});
test('HC21 C-MARKET exact item/package finds the requested identity after an empty continuing page',async t=>{const mock=provider([page([],{nextCursor:randomUUID(),total:1}),page([reviewedNpmItem(item())])]),service=await library(mock);t.after(()=>service.close());const result=await service.resolveTarget({itemId:item().itemId,packageName:item().packageName});assert.equal(result.item.id,item().id);assert.equal(result.item.package.name,item().packageName);assert.equal(result.item.installed,null,'directory row alone is not installed/registered');assert.equal(mock.calls.length,4);});
test('HC22 C-MARKET target missing is concluded only after complete traversal',async t=>{const mock=provider([page([],{nextCursor:randomUUID(),total:0}),page([])]),service=await library(mock);t.after(()=>service.close());await assert.rejects(service.resolveTarget({itemId:'not-in-directory'}),{code:'CATALOG_ITEM_MISSING'});assert.equal(mock.calls.length,4);});
test('HC23 C-MARKET cyclic cursor is refused without a third page or retry',async t=>{const cursor=randomUUID(),mock=provider([page([],{nextCursor:cursor,total:0}),page([],{nextCursor:cursor,total:0})]),service=await library(mock);t.after(()=>service.close());await assert.rejects(service.resolveTarget({itemId:'not-in-directory'}),{code:'INVALID_CURSOR'});assert.equal(mock.calls.length,4);});
test('HC24 C-MARKET package-only lookup never accepts partial results across CATALOG_CHANGED',async t=>{const mock=provider([page([item()],{nextCursor:randomUUID(),total:2}),Response.json({error:{code:'CATALOG_CHANGED'}},{status:409})]),service=await library(mock);t.after(()=>service.close());await assert.rejects(service.resolveTarget({packageName:item().packageName}),{code:'CATALOG_CHANGED'});assert.equal(mock.calls.length,4);});
test('HC25 C-MARKET public listing retains its own cursor boundary without truncating a provider cursor',async t=>{const mock=provider([]),service=await library(mock);t.after(()=>service.close());await assert.rejects(service.list({cursor:'x'.repeat(2049)}),{code:'INVALID_CURSOR'});assert.equal(mock.calls.length,0);});

// C-WEB-CATALOG 2026-10-18 / C-INDEXER-CATALOG SuitePresentationDTO.
// SOURCE examples; official/suite metadata grants no installation authority.
const presentation=()=>({schemaVersion:1,id:'hanamesh',role:'suite',component:'usage',canonicalHanaId:item().id,installable:true,
  distributionVersion:'0.1.0',components:[['core','@hanamesh/core','hanamesh-core'],['usage','@hanamesh/usage','hanamesh-usage'],['app-host','@hanamesh/dsh-app-host','hanamesh-plugin-app-host'],['brand','@hanamesh/brand','hanamesh-brand']].map(([component,npmPackageName,repo])=>({component,npmPackageName,githubRepo:'yzsnstotz/'+repo,version:'0.3.17'})),
  installTargets:[['core','@hanamesh/core','hanamesh-core'],['usage','@hanamesh/usage','hanamesh-usage'],['app-host','@hanamesh/dsh-app-host','hanamesh-plugin-app-host']].map(([component,npmPackageName,repo])=>({component,npmPackageName,githubRepo:'yzsnstotz/'+repo,version:'0.3.17',source:{source:'github',repo:'yzsnstotz/'+repo,ref:'a'.repeat(40)}}))});
test('HC26 HanaMesh official true/false/absent survives exact page readback',()=>{
  for(const official of [true,false,undefined]){const p=page();if(official!==undefined)p.items[0].official=official;
    assert.doesNotThrow(()=>validateProviderPage(p));assert.deepEqual(validateProviderPage(p),p);}
  for(const official of [null,0,'true',{}])assert.throws(()=>validateProviderPage(page([{...item(),official}])),{code:'INVALID_CATALOG_PAGE'});
});
test('HC27 public suite presentation preserves each role and optional historical version facts',()=>{
  for(const role of ['suite','component','client-only']){const p=page();p.items[0].suite=presentation();if(role!=='suite')p.items[0].suite={schemaVersion:1,id:'hanamesh',role,component:role==='component'?'core':'brand',canonicalHanaId:null,installable:false};
    assert.doesNotThrow(()=>validateProviderPage(p));assert.deepEqual(validateProviderPage(p),p);}
  const p=page();p.items[0].suite={schemaVersion:1,id:'hanamesh',role:'component',component:'app-host',canonicalHanaId:null,installable:false};
  assert.deepEqual(validateProviderPage(p),p);
  const legacy=presentation();delete legacy.distributionVersion;delete legacy.components;delete legacy.installTargets[0].version;
  assert.deepEqual(validateProviderPage(page([{...item(),suite:legacy}])).items[0].suite,legacy);
});
test('HC28 unknown or malformed suite fields remain fail closed at every public boundary',()=>{
  const mutations=[s=>{s.schemaVersion=2;},s=>{s.id='other';},s=>{s.role='administrator';},s=>{s.component='wallet';},
    s=>{s.canonicalHanaId=42;},s=>{s.installable='yes';},s=>{s.privateToken='private';},s=>{s.distributionVersion=null;},
    s=>{s.components={};},s=>{s.components[0].component='wallet';},s=>{s.components[0].version=42;},s=>{s.components[0].secret='private';},
    s=>{s.installTargets={};},s=>{s.installTargets[0].component='brand';},s=>{s.installTargets[0].npmPackageName='https://evil.example';},
    s=>{s.installTargets[0].githubRepo=null;},s=>{s.installTargets[0].version=1;},s=>{s.installTargets[0].privateToken='private';},
    s=>{s.installTargets[0].source.ref='main';},s=>{s.installTargets[0].source.source='npm';},s=>{s.installTargets[0].source.secret='private';}];
  for(const mutate of mutations){const s=presentation();mutate(s);assert.throws(()=>validateProviderPage(page([{...item(),suite:s}])),{code:'INVALID_CATALOG_PAGE'});}
  for(const key of ['unknown','ownerPrincipalId'])assert.throws(()=>validateProviderPage(page([{...item(),official:true,suite:presentation(),[key]:'private'}])),{code:'INVALID_CATALOG_PAGE'});
  for(const extra of [{official:false},{suite:presentation()}])assert.throws(()=>validateProviderPage({schemaVersion:'1.0.0',items:[{id:'legacy',name:'legacy',displayName:'legacy',summary:'legacy',...extra}],page:{}}),{code:'INVALID_CATALOG_PAGE'});
});

test('I27 F02 observed legacy manifest at the HanaMesh view is refused before a page request',async()=>{
 const {readFile}=await import('node:fs/promises');const observed=JSON.parse(await readFile(new URL('./fixtures/i27-live-manifest.json',import.meta.url),'utf8'));
 let calls=0;await assert.rejects(loadCatalog({sources:[{manifestUrl:'https://market.hanamesh.com/catalog-source.json?view=hanamesh',enabled:true}],fetchImpl:async()=>{calls++;return Response.json(observed);}}),error=>error.code==='INVALID_CATALOG_MANIFEST'&&error.message==='Catalog endpoint must retain the selected view.');assert.equal(calls,1,'no legacy page fetch, retry or fallback');
});

// api-contracts 0.38.1 httpCard.installMethods. A marketplace is an observation, never a package target.
const marketplaceSource={repo:'o/memvault',ref:'a'.repeat(40)};
const marketplaceMethod=(channel,kind='agent')=>({
  channel,kind,spec:'memvault@memvault',command:null,allowBuild:[],sourceId:'awesome',sourceRef:'o/memvault',
});
const marketplaceEntry=(id,installMethods)=>({
  id,itemId:id,packageName:null,name:id,displayName:id,summary:'ok',catalogKind:'entry',
  source:{sourceId:'awesome',sourceRef:'o/memvault',sourceLinks:[]},...(installMethods?{installMethods}:{}),
});
const marketplacePage=(...methods)=>page([marketplaceEntry('control'),marketplaceEntry('case',methods)]);
function rejectMethods(...methods){
  assert.throws(()=>validateProviderPage(marketplacePage(...methods)),
    {code:'INVALID_CATALOG_PAGE',message:'Invalid catalog installation method.'},JSON.stringify(methods));
}

for(const channel of ['claude','codex'])test(`HC31 ${channel} marketplace source survives a two-card page without granting installation`,()=>{
  const method=marketplaceMethod(channel);
  const basePage=marketplacePage(method);
  assert.deepEqual(validateProviderPage(basePage),basePage);
  const sourced=marketplacePage({...method,marketplaceSource});
  const result=validateProviderPage(structuredClone(sourced));
  assert.deepEqual(result,sourced);
  assert.equal(itemKind(result.items[1]),'listing');
  rejectMethods({...method,unknown:true});
  rejectMethods({...method,marketplaceSource,unknown:true});
  assert.deepEqual(validateProviderPage(basePage),basePage);
});

test('HC32 only Claude and Codex agent methods may add a marketplace source',()=>{
  for(const channel of ['claude','codex','antigravity','dsh','hanamesh']){
    for(const kind of ['agent','github','npm']){
      const method=marketplaceMethod(channel,kind);
      const original=marketplacePage(method);
      assert.deepEqual(validateProviderPage(original),original);
      if(kind!=='agent'||!['claude','codex'].includes(channel))rejectMethods({...method,marketplaceSource});
    }
  }
});

test('HC33 marketplace source requires exactly two strings with complete repo and ref matches',()=>{
  const {repo,ref}=marketplaceSource;
  const method=marketplaceMethod('codex');
  for(const invalid of [undefined,null,false,0,'',[],[marketplaceSource],{},{repo},{ref},{repo,ref,unknown:true},
    ...[null,42,[repo],'','o','/r','o/','o//r','o/r/x','O/r','o/R',' o/r','o/r\n','o/r@x'].map(repo=>({repo,ref})),
    ...[null,42,[ref],'','main',ref.slice(1),ref+'a',ref.toUpperCase(),'g'+ref.slice(1),ref+'\n'].map(ref=>({repo,ref})),
  ])rejectMethods({...method,marketplaceSource:invalid});
  for(const key of ['channel','kind','spec','command','allowBuild','sourceId','sourceRef']){
    const incomplete={...method,marketplaceSource};
    delete incomplete[key];
    rejectMethods(incomplete);
  }
});

test('HC34 both repo segments accept the full alphabet and ref accepts 40 lowercase hex digits',()=>{
  for(const repo of ['0/a','a0_.-/-._9z']){
    const input=marketplacePage({...marketplaceMethod('claude'),marketplaceSource:{repo,ref:'0123456789abcdef'.repeat(2)+'01234567'}});
    assert.deepEqual(validateProviderPage(input),input);
  }
});

test('HC35 a neighboring method cannot supply the required channel, kind or source fields',()=>{
  const valid={...marketplaceMethod('claude'),marketplaceSource};
  const other=marketplaceMethod('codex');
  for(const methods of [[valid,other],[other,valid]]){
    const input=marketplacePage(...methods);
    assert.deepEqual(validateProviderPage(input),input);
  }
  for(const invalid of [
    {...marketplaceMethod('dsh'),marketplaceSource},
    {...marketplaceMethod('codex','npm'),marketplaceSource},
    {...other,marketplaceSource:{ref:marketplaceSource.ref}},
  ]){
    rejectMethods(valid,invalid);
    rejectMethods(invalid,valid);
    rejectMethods(other,invalid);
    rejectMethods(invalid,other);
  }
});

test('HC36 marketplace listings preserve adjacent reviewed targets and cannot substitute for them',async t=>{
  const listing=marketplaceEntry('market',[{...marketplaceMethod('codex'),marketplaceSource}]);
  const reviewed=reviewedNpmItem(item());
  const mixed=page([listing,reviewed]);
  const noTarget=page([{...listing,oneClickInstall:{allowed:true,reason:null}}]);
  const mock=provider([mixed,mixed,page([listing],{nextCursor:'next',total:2}),page([reviewed]),mixed,noTarget]);
  const service=await library(mock);
  t.after(()=>service.close());
  const {items}=await service.list({category:''});
  assert.deepEqual(items.map(row=>row.kind),['listing','application']);
  assert.equal(items[0].installTarget,undefined);
  assert.deepEqual(items[0].installMethods,listing.installMethods);
  for(const location of ['same page','next page']){
    const result=await service.resolveTarget({itemId:reviewed.id});
    assert.deepEqual(result.item.installTarget,reviewed.installMethods[0].target,location);
  }
  await assert.rejects(service.resolveTarget({itemId:listing.id}),{code:'NOT_INSTALLABLE'});
  await assert.rejects(service.resolveTarget({itemId:listing.id}),{code:'NOT_INSTALLABLE',message:'This catalog entry has no fixed package installation target for the requested package.'});
  assert.equal(mock.calls.length,12);
});
