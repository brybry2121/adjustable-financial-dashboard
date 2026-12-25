'use strict';

// V2 INVENTORY INTEGRATION TEST
// Fictional transactions only.
// Uses simulated localStorage.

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

// Cash purchase
inventory.purchase({
  id: 'PUR-001',
  date: '2026-12-24',
  sku: 'TEST001',
  qty: 5,
  unitCost: 40,
  method: 'cash'
});

// Credit purchase
inventory.purchase({
  id: 'PUR-002',
  date: '2026-12-24',
  sku: 'TEST002',
  qty: 3,
  unitCost: 25,
  method: 'credit',
  billId: 'BILL-001'
});

// Cash sale
inventory.sale({
  id: 'SALE-001',
  date: '2026-12-24',
  sku: 'TEST001',
  qty: 1,
  totalPrice: 55,
  method: 'cash'
});

// Credit sale
inventory.sale({
  id: 'SALE-002',
  date: '2026-12-24',
  sku: 'TEST002',
  qty: 1,
  totalPrice: 40,
  method: 'credit',
  invoiceId: 'INV-001'
});

const items = inventory.inventory();

assert.equal(
  items.find(x => x.sku === 'TEST001').qty,
  4
);

assert.equal(
  items.find(x => x.sku === 'TEST002').qty,
  2
);

const check = inventory.reconcile();

assert.equal(check.reconciles, true);

assert.equal(check.calculatedInventory, 210);
assert.equal(check.ledgerInventory, 210);

const reports = controller.reports().accounting;

assert.equal(reports.incomeStatement.revenue, 95);
assert.equal(reports.incomeStatement.cogs, 65);
assert.equal(reports.incomeStatement.netIncome, 30);

assert.equal(reports.balanceSheet.balanced, true);
assert.equal(reports.cashFlow.reconciles, true);

console.log(
  'PASS: cash/credit inventory purchases, sales, quantities, valuation and reconciliation.'
);
