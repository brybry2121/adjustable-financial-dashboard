// V2 LIVE INTEGRATION
// Phase 1: Isolated accounting integration.
// Existing dashboard records remain unchanged.

(function (root) {
  'use strict';

  const STORAGE_KEY = 'businessDashboardV2_Ledger';

  function createIntegration() {
    if (
      typeof GAAPLedgerV2 === 'undefined' ||
      typeof V2CashCreditAdapter === 'undefined'
    ) {
      throw new Error('Required V2 accounting modules are missing.');
    }

    const ledger = GAAPLedgerV2.create();
    const adapter = V2CashCreditAdapter.create(ledger);

    let transactions = [];

    function purchase(options) {
      adapter.purchase(options);
      transactions.push({
        type: 'purchase',
        ...options
      });

      return reports();
    }

    function sale(options) {
      adapter.sale(options);
      transactions.push({
        type: 'sale',
        ...options
      });

      return reports();
    }

    function reports() {
      return {
        accounting: ledger.reports(),
        inventory: adapter.snapshot()
      };
    }

    function save() {
      const data = {
        version: 2,
        transactions
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

      return true;
    }

    function load() {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (!stored) return false;

      const data = JSON.parse(stored);

      if (data.version !== 2 || !Array.isArray(data.transactions)) {
        throw new Error('Invalid V2 saved data.');
      }

      return data;
    }

    return Object.freeze({
      purchase,
      sale,
      reports,
      save,
      load
    });
  }

  root.V2LiveIntegration = Object.freeze({
    create: createIntegration
  });

})(globalThis);