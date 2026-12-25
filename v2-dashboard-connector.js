// V2 DASHBOARD CONNECTOR
// Safe preview mode.
// Preserves original dashboard data and styling.

(function (root) {
  'use strict';

  function create() {
    if (
      typeof V2DashboardController === 'undefined' ||
      typeof V2TransactionRouter === 'undefined' ||
      typeof V2DashboardComparison === 'undefined'
    ) {
      throw new Error('Required V2 modules are missing.');
    }

    const controller = V2DashboardController.create();
    const initialization = controller.initialize();

    const router = V2TransactionRouter.create(controller);

    function status() {
      return {
        initialized: initialization.initialized,
        restored: initialization.restored,
        router: router.status()
      };
    }

    function compareLegacy() {
      if (typeof businessData === 'undefined') {
        throw new Error('Legacy dashboard data unavailable.');
      }

      return V2DashboardComparison
        .create(businessData, controller)
        .compare();
    }

    function previewPurchase(options) {
      return {
        allowed: false,
        reason:
          'Preview mode only. Purchase not posted.',
        transaction: {
          type: 'purchase',
          ...options
        }
      };
    }

    function previewSale(options) {
      return {
        allowed: false,
        reason:
          'Preview mode only. Sale not posted.',
        transaction: {
          type: 'sale',
          ...options
        }
      };
    }

    return Object.freeze({
      status,
      compareLegacy,
      previewPurchase,
      previewSale
    });
  }

  root.V2DashboardConnector = Object.freeze({
    create
  });

})(globalThis);