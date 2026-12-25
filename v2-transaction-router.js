// V2 TRANSACTION ROUTER
// Isolated practice mode.
// Does not modify legacy dashboard records.

(function (root) {
  'use strict';

  function create(controller) {
    if (
      !controller ||
      typeof controller.purchase !== 'function' ||
      typeof controller.sale !== 'function' ||
      typeof controller.reports !== 'function'
    ) {
      throw new Error('Valid V2 dashboard controller required.');
    }

    const inventory = V2InventoryIntegration.create(controller);

    function routePurchase(options) {
      return inventory.purchase(options);
    }

    function routeSale(options) {
      return inventory.sale(options);
    }

    function status() {
      const reports = controller.reports();
      const check = inventory.reconcile();

      return {
        inventory: check,
        balanceSheetBalanced:
          reports.accounting.balanceSheet.balanced,
        cashFlowReconciles:
          reports.accounting.cashFlow.reconciles,
        trialBalanceBalanced:
          reports.accounting.trialBalance.debits ===
          reports.accounting.trialBalance.credits,
        inventoryItems: inventory.inventory().length
      };
    }

    return Object.freeze({
      routePurchase,
      routeSale,
      status
    });
  }

  root.V2TransactionRouter = Object.freeze({
    create
  });

})(globalThis);