import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('artifacts', { recursive: true });
const result = spawnSync(process.execPath, [
  'node_modules/firebase-tools/lib/bin/firebase.js', 'emulators:exec',
  '--config', 'firebase.test.json', '--only', 'firestore,storage', '--project', 'demo-nirbhaya',
  'node --test --test-reporter=tap tests/firebase-policy.test.mjs',
], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, env: { ...process.env, CI: 'true' } });
const output = (result.stdout ?? '') + (result.stderr ?? '');
writeFileSync('artifacts/firebase-policy.log', output);
const count = name => {
  const match = output.match(new RegExp('^# ' + name + ' (\\d+)$', 'm'));
  return match ? Number(match[1]) : undefined;
};
const passed = count('pass');
const failed = count('fail');
if (passed === undefined) {
  console.error(output.slice(-4000));
  writeFileSync('artifacts/security-summary.json', JSON.stringify({ status:'blocked', reason:'Firebase emulators did not complete the policy suite.', artifact:'artifacts/firebase-policy.log' }, null, 2) + '\n');
} else {
  console.log('Firebase policy tests: ' + passed + ' passed, ' + failed + ' failed');
  writeFileSync('artifacts/security-summary.json', JSON.stringify({ status:result.status ? 'failed' : 'passed', passed, failed, skipped:count('skipped') ?? 0, artifact:'artifacts/firebase-policy.log' }, null, 2) + '\n');
  if (result.status) console.error(output.slice(-6000));
}
process.exitCode = result.status ?? 1;
