// V2 LIVE INTEGRATION
// Practice mode: isolated accounting records.

(function (root) {
  'use strict';

  const DASHBOARD_STORAGE_KEY = 'adjustableDashboardData_V1';
  const V2_LEDGER_KEY = 'businessDashboardV2_Ledger';

  function createIntegration() {
    if (
      typeof GAAPLedgerV2 === 'undefined' ||
      typeof V2CashCreditAdapter === 'undefined'
    ) {
      throw new Error('Required V2 accounting modules are missing.');
    }

    let ledger = GAAPLedgerV2.create();
    let adapter = V2CashCreditAdapter.create(ledger);
    let transactions = [];
    let ids = new Set();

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

      localStorage.setItem(
        V2_LEDGER_KEY,
        JSON.stringify(data)
      );

      return true;
    }

    function apply(type, options, persist = true) {
      if (!options || typeof options.id !== 'string' ||
          !options.id.trim()) {
        throw new Error('Transaction ID required.');
      }

      if (ids.has(options.id)) {
        throw new Error('Duplicate transaction ID.');
      }

      if (type === 'purchase') {
        adapter.purchase(options);
      } else if (type === 'sale') {
        adapter.sale(options);
      } else {
        throw new Error('Unknown transaction type.');
      }

      ids.add(options.id);

      transactions.push({
        type,
        ...options
      });

      if (persist) save();

      return reports();
    }

    function purchase(options) {
      return apply('purchase', options);
    }

    function sale(options) {
      return apply('sale', options);
    }

    function load() {
      try {
        const stored = localStorage.getItem(V2_LEDGER_KEY);

        if (!stored) return false;

        const data = JSON.parse(stored);

        if (
          !data ||
          data.version !== 2 ||
          !Array.isArray(data.transactions)
        ) {
          return false;
        }

        // Rebuild in temporary objects first.
        const nextLedger = GAAPLedgerV2.create();
        const nextAdapter = V2CashCreditAdapter.create(nextLedger);
        const nextIds = new Set();
        const nextTransactions = [];

        for (const record of data.transactions) {
          if (!record || !record.id || nextIds.has(record.id)) {
            return false;
          }

          if (record.type === 'purchase') {
            nextAdapter.purchase(record);
          } else if (record.type === 'sale') {
            nextAdapter.sale(record);
          } else {
            return false;
          }

          nextIds.add(record.id);
          nextTransactions.push(record);
        }

        // Commit only after all records validate.
        ledger = nextLedger;
        adapter = nextAdapter;
        ids = nextIds;
        transactions = nextTransactions;

        return data;
      } catch (err) {
        console.warn('V2LiveIntegration.load() skipped invalid snapshot:', err);
        return false;
      }
    }

    return Object.freeze({
      purchase,
      sale,
      reports,
      save,
      load,
      storageKeys: Object.freeze({
        dashboard: DASHBOARD_STORAGE_KEY,
        v2Ledger: V2_LEDGER_KEY
      })
    });
  }

  root.V2LiveIntegration = Object.freeze({
    create: createIntegration
  });

})(globalThis);