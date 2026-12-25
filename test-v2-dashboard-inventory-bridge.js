'use strict';

// V2 DASHBOARD INVENTORY BRIDGE TEST
// Fictional transactions only.
// Does not modify the real dashboard or browser storage.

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

const legacyData = {
  inventory: [
    { sku: 'OLD001', availableQty: 3, unitCost: 40 },
    { sku: 'OLD002', availableQty: 2, unitCost: 25 },
    { sku: 'OLD003', availableQty: 1, unitCost: 100 }
  ]
};

const originalLegacy = JSON.stringify(legacyData);

const context = {
  GAAPLedgerV2,
  V2CashCreditAdapter,
  localStorage,
  businessData: legacyData,
  console
};

context.globalThis = context;

[
  'v2-live-integration.js',
  'v2-dashboard-controller.js',
  'v2-inventory-integration.js'
].forEach(filename => {
  vm.runInNewContext(
    fs.readFileSync(filename, 'utf8'),
    context,
    { filename }
  );
});

const controller = context.V2DashboardController.create();
controller.initialize();

const inventory = context.V2InventoryIntegration.create(controller);

// New fictional cash purchase
inventory.purchase({
  id: 'NEW-PUR-001',
  date: '2026-12-24',
  sku: 'NEW001',
  qty: 5,
  unitCost: 40,
  method: 'cash'
});

// New fictional cash sale
inventory.sale({
  id: 'NEW-SALE-001',
  date: '2026-12-24',
  sku: 'NEW001',
  qty: 1,
  totalPrice: 55,
  method: 'cash'
});

// Duplicate transaction must be rejected
assert.throws(() => {
  inventory.purchase({
    id: 'NEW-PUR-001',
    date: '2026-12-24',
    sku: 'NEW002',
    qty: 1,
    unitCost: 10,
    method: 'cash'
  });
}, /Duplicate/);

// Verify V2 inventory
const items = inventory.inventory();

assert.equal(items.length, 1);
assert.equal(items[0].sku, 'NEW001');
assert.equal(items[0].qty, 4);
assert.equal(items[0].value, 160);

// Verify accounting
const reports = controller.reports().accounting;

assert.equal(reports.incomeStatement.revenue, 55);
assert.equal(reports.incomeStatement.cogs, 40);
assert.equal(reports.incomeStatement.netIncome, 15);

assert.equal(reports.balanceSheet.balanced, true);
assert.equal(reports.cashFlow.reconciles, true);

assert.equal(inventory.reconcile().reconciles, true);

// Legacy records must remain unchanged
assert.equal(JSON.stringify(legacyData), originalLegacy);
assert.equal(legacyData.inventory.length, 3);

console.log(
  'PASS: V2 purchases/sales, duplicate protection, accounting reconciliation, legacy isolation.'
);
