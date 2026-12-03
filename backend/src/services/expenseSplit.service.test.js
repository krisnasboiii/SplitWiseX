import test from "node:test";
import assert from "node:assert/strict";
import { computeValidatedSplits } from "./expenseSplit.service.js";

test("EQUAL split distributes indivisible paise cleanly without rounding drift", () => {
  // Rs 100.00 = 10000 paise among 3 participants -> 3334, 3333, 3333
  const splits = computeValidatedSplits({
    amountPaise: 10000,
    splitType: "EQUAL",
    participantIds: ["u1", "u2", "u3"],
  });
  assert.equal(splits.length, 3);
  assert.deepEqual(
    splits.map((s) => s.amountPaise),
    [3334, 3333, 3333]
  );
  assert.equal(
    splits.reduce((acc, s) => acc + s.amountPaise, 0),
    10000
  );
});

test("UNEQUAL split rejects mismatch and accepts exact paise total", () => {
  assert.throws(
    () =>
      computeValidatedSplits({
        amountPaise: 50000,
        splitType: "UNEQUAL",
        participantIds: ["u1", "u2"],
        unequalPaiseMap: { u1: 30000, u2: 15000 },
      }),
    /short by/
  );

  const ok = computeValidatedSplits({
    amountPaise: 50005,
    splitType: "UNEQUAL",
    participantIds: ["u1", "u2"],
    unequalPaiseMap: { u1: 25003, u2: 25002 },
  });
  assert.deepEqual(
    ok.map((s) => s.amountPaise),
    [25003, 25002]
  );
});

test("PERCENTAGE split enforces 100% and uses largest-remainder integer allocation", () => {
  assert.throws(
    () =>
      computeValidatedSplits({
        amountPaise: 10000,
        splitType: "PERCENTAGE",
        participantIds: ["u1", "u2"],
        percentageMap: { u1: 60, u2: 30 },
      }),
    /100%/
  );

  // Rs 10.00 (1000 paise) split 33.33%, 33.33%, 33.34% -> 333, 333, 334
  const splits = computeValidatedSplits({
    amountPaise: 1000,
    splitType: "PERCENTAGE",
    participantIds: ["u1", "u2", "u3"],
    percentageMap: { u1: 33.33, u2: 33.33, u3: 33.34 },
  });
  assert.deepEqual(
    splits.map((s) => s.amountPaise),
    [333, 333, 334]
  );
  assert.equal(
    splits.reduce((acc, s) => acc + s.amountPaise, 0),
    1000
  );
});
