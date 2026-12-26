// V2 LEDGER BRIDGE
// Practice mode only.
// Does not modify legacy dashboard records.

(function (root) {
  'use strict';

  function createPracticeBridge() {
    if (
      typeof GAAPLedgerV2 === 'undefined' ||
      typeof V2CashCreditAdapter === 'undefined'
    ) {
      throw new Error('Required V2 accounting modules are not loaded.');
    }

    const ledger = GAAPLedgerV2.create();
    const adapter = V2CashCreditAdapter.create(ledger);

    function purchase(options) {
      adapter.purchase(options);
      return snapshot();
    }

    function sale(options) {
      adapter.sale(options);
      return snapshot();
    }

    function snapshot() {
      return {
        reports: ledger.reports(),
        inventoryAndCredit: adapter.snapshot()
      };
    }

    function compareLegacy() {
      try {
        if (typeof businessData === 'undefined' || !businessData) {
          return {
            available: false,
            reason: 'Legacy dashboard data unavailable.',
            note: 'Comparison only. No records modified.'
          };
        }

        const inventoryList = Array.isArray(businessData.inventory)
          ? businessData.inventory
          : [];

        const legacyInventory = inventoryList.reduce(
          (sum, item) =>
            sum + Number(item?.unitCost || 0) *
                  Number(item?.availableQty || 0),
          0
        );

        const reports = ledger.reports ? ledger.reports() : null;
        const v2Inventory = Number(reports?.inventory?.value ?? 0);

        return {
          available: true,
          legacyInventory,
          v2Inventory,
          difference: legacyInventory - v2Inventory,
          note: 'Comparison only. No records modified.'
        };
      } catch (err) {
        return {
          available: false,
          reason: err.message,
          note: 'Comparison only. No records modified.'
        };
      }
    }

    return Object.freeze({
      purchase,
      sale,
      snapshot,
      compareLegacy
    });
  }

  root.V2LedgerBridge = Object.freeze({
    createPracticeBridge
  });

})(globalThis);