// V2 DASHBOARD CONTROLLER
// Phase 1: Safe, isolated accounting integration.
// Does not modify original dashboard data or styling.

(function (root) {
  'use strict';

  function createController() {
    if (
      typeof V2LiveIntegration === 'undefined' ||
      typeof GAAPLedgerV2 === 'undefined'
    ) {
      throw new Error('Required V2 modules are missing.');
    }

    const integration = V2LiveIntegration.create();

    function initialize() {
      const saved = integration.load();

      return {
        initialized: true,
        restored: Boolean(saved),
        reports: integration.reports()
      };
    }

    function purchase(options) {
      const result = integration.purchase(options);

      return {
        success: true,
        reports: result
      };
    }

    function sale(options) {
      const result = integration.sale(options);

      return {
        success: true,
        reports: result
      };
    }

    function reports() {
      return integration.reports();
    }

    function validate() {
      const result = reports();

      const balance = result.accounting.balanceSheet;
      const cashFlow = result.accounting.cashFlow;
      const trialBalance = result.accounting.trialBalance;

      return {
        balanceSheetBalanced: balance.balanced,
        balanceSheetDifference: balance.difference,
        cashFlowReconciles: cashFlow.reconciles,
        trialBalanceBalanced:
          trialBalance.debits === trialBalance.credits
      };
    }

    return Object.freeze({
      initialize,
      purchase,
      sale,
      reports,
      validate
    });
  }

  root.V2DashboardController = Object.freeze({
    create: createController
  });

})(globalThis);