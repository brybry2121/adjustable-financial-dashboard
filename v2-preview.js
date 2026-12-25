// V2 ACCOUNTING PREVIEW
// Educational testing only.
// Does not modify existing dashboard records.

document.addEventListener('DOMContentLoaded', function () {
  const button = document.getElementById('v2-preview-button');
  const output = document.getElementById('v2-preview-results');

  if (!button || !output) return;

  button.addEventListener('click', function () {
    try {
      if (typeof GAAPLedgerV2 === 'undefined') {
        throw new Error('V2 accounting engine not loaded');
      }

      // Create an independent practice ledger.
      const ledger = GAAPLedgerV2.create();

      const date = '2026-01-10';

      // Owner contributes $500.
      ledger.post({
        id: 'preview-capital',
        date,
        cashFlow: 'financing',
        lines: [
          { account: '1000', debit: 500 },
          { account: '3000', credit: 500 }
        ]
      });

      // Purchase inventory for $200 cash.
      ledger.post({
        id: 'preview-purchase',
        date,
        cashFlow: 'operating',
        lines: [
          { account: '1200', debit: 200 },
          { account: '1000', credit: 200 }
        ]
      });

      // Sell inventory for $55, with $40 COGS.
      ledger.post({
        id: 'preview-sale',
        date,
        cashFlow: 'operating',
        lines: [
          { account: '1000', debit: 55 },
          { account: '4000', credit: 55 },
          { account: '5000', debit: 40 },
          { account: '1200', credit: 40 }
        ]
      });

      // Generate all accounting reports.
      const reports = ledger.reports();

      output.textContent = JSON.stringify(reports, null, 2);

    } catch (error) {
      output.textContent = 'Preview error: ' + error.message;
    }
  });
});