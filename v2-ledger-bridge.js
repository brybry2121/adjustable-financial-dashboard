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
      if (typeof businessData === 'undefined') {
        throw new Error('Legacy dashboard data unavailable.');
      }

      const legacyInventory = businessData.inventory.reduce(
        (sum, item) =>
          sum + Number(item.unitCost || 0) *
                Number(item.availableQty || 0),
        0
      );

      const v2Inventory = ledger.reports().inventory.value;

      return {
        legacyInventory,
        v2Inventory,
        difference: legacyInventory - v2Inventory,
        note: 'Comparison only. No records modified.'
      };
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