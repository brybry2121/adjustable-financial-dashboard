// V2 INVENTORY INTEGRATION
// Isolated practice module.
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

    function validText(value, label) {
      if (typeof value !== 'string' || !value.trim()) {
        throw new Error(label + ' is required.');
      }

      return value.trim();
    }

    function validQuantity(value) {
      if (!Number.isSafeInteger(value) || value <= 0) {
        throw new Error('Quantity must be a positive whole number.');
      }

      return value;
    }

    function validAmount(value, label) {
      if (
        !Number.isFinite(value) ||
        value <= 0 ||
        Math.round(value * 100) !== value * 100
      ) {
        throw new Error(label + ' must be a positive amount with two decimals.');
      }

      return value;
    }

    function purchase(options) {
      const method = validText(options.method, 'Payment method');

      if (!['cash', 'credit'].includes(method)) {
        throw new Error('Payment method must be cash or credit.');
      }

      return controller.purchase({
        id: validText(options.id, 'Transaction ID'),
        date: validText(options.date, 'Date'),
        sku: validText(options.sku, 'SKU'),
        qty: validQuantity(options.qty),
        unitCost: validAmount(options.unitCost, 'Unit cost'),
        method,
        billId: method === 'credit'
          ? validText(options.billId, 'Bill ID')
          : undefined
      });
    }

    function sale(options) {
      const method = validText(options.method, 'Payment method');

      if (!['cash', 'credit'].includes(method)) {
        throw new Error('Payment method must be cash or credit.');
      }

      return controller.sale({
        id: validText(options.id, 'Transaction ID'),
        date: validText(options.date, 'Date'),
        sku: validText(options.sku, 'SKU'),
        qty: validQuantity(options.qty),
        totalPrice: validAmount(options.totalPrice, 'Total sale price'),
        method,
        invoiceId: method === 'credit'
          ? validText(options.invoiceId, 'Invoice ID')
          : undefined
      });
    }

    function inventory() {
      return controller.reports().inventory.inventory;
    }

    function reconcile() {
      const reports = controller.reports();

      const calculatedInventory = inventory().reduce(
        (sum, item) => sum + Number(item.value || 0),
        0
      );

      const ledgerInventory = reports.accounting.inventory.value;

      return {
        calculatedInventory,
        ledgerInventory,
        difference: calculatedInventory - ledgerInventory,
        reconciles:
          Math.abs(calculatedInventory - ledgerInventory) < 0.005
      };
    }

    return Object.freeze({
      purchase,
      sale,
      inventory,
      reconcile
    });
  }

  root.V2InventoryIntegration = Object.freeze({
    create
  });

})(globalThis);