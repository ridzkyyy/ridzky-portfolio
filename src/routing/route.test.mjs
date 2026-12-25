// Self-check for the hash pattern: node src/routing/route.test.mjs
import assert from 'node:assert/strict';
import { caseFromHash } from './useHashRoute.ts';

assert.equal(caseFromHash('#/case/fleet'), 'fleet');
assert.equal(caseFromHash('#/case/fleet-mcp'), 'fleet-mcp');
assert.equal(caseFromHash('#work'), null);
assert.equal(caseFromHash(''), null);
assert.equal(caseFromHash('#/case/'), null);
assert.equal(caseFromHash('#/case/Fleet<x>'), null);
console.log('route ok');
