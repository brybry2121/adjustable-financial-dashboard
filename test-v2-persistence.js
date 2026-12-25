// V2 PERSISTENCE TEST
// Practice data only.
// Does not modify dashboard files or real browser storage.

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const GAAPLedgerV2 = require('./gaap-ledger-v2.js');
const V2CashCreditAdapter = require('./v2-cash-credit-adapter.js');

const memory = new Map();

const localStorage = {
  getItem(key) {
    return memory.has(key) ? memory.get(key) : null;
  },

  setItem(key, value) {
    memory.set(key, String(value));
  }
};

const context = {
  GAAPLedgerV2,
  V2CashCreditAdapter,
  localStorage,
  console
};

context.globalThis = context;

vm.runInNewContext(
  fs.readFileSync('./v2-live-integration.js', 'utf8'),
  context,
  { filename: 'v2-live-integration.js' }
);

const create = context.V2LiveIntegration.create;

function runTest() {
  const app = create();

  // Fictional cash purchase
  app.purchase({
    id: 'TEST-PUR-001',
    date: '2026-12-24',
    sku: 'TEST001',
    qty: 5,
    unitCost: 40,
    method: 'cash'
  });

  // Fictional cash sale
  app.sale({
    id: 'TEST-SALE-001',
    date: '2026-12-24',
    sku: 'TEST001',
    qty: 1,
    totalPrice: 55,
    method: 'cash'
  });

  // Fictional credit purchase
  app.purchase({
    id: 'TEST-PUR-002',
    date: '2026-12-24',
    sku: 'TEST002',
    qty: 3,
    unitCost: 25,
    method: 'credit',
    billId: 'BILL-001'
  });

  // Fictional credit sale
  app.sale({
    id: 'TEST-SALE-002',
    date: '2026-12-24',
    sku: 'TEST002',
    qty: 1,
    totalPrice: 40,
    method: 'credit',
    invoiceId: 'INV-001'
  });

  const before = app.reports();

  assert.equal(
    before.inventory.inventory.find(x => x.sku === 'TEST001').qty,
    4
  );

  assert.equal(
    before.inventory.inventory.find(x => x.sku === 'TEST002').qty,
    2
  );

  app.save();

  const stored = JSON.parse(
    localStorage.getItem('businessDashboardV2_Ledger')
  );

  assert.equal(stored.version, 2);
  assert.equal(stored.transactions.length, 4);

  // Create a new instance to simulate reopening the dashboard.
  const reopened = create();

  const loaded = reopened.load();

  assert.ok(loaded);
  assert.equal(loaded.transactions.length, 4);

  // This test intentionally checks whether the ledger was restored.
  const after = reopened.reports();

  assert.deepEqual(
    JSON.parse(JSON.stringify(after)),
    JSON.parse(JSON.stringify(before)),
    'Saved transactions were not restored into the V2 ledger.'
  );

  console.log(
    'PASS: cash/credit purchases and sales survive reopening.'
  );
}

runTest();