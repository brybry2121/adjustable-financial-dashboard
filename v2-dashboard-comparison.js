// V2 DASHBOARD COMPARISON
// Read-only accounting comparison.
// Does not modify legacy or V2 records.

(function (root) {
  'use strict';

  function create(legacyData, controller) {
    if (!legacyData || !controller ||
        typeof controller.reports !== 'function') {
      throw new Error('Legacy data and V2 controller required.');
    }

    const sumAmounts = items =>
      (Array.isArray(items) ? items : []).reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
      );

    function compare() {
      const legacyInventory = Array.isArray(legacyData.inventory)
        ? legacyData.inventory
        : [];

      const legacyQuantity = legacyInventory.reduce(
        (sum, item) => sum + Number(item.availableQty || 0),
        0
      );

      const legacyInventoryValue = legacyInventory.reduce(
        (sum, item) =>
          sum +
          Number(item.availableQty || 0) *
          Number(item.unitCost || 0),
        0
      );

      const legacyIncome = legacyData.incomeStatement || {};

      const legacyRevenue = sumAmounts(legacyIncome.revenues);
      const legacyCOGS = sumAmounts(legacyIncome.purchases);

      const v2 = controller.reports();

      const v2Items = v2.inventory.inventory || [];

      const v2Quantity = v2Items.reduce(
        (sum, item) => sum + Number(item.qty || 0),
        0
      );

      const v2InventoryValue = v2Items.reduce(
        (sum, item) => sum + Number(item.value || 0),
        0
      );

      return {
        legacy: {
          inventoryItems: legacyInventory.length,
          inventoryQuantity: legacyQuantity,
          inventoryValue: legacyInventoryValue,
          revenue: legacyRevenue,
          cogs: legacyCOGS,
          grossProfit: legacyRevenue - legacyCOGS
        },

        v2: {
          inventoryItems: v2Items.length,
          inventoryQuantity: v2Quantity,
          inventoryValue: v2InventoryValue,
          revenue: v2.accounting.incomeStatement.revenue,
          cogs: v2.accounting.incomeStatement.cogs,
          grossProfit: v2.accounting.incomeStatement.grossProfit,
          balanceSheetBalanced:
            v2.accounting.balanceSheet.balanced,
          cashFlowReconciles:
            v2.accounting.cashFlow.reconciles
        },

        differences: {
          inventoryValue:
            legacyInventoryValue - v2InventoryValue,
          revenue:
            legacyRevenue -
            v2.accounting.incomeStatement.revenue,
          cogs:
            legacyCOGS -
            v2.accounting.incomeStatement.cogs
        },

        note:
          'Comparison only. No records imported, modified, or deleted.'
      };
    }

    return Object.freeze({
      compare
    });
  }

  root.V2DashboardComparison = Object.freeze({
    create
  });

})(globalThis);