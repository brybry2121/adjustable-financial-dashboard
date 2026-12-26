// inventoryActions.js
// Add direct-action buttons to each inventory row without changing existing structure or style.
// Assumes businessData, saveData(), and all renderX functions already exist globally.

function recordInventorySale(idx) {
  const item = businessData.inventory[idx];

  if (!item) {
    alert('Inventory item not found.');
    return;
  }

  const available = Number(item.availableQty);
  const unitCost = Number(item.unitCost);

  if (
    !Number.isSafeInteger(available) ||
    available < 0 ||
    !Number.isFinite(unitCost) ||
    unitCost < 0
  ) {
    alert('Invalid inventory record. Sale blocked.');
    return;
  }

  const quantityInput = prompt(
    `How many units of "${item.name}" sold?`
  );

  if (quantityInput === null) return;

  const quantity = Number(quantityInput.trim());

  if (
    !quantityInput.trim() ||
    !Number.isSafeInteger(quantity) ||
    quantity <= 0
  ) {
    alert('Enter a positive whole-number quantity.');
    return;
  }

  if (quantity > available) {
    alert(`Insufficient inventory. Only ${available} units available.`);
    return;
  }

  const priceInput = prompt(
    `Sale price per unit for "${item.name}"?`
  );

  if (priceInput === null) return;

  const price = Number(priceInput.trim());

  if (
    !priceInput.trim() ||
    !Number.isFinite(price) ||
    price < 0 ||
    !Number.isSafeInteger(Math.round(price * 100)) ||
    Math.abs(price * 100 - Math.round(price * 100)) > 0.000001
  ) {
    alert('Enter a valid nonnegative price with at most two decimal places.');
    return;
  }

  const revenue = Math.round(quantity * price * 100) / 100;
  const cogs = Math.round(quantity * unitCost * 100) / 100;

  if (!Number.isSafeInteger(Math.round(revenue * 100)) ||
      !Number.isSafeInteger(Math.round(cogs * 100))) {
    alert('Transaction amount is too large.');
    return;
  }

  const paymentMethod = prompt(
    `Payment method for "${item.name}" sale: enter "cash" or "credit"?`,
    'cash'
  );

  if (paymentMethod === null) return;

  const normalizedMethod = paymentMethod.trim().toLowerCase();
  if (normalizedMethod !== 'cash' && normalizedMethod !== 'credit') {
    alert('Payment method must be cash or credit.');
    return;
  }

  item.availableQty = available - quantity;

  businessData.incomeStatement.revenues.push({
    name: `${item.name} sale`,
    amount: revenue
  });

  businessData.incomeStatement.purchases.push({
    name: `COGS: ${item.name}`,
    amount: cogs
  });

  if (normalizedMethod === 'cash') {
    businessData.cashFlow.operIn.push({
      name: `Inventory Sale: ${item.name}`,
      amount: revenue
    });
  } else {
    businessData.balanceSheet.currentAssets.push({
      name: `Accounts Receivable: ${item.name}`,
      amount: revenue
    });
  }

  businessData.sales.push({
    sku: item.sku,
    name: item.name,
    quantity,
    revenue,
    cogs,
    paymentMethod: normalizedMethod,
    date: new Date().toISOString()
  });

  syncFinancialStatements();
  saveData();
  refreshAllDashboards();
}
function recordInventoryExpense(idx) {
  const item = businessData.inventory[idx];
  const expenseAmount = prompt(`Enter expense amount for "${item.name}" (e.g., shipping, packaging):`);
  if (!expenseAmount) return;

  const amount = Number(expenseAmount);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100))) {
    alert('Enter a valid positive expense amount.');
    return;
  }

  businessData.incomeStatement.operatingExpenses.push({
    name: `Expense: ${item.name}`,
    amount: roundMoney(amount)
  });
  businessData.cashFlow.operOut.push({
    name: `Inventory Expense: ${item.name}`,
    amount: roundMoney(amount)
  });

  syncFinancialStatements();
  saveData();
  refreshAllDashboards();
}

function recordInventoryLoan(idx) {
  const item = businessData.inventory[idx];
  const loanAmount = prompt(`Enter loan amount for "${item.name}":`);
  if (!loanAmount) return;

  const amount = Number(loanAmount);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100))) {
    alert('Enter a valid positive loan amount.');
    return;
  }

  businessData.balanceSheet.longLiabilities.push({
    name: `Loan: ${item.name}`,
    amount: roundMoney(amount)
  });

  businessData.cashFlow.finIn.push({
    name: `Loan Received for ${item.name}`,
    amount: roundMoney(amount)
  });

  syncFinancialStatements();
  saveData();
  refreshAllDashboards();
}

function recordInventoryTax(idx) {
  const item = businessData.inventory[idx];
  const taxRate = typeof getTaxRate === 'function'
    ? getTaxRate(item.zipCode, item.taxCode, item.taxExempt)
    : ({ STD: 0.10, RED: 0.05, ZER: 0, EXE: 0 }[item.taxCode] || 0);
  if (item.taxExempt) {
    alert(`Tax for "${item.name}" is not applicable because the item is tax-exempt.`);
    return;
  }

  const taxAmount = roundMoney(Number(item.unitCost) * Number(item.availableQty) * Number(taxRate));
  if (taxAmount > 0) {
    businessData.incomeStatement.taxes.push({
      name: `Tax for ${item.name}`,
      amount: taxAmount
    });
    businessData.balanceSheet.currentLiabilities.push({
      name: `Tax Payable: ${item.name}`,
      amount: taxAmount
    });
    syncFinancialStatements();
    saveData();
    refreshAllDashboards();
    alert(`Tax of $${taxAmount.toFixed(2)} for "${item.name}" recorded.`);
  }
}

// Helper: refresh dashboards if those functions exist
function refreshAllDashboards() {
  if (typeof renderIncomeStatement === 'function') renderIncomeStatement();
  if (typeof renderBalanceSheet === 'function') renderBalanceSheet();
  if (typeof renderCashFlow === 'function') renderCashFlow();
  if (typeof renderInventoryDashboard === 'function') renderInventoryDashboard();
  if (typeof refreshAllLinkStatus === 'function') refreshAllLinkStatus();
}

// Add action buttons to inventory table, keeping all existing columns and styles
function addInventoryActionButtons() {
  // Called after inventory table render
  document.querySelectorAll('#inventory-table tbody tr').forEach((row, idx) => {
    // Only add if not already present
    if (!row.querySelector('.action-btns')) {
      const btnCell = document.createElement('td');
      btnCell.className = 'action-btns';
      btnCell.innerHTML = `
        <button class="record-sale-btn" data-idx="${idx}" title="Record Sale">Sale</button>
        <button class="record-expense-btn" data-idx="${idx}" title="Record Expense">Expense</button>
        <button class="record-loan-btn" data-idx="${idx}" title="Record Loan">Loan</button>
        <button class="record-tax-btn" data-idx="${idx}" title="Record Tax">Tax</button>
      `;
      row.appendChild(btnCell);
    }
  });

  document.querySelectorAll('.record-sale-btn').forEach(btn => {
    btn.onclick = () => recordInventorySale(Number(btn.dataset.idx));
  });
  document.querySelectorAll('.record-expense-btn').forEach(btn => {
    btn.onclick = () => recordInventoryExpense(Number(btn.dataset.idx));
  });
  document.querySelectorAll('.record-loan-btn').forEach(btn => {
    btn.onclick = () => recordInventoryLoan(Number(btn.dataset.idx));
  });
  document.querySelectorAll('.record-tax-btn').forEach(btn => {
    btn.onclick = () => recordInventoryTax(Number(btn.dataset.idx));
  });
}

// --- Integration instructions ---
// 1. Place this file in your project as inventoryActions.js
// 2. Add <script src="inventoryActions.js"></script> in your HTML after your main dashboard JS.
// 3. At the end of renderInventoryTable(), call: addInventoryActionButtons();
//    For example, after the table is rendered and before the summary line:
//    addInventoryActionButtons();
// That's it! Your structure, style, and all logic remain unchanged—now with direct links to every statement.
