// V2 CASH AND CREDIT PRACTICE PREVIEW
// Fictional transactions only.
// Does not modify existing dashboard records.

document.addEventListener('DOMContentLoaded', function () {

  const button = document.getElementById('v2-cash-credit-button');
  const output = document.getElementById('v2-cash-credit-results');

  if (!button || !output) return;

  button.addEventListener('click', function () {
    try {
      if (
        typeof GAAPLedgerV2 === 'undefined' ||
        typeof V2CashCreditAdapter === 'undefined'
      ) {
        throw new Error('V2 accounting modules are not loaded.');
      }

      // Independent practice ledger
      const ledger = GAAPLedgerV2.create();
      const adapter = V2CashCreditAdapter.create(ledger);

      const date = '2026-01-10';

      // Cash inventory purchase
      adapter.purchase({
        id: 'cash-purchase',
        date,
        sku: 'CASH001',
        qty: 4,
        unitCost: 40,
        method: 'cash'
      });

      // Cash inventory sale
      adapter.sale({
        id: 'cash-sale',
        date,
        sku: 'CASH001',
        qty: 1,
        totalPrice: 55,
        method: 'cash'
      });

      // Credit inventory purchase
      adapter.purchase({
        id: 'credit-purchase',
        date,
        sku: 'CREDIT001',
        qty: 4,
        unitCost: 40,
        method: 'credit',
        billId: 'BILL001'
      });

      // Credit inventory sale
      adapter.sale({
        id: 'credit-sale',
        date,
        sku: 'CREDIT001',
        qty: 1,
        totalPrice: 55,
        method: 'credit',
        invoiceId: 'INV001'
      });

      const results = {
        accountingReports: ledger.reports(),
        inventoryAndCredit: adapter.snapshot()
      };

      output.textContent = JSON.stringify(results, null, 2);

    } catch (error) {
      output.textContent = 'Preview error: ' + error.message;
    }
  });

});