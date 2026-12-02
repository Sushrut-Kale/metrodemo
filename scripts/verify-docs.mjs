import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import SwaggerParser from '@apidevtools/swagger-parser';

const parse = location => JSON.parse(readFileSync(location, 'utf8'));
const ajv = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true });
const schema = parse('evaluation/schemas/project-evidence.schema.json');
ajv.addSchema(schema, 'project-evidence');
for (const [type, file] of [['features','FEATURES.json'], ['project','PROJECT_MANIFEST.json'], ['evaluation','EVALUATION.json']]) {
  const validate = ajv.getSchema('project-evidence#/$defs/' + type);
  if (!validate(parse(file))) throw new Error(file + ': ' + ajv.errorsText(validate.errors));
}
const validateCase = ajv.compile(parse('evaluation/schemas/safetybench.schema.json'));
const cases = readFileSync('evaluation/datasets/nirbhaya-safetybench.jsonl', 'utf8').trim().split('\n').map(line => JSON.parse(line));
const ids = new Set();
for (const item of cases) {
  if (!validateCase(item)) throw new Error(item.id + ': ' + ajv.errorsText(validateCase.errors));
  if (ids.has(item.id) || (item.image && !existsSync(item.image))) throw new Error(item.id + ': duplicate or missing image');
  ids.add(item.id);
}

const registry = parse('FEATURES.json').features;
const repositoryBlob = parse('PROJECT_MANIFEST.json').repositoryUrl + '/blob/main/';
const featureIds = new Set();
for (const feature of registry) {
  if (featureIds.has(feature.id)) throw new Error('Duplicate feature: ' + feature.id);
  featureIds.add(feature.id);
  for (const file of [...feature.source, ...feature.tests, ...feature.evidence]) {
    if (!existsSync(file)) throw new Error(feature.id + ': missing ' + file);
  }
  if (feature.status === 'verified' && (!feature.tests.length || !feature.source.length || !feature.evidence.length)) {
    throw new Error(feature.id + ': missing evidence for verified status');
  }
}

const generated = [
  '# Nirbhaya feature register', '',
  'Generated from [FEATURES.json](../FEATURES.json). The original 137-feature specification was unavailable in the checkout.', '',
  '| ID | Capability | Status | Implementation and limits |', '| --- | --- | --- | --- |',
  ...registry.map(row => '| ' + row.id + ' | ' + row.name + ' | ' + row.status.replaceAll('_',' ') + ' | ' + row.limitations + ' |'),
  '', 'See the canonical registry for API routes, source paths and test evidence.', '',
].join('\n');
if (process.argv.includes('--write')) writeFileSync('docs/FEATURE_REGISTER.md', generated);
else if (readFileSync('docs/FEATURE_REGISTER.md','utf8') !== generated) throw new Error('Run npm run generate:docs.');
for (const file of [
  'README.md','AGENTS.md','GEMINI.md','SECURITY.md','CONTRIBUTING.md','THIRD_PARTY_NOTICES.md',
  'API_AND_ROUTES.md','ARCHITECTURE.md','FEATURES_MATRIX.md','LICENSE','ROBOT.md','SECURITY_PRIVACY.md',
  'TESTING_AND_QA.md','implementation.md','plan.md','llms.txt','llms-full.txt',
  ...['ARCHITECTURE','AI_EVALUATION','DATA_CARD','DEMO','DEPLOYMENT','FEATURE_REGISTER','GEMINI_INTEGRATION',
    'JUDGING_ALIGNMENT','LIMITATIONS','MODEL_CARD','PITCH_OUTLINE','TESTING'].map(name => 'docs/' + name + '.md'),
]) {
  const text = readFileSync(file,'utf8');
  if (/AIza[\w-]{35}|-----BEGIN PRIVATE KEY-----/.test(text)) throw new Error('Possible embedded credential in ' + file);
  for (const match of text.matchAll(/\]\(([^\s)#]+)(?:#[^)]*)?\)/g)) {
    const link = match[1];
    const target = link.startsWith(repositoryBlob) ? path.resolve(link.slice(repositoryBlob.length))
      : /^https?:/.test(link) ? null : path.resolve(path.dirname(file), link);
    if (target && !existsSync(target)) throw new Error(file + ': broken link ' + link);
  }
}
for (const file of ['docs/openapi.json','docs/prototype.openapi.json']) await SwaggerParser.validate(file);
execFileSync(process.execPath, ['scripts/generate-api.mjs','--check'], { stdio:'inherit' });
const result = parse('EVALUATION.json');
if (result.baseCommit) {
  execFileSync('git',['cat-file','-e', result.baseCommit + '^{commit}']);
  if (result.generatedAt && !Number.isFinite(Date.parse(result.generatedAt))) throw new Error('Invalid evidence timestamp.');
}
console.log('Validated ' + registry.length + ' features, ' + cases.length + ' SafetyBench cases and two OpenAPI documents.');
