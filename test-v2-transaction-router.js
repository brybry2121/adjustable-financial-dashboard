'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const GAAPLedgerV2 = require('./gaap-ledger-v2.js');
const V2CashCreditAdapter = require('./v2-cash-credit-adapter.js');

// Simulated browser storage
const memory = new Map();

const localStorage = {
  getItem(key) {
    return memory.has(key) ? memory.get(key) : null;
  },
  setItem(key, value) {
    memory.set(key, String(value));
  }
};

// Isolated test environment
const context = {
  GAAPLedgerV2,
  V2CashCreditAdapter,
  localStorage,
  console
};

context.globalThis = context;

// Load the V2 modules
[
  'v2-live-integration.js',
  'v2-dashboard-controller.js',
  'v2-inventory-integration.js',
  'v2-transaction-router.js'
].forEach(filename => {
  vm.runInNewContext(
    fs.readFileSync(filename, 'utf8'),
    context,
    { filename }
  );
});

// Initialize controller and router
const controller = context.V2DashboardController.create();
controller.initialize();

const router = context.V2TransactionRouter.create(controller);

// Fictional cash inventory purchase
router.routePurchase({
  id: 'ROUTER-PUR-001',
  date: '2026-12-24',
  sku: 'TEST001',
  qty: 5,
  unitCost: 40,
  method: 'cash'
});

// Fictional cash inventory sale
router.routeSale({
  id: 'ROUTER-SALE-001',
  date: '2026-12-24',
  sku: 'TEST001',
  qty: 1,
  totalPrice: 55,
  method: 'cash'
});

// Check reconciliation
const status = router.status();

assert.equal(status.inventory.reconciles, true);
assert.equal(status.balanceSheetBalanced, true);
assert.equal(status.cashFlowReconciles, true);
assert.equal(status.trialBalanceBalanced, true);
assert.equal(status.inventoryItems, 1);

// Check financial results
const reports = controller.reports().accounting;

assert.equal(reports.incomeStatement.revenue, 55);
assert.equal(reports.incomeStatement.cogs, 40);
assert.equal(reports.incomeStatement.netIncome, 15);

console.log(
  'PASS: transaction routing, inventory reconciliation and accounting balance.'
);