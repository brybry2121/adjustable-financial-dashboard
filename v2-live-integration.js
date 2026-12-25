// V2 LIVE INTEGRATION
// Practice mode: isolated accounting records.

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
        STORAGE_KEY,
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
      const stored = localStorage.getItem(STORAGE_KEY);

      if (!stored) return false;

      const data = JSON.parse(stored);

      if (
        data.version !== 2 ||
        !Array.isArray(data.transactions)
      ) {
        throw new Error('Invalid V2 saved data.');
      }

      // Rebuild in temporary objects first.
      const nextLedger = GAAPLedgerV2.create();
      const nextAdapter = V2CashCreditAdapter.create(nextLedger);
      const nextIds = new Set();
      const nextTransactions = [];

      for (const record of data.transactions) {
        if (!record || !record.id || nextIds.has(record.id)) {
          throw new Error('Invalid or duplicate saved transaction.');
        }

        if (record.type === 'purchase') {
          nextAdapter.purchase(record);
        } else if (record.type === 'sale') {
          nextAdapter.sale(record);
        } else {
          throw new Error('Unsupported saved transaction type.');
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