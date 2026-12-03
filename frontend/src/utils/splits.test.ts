import test from 'node:test';
import assert from 'node:assert/strict';
import { previewExpenseSplits, rupeesInputToPaise } from './splits.ts';

test('rupeesInputToPaise converts decimal strings cleanly to integer paise', () => {
  assert.equal(rupeesInputToPaise('150.50'), 15050);
  assert.equal(rupeesInputToPaise('0.01'), 1);
  assert.equal(rupeesInputToPaise(''), null);
  assert.equal(rupeesInputToPaise('-10'), null);
});

test('previewExpenseSplits handles equal, unequal, and percentage splits accurately', () => {
  const eq = previewExpenseSplits({
    amountPaise: 10000,
    splitType: 'EQUAL',
    participantIds: ['u1', 'u2', 'u3'],
  });
  assert.equal(eq.valid, true);
  assert.deepEqual(eq.splits.map((s) => s.amountPaise), [3334, 3333, 3333]);

  const un = previewExpenseSplits({
    amountPaise: 50000,
    splitType: 'UNEQUAL',
    participantIds: ['u1', 'u2'],
    unequalInputs: { u1: '300', u2: '150' },
  });
  assert.equal(un.valid, false);
  assert.ok(un.error?.includes('₹50.00'));

  const pct = previewExpenseSplits({
    amountPaise: 1000,
    splitType: 'PERCENTAGE',
    participantIds: ['u1', 'u2', 'u3'],
    percentInputs: { u1: '33.33', u2: '33.33', u3: '33.34' },
  });
  assert.equal(pct.valid, true);
  assert.deepEqual(pct.splits.map((s) => s.amountPaise), [333, 333, 334]);
});
