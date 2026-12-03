import test from "node:test";
import assert from "node:assert/strict";
import { computeGroupBalances, simplifyGroupDebts } from "./balance.service.js";

test("computes multi-member balances with indivisible paise accurately", () => {
  // Rs 100.00 (10000 paise) paid by u1, split among 3 users (3334, 3333, 3333)
  const expenses = [
    {
      id: "e1",
      paidByUserId: "u1",
      amountPaise: 10000,
      splits: [
        { userId: "u1", amountPaise: 3334 },
        { userId: "u2", amountPaise: 3333 },
        { userId: "u3", amountPaise: 3333 },
      ],
    },
  ];

  const { totalGroupExpensesPaise, memberBalances } = computeGroupBalances({
    memberIds: ["u1", "u2", "u3"],
    expenses,
    settlements: [],
  });

  assert.equal(totalGroupExpensesPaise, 10000);
  const byId = Object.fromEntries(memberBalances.map((m) => [m.userId, m]));
  assert.equal(byId.u1.netBalancePaise, 6666);
  assert.equal(byId.u2.netBalancePaise, -3333);
  assert.equal(byId.u3.netBalancePaise, -3333);

  // Conservation of money: sum of all net balances must equal zero
  const sum = memberBalances.reduce((acc, m) => acc + m.netBalancePaise, 0);
  assert.equal(sum, 0);
});

test("simplifies transitive debts across 4 members and accounts for settlements", () => {
  // u1 paid 240000 (Rs 2400) split equally among 4 (60000 each)
  // u2 paid 120000 (Rs 1200) split equally among 4 (30000 each)
  // Net: u1 = +150000, u2 = +30000, u3 = -90000, u4 = -90000
  const expenses = [
    {
      id: "e1",
      paidByUserId: "u1",
      amountPaise: 240000,
      splits: [
        { userId: "u1", amountPaise: 60000 },
        { userId: "u2", amountPaise: 60000 },
        { userId: "u3", amountPaise: 60000 },
        { userId: "u4", amountPaise: 60000 },
      ],
    },
    {
      id: "e2",
      paidByUserId: "u2",
      amountPaise: 120000,
      splits: [
        { userId: "u1", amountPaise: 30000 },
        { userId: "u2", amountPaise: 30000 },
        { userId: "u3", amountPaise: 30000 },
        { userId: "u4", amountPaise: 30000 },
      ],
    },
  ];

  // u3 pays u1 Rs 500 (50000 paise)
  const settlements = [
    {
      id: "s1",
      fromUserId: "u3",
      toUserId: "u1",
      amountPaise: 50000,
    },
  ];

  const { totalGroupExpensesPaise, memberBalances } = computeGroupBalances({
    memberIds: ["u1", "u2", "u3", "u4"],
    expenses,
    settlements,
  });

  assert.equal(totalGroupExpensesPaise, 360000);
  const byId = Object.fromEntries(memberBalances.map((m) => [m.userId, m]));
  assert.equal(byId.u1.netBalancePaise, 100000);
  assert.equal(byId.u2.netBalancePaise, 30000);
  assert.equal(byId.u3.netBalancePaise, -40000);
  assert.equal(byId.u4.netBalancePaise, -90000);

  const transfers = simplifyGroupDebts(memberBalances);
  // Total transfers must settle exact amounts: u4->u1 (90000), u3->u1 (10000), u3->u2 (30000)
  const totalTransfer = transfers.reduce((acc, t) => acc + t.amountPaise, 0);
  assert.equal(totalTransfer, 130000);
  assert.equal(transfers.length, 3);
  assert.deepEqual(transfers[0], { fromUserId: "u4", toUserId: "u1", amountPaise: 90000 });
  assert.deepEqual(transfers[1], { fromUserId: "u3", toUserId: "u1", amountPaise: 10000 });
  assert.deepEqual(transfers[2], { fromUserId: "u3", toUserId: "u2", amountPaise: 30000 });
});
