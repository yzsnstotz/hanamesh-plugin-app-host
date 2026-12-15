import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
import pageSchema from '@hanamesh/dsh-app-host/catalog/schema/page.json' with {type:'json'};
import targetSchema from '@hanamesh/dsh-app-host/install-target/schema.json' with {type:'json'};
import {validateProviderPage} from '../src/library/catalog.js';

// Resolve Ajv from its declared parent, even when pnpm does not hoist it.
const requireFromBoot = createRequire(import.meta.resolve('@deepseek-ai/dsh-app-boot'));
const Ajv2020 = requireFromBoot('ajv/dist/2020.js');
// These fixtures omit URI and date-time fields. Register the local target by its $id.
const ajv = new Ajv2020({validateFormats:false, strictTypes:false});
ajv.addKeyword('x-hanamesh-contract').addSchema(targetSchema);
const validateExport = ajv.compile(pageSchema);

const entry = id => ({
  id, itemId:id, packageName:null, name:id, displayName:id, summary:'ok', catalogKind:'entry',
  source:{sourceId:'awesome', sourceRef:'o/memvault', sourceLinks:[]},
});
const method = (channel, kind = 'agent') => ({
  channel, kind, spec:'memvault@memvault', command:null, allowBuild:[], sourceId:'awesome', sourceRef:'o/memvault',
});
const repo = 'o/memvault';
const ref = 'a'.repeat(40);
const marketplaceSource = {repo, ref};
const claude = {...method('claude'), marketplaceSource};
const codex = {...method('codex'), marketplaceSource};

function checkPage(label, expected, ...installMethods) {
  test(`catalog page schema and reader: ${label}`, () => {
    const page = {
      schemaVersion:'hanamesh.catalog.v1',
      items:[entry('control'), {...entry('case'), installMethods}],
      page:{},
    };
    const accepted = validateExport(page);
    if (expected) {
      assert.deepEqual(validateProviderPage(page), page);
    } else {
      assert.throws(() => validateProviderPage(page), {
        code:'INVALID_CATALOG_PAGE', message:'Invalid catalog installation method.',
      });
    }
    assert.equal(accepted, expected, ajv.errorsText(validateExport.errors));
  });
}

// api-contracts 0.38.1 httpCard.installMethods, in agent / npm / github order.
for (const [channel, agent, npm, github] of [
  ['claude', true, false, false],
  ['codex', true, false, false],
  ['antigravity', false, false, false],
  ['dsh', false, false, false],
  ['hanamesh', false, false, false],
]) {
  for (const [kind, allowed] of [['agent', agent], ['npm', npm], ['github', github]]) {
    const base = method(channel, kind);
    checkPage(`${channel}/${kind} without source`, true, base);
    checkPage(`${channel}/${kind} with source`, allowed, {...base, marketplaceSource});
  }
}

checkPage('unknown channel', false, method('other'));
checkPage('unknown kind', false, method('claude', 'other'));
checkPage('unknown method key without source', false, {...method('codex'), unknown:true});
checkPage('unknown method key with source', false, {...claude, unknown:true});
checkPage('unknown source key', false, {...codex, marketplaceSource:{repo, ref, unknown:true}});
for (const key of ['channel', 'kind', 'spec', 'command', 'allowBuild', 'sourceId', 'sourceRef']) {
  const incomplete = {...claude};
  delete incomplete[key];
  checkPage(`missing method field ${key}`, false, incomplete);
}

for (const source of [null, false, 0, '', [], [marketplaceSource], {}, {repo}, {ref}]) {
  checkPage(`invalid source ${JSON.stringify(source)}`, false, {...codex, marketplaceSource:source});
}
for (const value of ['0/a', 'a0_.-/-._9z']) {
  checkPage(`valid repo ${value} and lowercase hex ref`, true, {
    ...claude, marketplaceSource:{repo:value, ref:'0123456789abcdef'.repeat(2) + '01234567'},
  });
}
for (const value of [null, 42, [repo], '', 'o', '/r', 'o/', 'o//r', 'o/r/x', 'O/r', 'o/R', ' o/r', 'o/r ', 'o/r\n', 'o/r@x']) {
  checkPage(`invalid repo ${JSON.stringify(value)}`, false, {...claude, marketplaceSource:{repo:value, ref}});
}
for (const value of [null, 42, [ref], '', 'main', ref.slice(1), ref + 'a', ref.toUpperCase(), 'g' + ref.slice(1), ' ' + ref, ref + '\n']) {
  checkPage(`invalid ref ${JSON.stringify(value)}`, false, {...codex, marketplaceSource:{repo, ref:value}});
}

const dsh = {...method('dsh', 'npm'), target:{source:'npm', name:'memvault', version:'1.0.0', allowBuild:[]}};
checkPage('two sourced methods', true, claude, codex);
checkPage('source before fixed target', true, claude, dsh);
checkPage('source after fixed target', true, dsh, codex);
for (const [label, invalid] of [
  ['channel', {...method('dsh'), marketplaceSource}],
  ['kind', {...method('codex', 'npm'), marketplaceSource}],
  ['repo', {...codex, marketplaceSource:{ref}}],
  ['ref', {...codex, marketplaceSource:{repo}}],
]) {
  checkPage(`cannot borrow ${label} from previous method`, false, claude, invalid);
  checkPage(`cannot borrow ${label} from next method`, false, invalid, claude);
}
