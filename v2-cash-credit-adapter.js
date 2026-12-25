/* V2 cash/credit practice transaction adapter. Does not touch legacy businessData or storage. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.V2CashCreditAdapter = api;
})(globalThis, function () {
  'use strict';

  function cents(n) {
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 ||
        Math.abs(n * 100 - Math.round(n * 100)) > 1e-7 ||
        !Number.isSafeInteger(Math.round(n * 100))) throw Error('Invalid money amount');
    return Math.round(n * 100);
  }
  function positiveMoney(n) {
    const x = cents(n);
    if (!x) throw Error('Amount must be positive');
    return x;
  }
  function quantity(n) {
    if (!Number.isSafeInteger(n) || n <= 0) throw Error('Quantity must be a positive integer');
    return n;
  }
  function method(m) {
    if (!['cash', 'credit'].includes(m)) throw Error('Choose cash or credit');
    return m;
  }
  function text(s) {
    if (typeof s !== 'string' || !s.trim()) throw Error('Identifier required');
    return s.trim();
  }

  function create(ledger) {
    if (!ledger || typeof ledger.post !== 'function') throw Error('Ledger required');
    const stock = new Map(), invoices = new Map(), bills = new Map(), ids = new Set();

    function transaction(id, date, lines, cashFlow) {
      id = text(id); date = text(date);
      if (ids.has(id)) throw Error('Duplicate transaction ID');
      ledger.post({ id, date, lines, cashFlow });
      ids.add(id);
    }

    function contribution({ id, date, amount }) {
      const c = positiveMoney(amount);
      transaction(id, date, [
        { account: '1000', debit: c / 100 },
        { account: '3000', credit: c / 100 }
      ], 'financing');
    }

    function purchase({ id, date, sku, qty, unitCost, method: m, billId }) {
      sku = text(sku); quantity(qty); method(m);
      const unit = positiveMoney(unitCost), total = unit * qty;
      if (!Number.isSafeInteger(total)) throw Error('Total too large');
      const existing = stock.get(sku);
      if (existing && existing.unit !== unit) throw Error('Different unit cost: use a separate lot/SKU');
      if (m === 'credit') {
        billId = text(billId);
        if (bills.has(billId)) throw Error('Duplicate bill');
      }
      transaction(id, date, [
        { account: '1200', debit: total / 100 },
        { account: m === 'cash' ? '1000' : '2000', credit: total / 100 }
      ], m === 'cash' ? 'operating' : 'none');
      stock.set(sku, { qty: (existing ? existing.qty : 0) + qty, unit });
      if (m === 'credit') bills.set(billId, total);
    }

    function sale({ id, date, sku, qty, totalPrice, method: m, invoiceId }) {
      sku = text(sku); quantity(qty); method(m);
      const price = positiveMoney(totalPrice), item = stock.get(sku);
      if (!item || item.qty < qty) throw Error('Insufficient inventory');
      if (m === 'credit') {
        invoiceId = text(invoiceId);
        if (invoices.has(invoiceId)) throw Error('Duplicate invoice');
      }
      const cost = item.unit * qty;
      if (!Number.isSafeInteger(cost)) throw Error('Total too large');
      transaction(id, date, [
        { account: m === 'cash' ? '1000' : '1100', debit: price / 100 },
        { account: '4000', credit: price / 100 },
        { account: '5000', debit: cost / 100 },
        { account: '1200', credit: cost / 100 }
      ], m === 'cash' ? 'operating' : 'none');
      item.qty -= qty;
      if (m === 'credit') invoices.set(invoiceId, price);
    }

    function receivePayment({ id, date, invoiceId, amount }) {
      invoiceId = text(invoiceId);
      const c = positiveMoney(amount), open = invoices.get(invoiceId);
      if (open === undefined) throw Error('Unknown invoice');
      if (c > open) throw Error('Overpayment');
      transaction(id, date, [
        { account: '1000', debit: c / 100 },
        { account: '1100', credit: c / 100 }
      ], 'operating');
      invoices.set(invoiceId, open - c);
    }

    function payBill({ id, date, billId, amount }) {
      billId = text(billId);
      const c = positiveMoney(amount), open = bills.get(billId);
      if (open === undefined) throw Error('Unknown bill');
      if (c > open) throw Error('Overpayment');
      transaction(id, date, [
        { account: '2000', debit: c / 100 },
        { account: '1000', credit: c / 100 }
      ], 'operating');
      bills.set(billId, open - c);
    }

    function snapshot() {
      return {
        inventory: [...stock].map(([sku, x]) => ({
          sku, qty: x.qty, unitCost: x.unit / 100, value: x.qty * x.unit / 100
        })),
        invoices: [...invoices].map(([id, amount]) => ({ id, remaining: amount / 100 })),
        bills: [...bills].map(([id, amount]) => ({ id, remaining: amount / 100 }))
      };
    }

    return { contribution, purchase, sale, receivePayment, payBill, snapshot };
  }

  return { create };
});