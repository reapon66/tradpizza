import test from 'node:test';
import assert from 'node:assert/strict';
import { buscar } from '../src/busca.js';
import { statusLoja } from '../src/horario.js';

test('busca ignora acento e maiúscula, e acha por ingrediente', () => {
  assert.ok(buscar('brocolis').some((s) => s.id === 'pizza-brocolis-com-bacon'));
  assert.ok(buscar('FILE').some((s) => s.id === 'pizza-file-com-fritas'));
  assert.ok(buscar('gorgonzola').some((s) => s.id === 'pizza-cinco-queijos'));
  assert.equal(buscar('calabresa')[0].nome.toLowerCase().includes('calabresa'), true);
});
test('busca vazia ou sem resultado não quebra', () => {
  assert.deepEqual(buscar('   '), []);
  assert.deepEqual(buscar('xyzw'), []);
  assert.deepEqual(buscar('(*['), []);
});
test('horário vale o de Brasília', () => {
  assert.equal(statusLoja(new Date('2026-12-23T21:00:00Z')).aberta, true); // 18h
  assert.equal(statusLoja(new Date('2026-12-24T01:59:00Z')).aberta, true); // 22h59
  assert.match(statusLoja(new Date('2026-12-24T02:00:00Z')).texto, /amanhã/); // 23h
  assert.match(statusLoja(new Date('2026-12-23T15:00:00Z')).texto, /hoje/); // 12h
});
