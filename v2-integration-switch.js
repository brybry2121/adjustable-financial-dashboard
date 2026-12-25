// V2 INTEGRATION SAFETY SWITCH
// Development mode only.
// Live posting is disabled by default.

(function (root) {
  'use strict';

  const LIVE_POSTING_ENABLED = false;

  function create(router) {
    if (
      !router ||
      typeof router.routePurchase !== 'function' ||
      typeof router.routeSale !== 'function'
    ) {
      throw new Error('Valid V2 transaction router required.');
    }

    function purchase(options) {
      if (!LIVE_POSTING_ENABLED) {
        return {
          allowed: false,
          posted: false,
          reason: 'Live V2 posting is disabled.'
        };
      }

      return router.routePurchase(options);
    }

    function sale(options) {
      if (!LIVE_POSTING_ENABLED) {
        return {
          allowed: false,
          posted: false,
          reason: 'Live V2 posting is disabled.'
        };
      }

      return router.routeSale(options);
    }

    function status() {
      return {
        livePostingEnabled: LIVE_POSTING_ENABLED,
        mode: LIVE_POSTING_ENABLED ? 'live' : 'preview'
      };
    }

    return Object.freeze({
      purchase,
      sale,
      status
    });
  }

  root.V2IntegrationSwitch = Object.freeze({
    create
  });

})(globalThis);