import writeXlsxFile from 'write-excel-file/browser';
import { CURRENCIES, DEFAULT_MONEY_BUDGETS, formatDateKey } from '../store/useAgendaStore';

export const CURRENCY_META = {
  USD: {
    code: 'USD',
    symbol: '$',
    flag: '🇺🇸',
    label: { es: 'Dólar (USD)', en: 'US Dollar (USD)' },
    short: 'USD',
    decimals: 2,
    tint: '#2E9E6E',
    softBg: 'rgba(46, 158, 110, 0.13)',
  },
  COP: {
    code: 'COP',
    symbol: '$',
    flag: '🇨🇴',
    label: { es: 'Peso Colombiano (COP)', en: 'Colombian Peso (COP)' },
    short: 'COP',
    decimals: 0,
    tint: '#D48823',
    softBg: 'rgba(212, 136, 35, 0.14)',
  },
  VES: {
    code: 'VES',
    symbol: 'Bs.',
    flag: '🇻🇪',
    label: { es: 'Bolívares (Bs.)', en: 'Bolívares (VES)' },
    short: 'Bs.',
    decimals: 2,
    tint: '#5278D1',
    softBg: 'rgba(82, 120, 209, 0.14)',
  },
};

export function normalizeCurrency(cur) {
  return CURRENCIES.includes(cur) ? cur : 'USD';
}

export function formatCurrency(amount, currency = 'USD') {
  const code = normalizeCurrency(currency);
  const meta = CURRENCY_META[code];
  const val = Number(amount) || 0;
  const abs = Math.abs(val);
  const formatted = abs.toLocaleString(code === 'USD' ? 'en-US' : 'es-CO', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  });
  const sign = val < 0 ? '-' : '';
  if (code === 'VES') return `${sign}Bs. ${formatted}`;
  if (code === 'COP') return `${sign}$${formatted} COP`;
  return `${sign}$${formatted}`;
}

export function computeCurrencySummary(transactions = [], moneyBudgets = {}, currency = 'USD') {
  const code = normalizeCurrency(currency);
  const items = transactions.filter((tr) => normalizeCurrency(tr.currency) === code);

  const totalIncome = items
    .filter((tr) => tr.type === 'income')
    .reduce((sum, tr) => sum + (Number(tr.amount) || 0), 0);

  const totalExpense = items
    .filter((tr) => tr.type === 'expense')
    .reduce((sum, tr) => sum + (Number(tr.amount) || 0), 0);

  const budgetCfg = {
    ...DEFAULT_MONEY_BUDGETS[code],
    ...(moneyBudgets?.[code] || {}),
  };

  let savingsPct = Math.max(0, Math.min(100, Math.round(Number(budgetCfg.savingsPct ?? 30))));
  let spendPct = 100 - savingsPct;
  let savingsBudget = totalIncome * (savingsPct / 100);
  let spendBudget = totalIncome * (spendPct / 100);

  if (budgetCfg.mode === 'amount') {
    const hasCustomSav = budgetCfg.savingsFixed !== null && budgetCfg.savingsFixed !== undefined;
    const hasCustomSpend = budgetCfg.spendFixed !== null && budgetCfg.spendFixed !== undefined;

    if (hasCustomSav) {
      savingsBudget = Math.max(0, Number(budgetCfg.savingsFixed) || 0);
    }
    if (hasCustomSpend) {
      spendBudget = Math.max(0, Number(budgetCfg.spendFixed) || 0);
    } else if (hasCustomSav && totalIncome > 0) {
      spendBudget = Math.max(0, totalIncome - savingsBudget);
    }

    const refBase = totalIncome > 0 ? totalIncome : savingsBudget + spendBudget;
    if (refBase > 0) {
      savingsPct = Math.max(0, Math.min(100, Math.round((savingsBudget / refBase) * 100)));
      spendPct = Math.max(0, Math.min(100, Math.round((spendBudget / refBase) * 100)));
    }
  }

  const remainingSpend = spendBudget - totalExpense;
  const spendUsedPct =
    spendBudget > 0 ? Math.round((totalExpense / spendBudget) * 100) : totalExpense > 0 ? 100 : 0;
  const netBalance = totalIncome - totalExpense;
  const actualSaved = Math.max(0, netBalance);
  const savingsAchievedPct =
    savingsBudget > 0 ? Math.min(100, Math.round((actualSaved / savingsBudget) * 100)) : 0;

  return {
    currency: code,
    totalIncome,
    totalExpense,
    savingsPct,
    spendPct,
    savingsBudget,
    spendBudget,
    remainingSpend,
    spendUsedPct,
    netBalance,
    actualSaved,
    savingsAchievedPct,
    count: items.length,
    mode: budgetCfg.mode,
  };
}

export async function downloadMoneyExcel({ transactions = [], moneyBudgets = {}, userName = 'Snoopy', lang = 'es' }) {
  const isEs = lang === 'es';
  const todayStamp = formatDateKey(new Date());

  const headerStyle = {
    fontWeight: 'bold',
    backgroundColor: '#F6D6E8',
    color: '#3A2331',
    align: 'center',
  };

  // Sheet 1: Resumen por moneda
  const summaryHeader = [
    { value: isEs ? 'Moneda' : 'Currency', ...headerStyle },
    { value: isEs ? 'Ingreso Total' : 'Total Income', ...headerStyle },
    { value: isEs ? '% Ahorro' : 'Savings %', ...headerStyle },
    { value: isEs ? 'Presupuesto Ahorro' : 'Savings Budget', ...headerStyle },
    { value: isEs ? '% Gasto' : 'Spend %', ...headerStyle },
    { value: isEs ? 'Presupuesto Gasto' : 'Spend Budget', ...headerStyle },
    { value: isEs ? 'Gasto Total' : 'Total Spent', ...headerStyle },
    { value: isEs ? 'Disponible para Gastar' : 'Remaining Spend', ...headerStyle },
    { value: isEs ? 'Balance Total' : 'Net Balance', ...headerStyle },
  ];

  const summaryRows = CURRENCIES.map((cur) => {
    const m = computeCurrencySummary(transactions, moneyBudgets, cur);
    const numFmt = cur === 'COP' ? '#,##0' : '#,##0.00';
    return [
      { value: CURRENCY_META[cur].label[lang], fontWeight: 'bold' },
      { type: Number, value: Number(m.totalIncome.toFixed(2)), format: numFmt, color: '#217A4F' },
      { value: `${m.savingsPct}%`, align: 'center' },
      { type: Number, value: Number(m.savingsBudget.toFixed(2)), format: numFmt, color: '#4468B0' },
      { value: `${m.spendPct}%`, align: 'center' },
      { type: Number, value: Number(m.spendBudget.toFixed(2)), format: numFmt },
      { type: Number, value: Number(m.totalExpense.toFixed(2)), format: numFmt, color: '#C43A4D' },
      {
        type: Number,
        value: Number(m.remainingSpend.toFixed(2)),
        format: numFmt,
        color: m.remainingSpend < 0 ? '#C43A4D' : '#217A4F',
      },
      { type: Number, value: Number(m.netBalance.toFixed(2)), format: numFmt, fontWeight: 'bold' },
    ];
  });

  const sorted = [...transactions].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const incomeItems = sorted.filter((tr) => tr.type === 'income');
  const expenseItems = sorted.filter((tr) => tr.type === 'expense');

  const txHeader = [
    { value: isEs ? 'Fecha' : 'Date', ...headerStyle },
    { value: isEs ? 'Moneda' : 'Currency', ...headerStyle },
    { value: isEs ? 'Concepto / Nota' : 'Description', ...headerStyle },
    { value: isEs ? 'Categoría' : 'Category', ...headerStyle },
    { value: isEs ? 'Detalle adicional' : 'Extra Note', ...headerStyle },
    { value: isEs ? 'Monto' : 'Amount', ...headerStyle },
  ];

  const mapTxRows = (list, color) =>
    list.map((tr) => {
      const cur = normalizeCurrency(tr.currency);
      return [
        { value: tr.date || '' },
        { value: cur, align: 'center', fontWeight: 'bold' },
        { value: tr.desc || '' },
        { value: tr.category || 'General' },
        { value: tr.note || '' },
        {
          type: Number,
          value: Number(Number(tr.amount || 0).toFixed(2)),
          format: cur === 'COP' ? '#,##0' : '#,##0.00',
          color,
        },
      ];
    });

  // Sheet 4: Ahorros y Presupuesto detallado
  const budgetHeader = [
    { value: isEs ? 'Moneda' : 'Currency', ...headerStyle },
    { value: isEs ? 'Modo Presupuesto' : 'Budget Mode', ...headerStyle },
    { value: isEs ? 'Meta de Ahorro' : 'Savings Target', ...headerStyle },
    { value: isEs ? 'Ahorro Actual Estimado' : 'Estimated Saved', ...headerStyle },
    { value: isEs ? '% Meta Alcanzada' : 'Goal %', ...headerStyle },
    { value: isEs ? 'Presupuesto de Gasto' : 'Spend Limit', ...headerStyle },
    { value: isEs ? '% Presupuesto Consumido' : 'Budget Used %', ...headerStyle },
  ];

  const budgetRows = CURRENCIES.map((cur) => {
    const m = computeCurrencySummary(transactions, moneyBudgets, cur);
    const numFmt = cur === 'COP' ? '#,##0' : '#,##0.00';
    return [
      { value: CURRENCY_META[cur].label[lang], fontWeight: 'bold' },
      { value: m.mode === 'amount' ? (isEs ? 'Monto fijo' : 'Fixed amount') : (isEs ? 'Porcentaje' : 'Percentage') },
      { type: Number, value: Number(m.savingsBudget.toFixed(2)), format: numFmt },
      { type: Number, value: Number(m.actualSaved.toFixed(2)), format: numFmt, color: '#217A4F' },
      { value: `${m.savingsAchievedPct}%`, align: 'center' },
      { type: Number, value: Number(m.spendBudget.toFixed(2)), format: numFmt },
      { value: `${m.spendUsedPct}%`, align: 'center', color: m.spendUsedPct > 100 ? '#C43A4D' : '#3A2331' },
    ];
  });

  const safeUser = String(userName || 'snoopy')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'snoopy';

  await writeXlsxFile([
    {
      sheet: isEs ? 'Resumen' : 'Summary',
      data: [summaryHeader, ...summaryRows],
      columns: [
        { width: 24 },
        { width: 16 },
        { width: 11 },
        { width: 19 },
        { width: 11 },
        { width: 19 },
        { width: 16 },
        { width: 22 },
        { width: 16 },
      ],
    },
    {
      sheet: isEs ? 'Ingresos' : 'Income',
      data: [txHeader, ...mapTxRows(incomeItems, '#217A4F')],
      columns: [
        { width: 14 },
        { width: 10 },
        { width: 30 },
        { width: 16 },
        { width: 26 },
        { width: 16 },
      ],
    },
    {
      sheet: isEs ? 'Gastos' : 'Expenses',
      data: [txHeader, ...mapTxRows(expenseItems, '#C43A4D')],
      columns: [
        { width: 14 },
        { width: 10 },
        { width: 30 },
        { width: 16 },
        { width: 26 },
        { width: 16 },
      ],
    },
    {
      sheet: isEs ? 'Ahorros y Presupuesto' : 'Savings & Budget',
      data: [budgetHeader, ...budgetRows],
      columns: [
        { width: 24 },
        { width: 16 },
        { width: 18 },
        { width: 22 },
        { width: 16 },
        { width: 20 },
        { width: 22 },
      ],
    },
  ]).toFile(`finanzas-${safeUser}-${todayStamp}.xlsx`);
}

export function downloadMoneyCsv({ transactions = [], lang = 'es' }) {
  const isEs = lang === 'es';
  const todayStamp = formatDateKey(new Date());
  const headers = isEs
    ? ['Fecha', 'Tipo', 'Moneda', 'Concepto', 'Categoría', 'Nota', 'Monto']
    : ['Date', 'Type', 'Currency', 'Description', 'Category', 'Note', 'Amount'];

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = [...transactions]
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    .map((tr) => [
      tr.date || '',
      tr.type === 'income' ? (isEs ? 'Ingreso' : 'Income') : (isEs ? 'Gasto' : 'Expense'),
      normalizeCurrency(tr.currency),
      tr.desc || '',
      tr.category || 'General',
      tr.note || '',
      Number(tr.amount || 0).toFixed(2),
    ]);

  const csvContent = '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `finanzas-snoopy-${todayStamp}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
