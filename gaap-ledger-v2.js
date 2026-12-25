/* GAAP-oriented educational general ledger prototype; NOT certified GAAP-compliant.
   Standalone: no changes to existing dashboard or localStorage. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GAAPLedgerV2=api;})(globalThis,function(){
'use strict';
const chart={
'1000':['Cash','asset','current'], '1100':['Accounts Receivable','asset','current'],
'1150':['Allowance for Doubtful Accounts','contraAsset','current'],
'1200':['Inventory','asset','current'], '1300':['Prepaid Expenses','asset','current'],
'1500':['Equipment','asset','fixed'], '1590':['Accumulated Depreciation','contraAsset','fixed'],
'2000':['Accounts Payable','liability','current'], '2100':['Accrued Expenses','liability','current'],
'2200':['Sales Tax Payable','liability','current'], '2300':['Unearned Revenue','liability','current'],
'2500':['Loan Payable','liability','long'],
'3000':['Owner Capital','equity','capital'], '3100':['Retained Earnings','equity','retained'],
'3200':['Owner Distributions','contraEquity','distribution'],
'4000':['Sales Revenue','revenue','sales'], '4100':['Sales Returns','contraRevenue','sales'],
'4200':['Other Income','revenue','other'],
'5000':['Cost of Goods Sold','expense','cogs'], '6000':['Operating Expense','expense','operating'],
'6100':['Depreciation Expense','expense','operating'], '6200':['Bad Debt Expense','expense','operating'],
'7000':['Interest Expense','expense','other'], '8000':['Income Tax Expense','expense','tax']
};
const cashClasses=['operating','investing','financing','none'];
function toCents(x){if(typeof x!=='number'||!Number.isFinite(x)||x<0||!Number.isSafeInteger(Math.round(x*100))||Math.abs(x*100-Math.round(x*100))>1e-7)throw Error('Invalid currency amount');return Math.round(x*100);}
function create(){const journal=[],ids=new Set();
function post({id,date,description='',lines,cashFlow='none'}){
 if(typeof id!=='string'||!id.trim()||ids.has(id))throw Error('Missing or duplicate ID');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date+'T00:00:00Z')))throw Error('Use YYYY-MM-DD date');
 if(!cashClasses.includes(cashFlow))throw Error('Invalid cash flow classification');
 if(!Array.isArray(lines)||lines.length<2)throw Error('At least two journal lines required');
 let dr=0,cr=0,cashDelta=0;
 const clean=lines.map(l=>{if(!Object.hasOwn(chart,l.account))throw Error('Unknown account: '+l.account);
 const debit=toCents(l.debit||0),credit=toCents(l.credit||0);
 if((debit>0)===(credit>0))throw Error('Each line must have exactly one positive side');
 dr+=debit;cr+=credit;if(l.account==='1000')cashDelta+=debit-credit;
 return {account:l.account,debit,credit};});
 if(dr!==cr)throw Error('Journal entry does not balance');
 if((cashDelta!==0)===(cashFlow==='none'))throw Error('Cash flow classification must match cash movement');
 const row={id,date,description:String(description),cashFlow,lines:clean};journal.push(row);ids.add(id);return structuredClone(row);
}
function balances(asOf='9999-12-31'){
 const out=Object.fromEntries(Object.keys(chart).map(k=>[k,0]));
 journal.filter(e=>e.date<=asOf).forEach(e=>e.lines.forEach(l=>out[l.account]+=l.debit-l.credit));return out;
}
function reports(asOf='9999-12-31',from='0000-01-01'){
 const b=balances(asOf), opening=balances(from==='0000-01-01'?'0000-00-00':new Date(Date.parse(from+'T00:00:00Z')-86400000).toISOString().slice(0,10));
 const debit=k=>b[k]/100,credit=k=>-b[k]/100;
 const revenue=credit('4000')-debit('4100'),otherIncome=credit('4200');
 const cogs=debit('5000'),operatingExpenses=debit('6000')+debit('6100')+debit('6200');
 const otherExpenses=debit('7000'),taxes=debit('8000');
 const netIncome=revenue+otherIncome-cogs-operatingExpenses-otherExpenses-taxes;
 const assets=['1000','1100','1150','1200','1300','1500','1590'].reduce((s,k)=>s+debit(k),0);
 const liabilities=['2000','2100','2200','2300','2500'].reduce((s,k)=>s+credit(k),0);
 const capital=credit('3000')+credit('3100')-debit('3200');
 const equity=capital+netIncome;
 const cashFlow={operating:0,investing:0,financing:0};
 journal.filter(e=>e.date>=from&&e.date<=asOf).forEach(e=>{
  const delta=e.lines.filter(l=>l.account==='1000').reduce((s,l)=>s+l.debit-l.credit,0)/100;
  if(e.cashFlow!=='none')cashFlow[e.cashFlow]+=delta;
 });
 const beginningCash=opening['1000']/100,endingCash=debit('1000');
 const netChange=cashFlow.operating+cashFlow.investing+cashFlow.financing;
 return {incomeStatement:{revenue,otherIncome,cogs,grossProfit:revenue-cogs,operatingExpenses,otherExpenses,taxes,netIncome},
 balanceSheet:{assets,liabilities,equity,difference:Math.round((assets-liabilities-equity)*100)/100,balanced:Math.abs(assets-liabilities-equity)<0.005,cash:endingCash,inventory:debit('1200')},
 cashFlow:{...cashFlow,beginningCash,netChange,endingCash,reconciles:Math.abs(beginningCash+netChange-endingCash)<0.005},
 inventory:{value:debit('1200'),cogs},trialBalance:{debits:Object.values(b).filter(v=>v>0).reduce((a,v)=>a+v,0)/100,credits:-Object.values(b).filter(v=>v<0).reduce((a,v)=>a+v,0)/100}};
}
return {post,reports,balances,entries:()=>structuredClone(journal),chart:()=>structuredClone(chart)};
}
return {create,chart:()=>structuredClone(chart)};
});
