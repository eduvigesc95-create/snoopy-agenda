import writeXlsxFile from 'write-excel-file/browser';
import {
  CURRENCIES,
  DEFAULT_CYCLE_ACCOUNTS,
  parseDateKey,
} from '../store/useAgendaStore';

export const CURRENCY_META = {
  COP: {
    code: 'COP',
    flag: '🇨🇴',
    accountName: { es: 'Pesos Colombianos (COP)', en: 'Colombian Pesos (COP)' },
    short: 'COP',
    decimals: 2,
    tint: '#D48823',
    softBg: 'rgba(212, 136, 35, 0.14)',
  },
  USD: {
    code: 'USD',
    flag: '🇺🇸',
    accountName: { es: 'Dólares (USD)', en: 'US Dollars (USD)' },
    short: 'USD',
    decimals: 2,
    tint: '#2E9E6E',
    softBg: 'rgba(46, 158, 110, 0.14)',
  },
  VES: {
    code: 'VES',
    flag: '🇻🇪',
    accountName: { es: 'Bolívares (Bs VES)', en: 'Bolívares (Bs VES)' },
    short: 'Bs VES',
    decimals: 2,
    tint: '#5278D1',
    softBg: 'rgba(82, 120, 209, 0.14)',
  },
};

export const PDF_EXPENSE_CATEGORY_ITEMS = [
  { id: 'food', emoji: '🍽️', label: { es: 'Alimentación', en: 'Food' } },
  { id: 'groceries', emoji: '🛒', label: { es: 'Mercado', en: 'Groceries' } },
  { id: 'transport', emoji: '🚌', label: { es: 'Transporte', en: 'Transport' } },
  { id: 'home', emoji: '🏠', label: { es: 'Hogar y servicios', en: 'Home & utilities' } },
  { id: 'health', emoji: '🩺', label: { es: 'Salud y farmacia', en: 'Health & pharmacy' } },
  { id: 'shopping', emoji: '🛍️', label: { es: 'Compras y ropa', en: 'Shopping & clothes' } },
  { id: 'leisure', emoji: '🎉', label: { es: 'Gustos y salidas', en: 'Outings & fun' } },
  { id: 'education', emoji: '📚', label: { es: 'Educación / Trabajo', en: 'Education / Work' } },
  { id: 'subs', emoji: '📱', label: { es: 'Internet / Planes', en: 'Internet & subs' } },
  { id: 'pets', emoji: '🐾', label: { es: 'Mascotas', en: 'Pets' } },
  { id: 'family', emoji: '🎁', label: { es: 'Regalos / Familia', en: 'Gifts / Family' } },
  { id: 'personal', emoji: '💅', label: { es: 'Cuidado personal', en: 'Personal care' } },
];

export const PDF_EXPENSE_CATEGORIES = {
  es: PDF_EXPENSE_CATEGORY_ITEMS.map((c) => c.label.es),
  en: PDF_EXPENSE_CATEGORY_ITEMS.map((c) => c.label.en),
};

export function getCategoryEmoji(categoryName = '') {
  const lower = String(categoryName || '').trim().toLowerCase();
  const found = PDF_EXPENSE_CATEGORY_ITEMS.find(
    (item) =>
      item.label.es.toLowerCase() === lower || item.label.en.toLowerCase() === lower
  );
  return found ? found.emoji : '✨';
}

export function normalizeCurrency(cur) {
  return CURRENCIES.includes(cur) ? cur : 'USD';
}

/**
 * Formats user typing live into Latin numeric style:
 * dots (.) for thousands, comma (,) for decimals (up to 2 decimal digits).
 * Examples: "1500" -> "1.500", "1500,5" -> "1.500,5", "1250000,75" -> "1.250.000,75"
 */
export function formatLatinInputLive(raw) {
  const str = String(raw || '').replace(/[^\d,]/g, '');
  if (!str) return '';
  const commaIdx = str.indexOf(',');
  const hasComma = commaIdx !== -1;
  const rawInt = hasComma ? str.slice(0, commaIdx) : str;
  const rawDec = hasComma ? str.slice(commaIdx + 1).replace(/,/g, '').slice(0, 2) : '';
  const cleanInt = rawInt.replace(/^0+(?=\d)/, '');
  const formattedInt = (cleanInt || (hasComma ? '0' : '')).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return hasComma ? `${formattedInt},${rawDec}` : formattedInt;
}

/**
 * Formats user typing live into US numeric style (used for USD):
 * commas (,) for thousands, dot (.) for decimals (up to 2 decimal digits).
 * Examples: "1500" -> "1,500", "1500.5" -> "1,500.5", "1250000.75" -> "1,250,000.75"
 */
export function formatUsInputLive(raw) {
  const str = String(raw || '').replace(/[^\d.]/g, '');
  if (!str) return '';
  const dotIdx = str.indexOf('.');
  const hasDot = dotIdx !== -1;
  const rawInt = hasDot ? str.slice(0, dotIdx) : str;
  const rawDec = hasDot ? str.slice(dotIdx + 1).replace(/\./g, '').slice(0, 2) : '';
  const cleanInt = rawInt.replace(/^0+(?=\d)/, '');
  const formattedInt = (cleanInt || (hasDot ? '0' : '')).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return hasDot ? `${formattedInt}.${rawDec}` : formattedInt;
}

/**
 * Currency-aware live input formatter:
 * - USD: American style (1,500.50)
 * - COP & VES: Latin style (1.500,50)
 */
export function formatAmountInputLive(raw, currency = 'USD') {
  return normalizeCurrency(currency) === 'USD'
    ? formatUsInputLive(raw)
    : formatLatinInputLive(raw);
}

/**
 * Parses a Latin-formatted numeric string ("1.500,50") into a JS Number (1500.5).
 */
export function parseLatinNumber(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const cleaned = String(raw || '')
    .trim()
    .replace(/\./g, '')
    .replace(',', '.');
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Currency-aware number parser:
 * - USD: "1,500.50" -> 1500.5
 * - COP & VES: "1.500,50" -> 1500.5
 */
export function parseAmountInput(raw, currency = 'USD') {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (normalizeCurrency(currency) === 'USD') {
    const cleaned = String(raw || '').trim().replace(/,/g, '');
    if (!cleaned) return 0;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }
  return parseLatinNumber(raw);
}

/**
 * Formats a stored numeric value into a Latin editable string ("1.500,50" or "1.500").
 */
export function formatLatinEditable(num) {
  const val = Number(num) || 0;
  if (val <= 0) return '';
  const hasDec = Math.abs(val - Math.round(val)) > 0.0001;
  const fixed = hasDec ? val.toFixed(2) : String(Math.round(val));
  const [intPart, decPart] = fixed.split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decPart ? `${withDots},${decPart}` : withDots;
}

/**
 * Currency-aware editable string formatter:
 * - USD: "1,500.50" or "1,500"
 * - COP & VES: "1.500,50" or "1.500"
 */
export function formatAmountEditable(num, currency = 'USD') {
  const val = Number(num) || 0;
  if (val <= 0) return '';
  if (normalizeCurrency(currency) === 'USD') {
    const hasDec = Math.abs(val - Math.round(val)) > 0.0001;
    const fixed = hasDec ? val.toFixed(2) : String(Math.round(val));
    const [intPart, decPart] = fixed.split('.');
    const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart ? `${withCommas}.${decPart}` : withCommas;
  }
  return formatLatinEditable(val);
}

// Display format: USD uses American style (1,500.50); COP & VES use Latin style (1.500,50)
export function formatCurrency(amount, currency = 'USD') {
  const code = normalizeCurrency(currency);
  const val = Number(amount) || 0;
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  const hasDec = Math.abs(abs - Math.round(abs)) > 0.0001;

  const formatParts = (num, minDec, thousandSep, decimalSep) => {
    const fixed = num.toFixed(minDec);
    const [intPart, decPart] = fixed.split('.');
    const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousandSep);
    return decPart ? `${withSep}${decimalSep}${decPart}` : withSep;
  };

  if (code === 'COP') {
    const formatted = formatParts(abs, hasDec ? 2 : 0, '.', ',');
    return `${sign}$${formatted} COP`;
  }
  if (code === 'VES') {
    const formatted = formatParts(abs, 2, '.', ',');
    return `${sign}${formatted} Bs`;
  }
  const formatted = formatParts(abs, 2, ',', '.');
  return `${sign}$${formatted} USD`;
}

export function isDateInPeriod(dateKey, period) {
  if (!dateKey || !period?.startDate || !period?.endDate) return false;
  return dateKey >= period.startDate && dateKey <= period.endDate;
}

export function formatPeriodLabel(period, months, lang = 'es') {
  if (!period?.startDate || !period?.endDate) return '';
  const s = parseDateKey(period.startDate);
  const e = parseDateKey(period.endDate);
  const sM = months[s.getMonth()]?.slice(0, 3) || '';
  const eM = months[e.getMonth()]?.slice(0, 3) || '';
  const sY = s.getFullYear();
  const eY = e.getFullYear();
  const yearPart = sY === eY ? `${sY}` : `${sY} – ${eY}`;
  return lang === 'es'
    ? `Periodo: ${s.getDate()} ${sM} al ${e.getDate()} ${eM} (${yearPart})`
    : `Period: ${sM} ${s.getDate()} – ${eM} ${e.getDate()} (${yearPart})`;
}

/**
 * Computes all period control tables strictly for the user's selected period (startDate..endDate).
 * Overflow-to-savings rule:
 *  - Each currency has initialBalance, initialDate, savings, and auto spendBudget = initialBalance - savings.
 *  - Expenses deduct first from Para Gastar (Disponible); if expenses exceed spendBudgetInitial,
 *    the overflow is automatically deducted from Ahorros (currentSavings) so it is reflected everywhere.
 *  - Income (`type === 'income'`) adds to Para Gastar (Disponible) and Saldo Inicial del periodo.
 */
export function computePeriodControlData(transactions = [], moneyPeriod) {
  const periodAccounts = moneyPeriod?.accounts || {};
  const periodTx = (transactions || []).filter((tr) => isDateInPeriod(tr.date, moneyPeriod));

  const accounts = {};
  CURRENCIES.forEach((cur) => {
    const baseCfg = {
      ...DEFAULT_CYCLE_ACCOUNTS[cur],
      ...(periodAccounts[cur] || {}),
    };
    const items = periodTx.filter((tr) => normalizeCurrency(tr.currency) === cur);

    const hasExplicitInit =
      baseCfg.initialBalance !== undefined && baseCfg.initialBalance !== null;
    const rawSavings = Math.max(0, Number(baseCfg.savings) || 0);
    const rawSpend = Math.max(0, Number(baseCfg.spendBudget) || 0);
    const baseInitialBalance = hasExplicitInit
      ? Math.max(0, Number(baseCfg.initialBalance) || 0)
      : Number((rawSavings + rawSpend).toFixed(2));
    const baseSavings = Math.min(baseInitialBalance, rawSavings);
    const baseSpendBudget = Math.max(0, Number((baseInitialBalance - baseSavings).toFixed(2)));
    const initialDate = baseCfg.initialDate || '';

    const extraIncomeSpend = items
      .filter((tr) => tr.type === 'income')
      .reduce((sum, tr) => sum + (Number(tr.amount) || 0), 0);

    const savingsAdded = items
      .filter((tr) => tr.type === 'savings_add')
      .reduce((sum, tr) => sum + (Number(tr.amount) || 0), 0);

    const savingsWithdrawn = items
      .filter((tr) => tr.type === 'savings_withdraw')
      .reduce((sum, tr) => sum + (Number(tr.amount) || 0), 0);

    const totalSpent = Number(
      items
        .filter((tr) => tr.type === 'expense')
        .reduce((sum, tr) => sum + (Number(tr.amount) || 0), 0)
        .toFixed(2)
    );

    const rawCurrentSavings = Math.max(
      0,
      Number((baseSavings + savingsAdded - savingsWithdrawn).toFixed(2))
    );
    const spendBudgetInitial = Number((baseSpendBudget + extraIncomeSpend).toFixed(2));
    const overflow = Math.max(0, Number((totalSpent - spendBudgetInitial).toFixed(2)));
    const savingsUsedByOverflow = Number(Math.min(rawCurrentSavings, overflow).toFixed(2));
    const currentSavings = Number((rawCurrentSavings - savingsUsedByOverflow).toFixed(2));
    const uncoveredDeficit = Number((overflow - savingsUsedByOverflow).toFixed(2));
    const spendRemaining =
      uncoveredDeficit > 0
        ? -uncoveredDeficit
        : Math.max(0, Number((spendBudgetInitial - totalSpent).toFixed(2)));
    const totalInitial = Number((baseInitialBalance + extraIncomeSpend).toFixed(2));
    const totalUpdated = Number((currentSavings + spendRemaining).toFixed(2));

    const spendUsedPct =
      spendBudgetInitial > 0
        ? Math.round((totalSpent / spendBudgetInitial) * 100)
        : totalSpent > 0
          ? 100
          : 0;

    const savingsSharePct =
      baseInitialBalance > 0 ? Math.round((baseSavings / baseInitialBalance) * 100) : 0;

    accounts[cur] = {
      currency: cur,
      initialDate,
      baseInitialBalance,
      baseSavings,
      baseSpendBudget,
      extraIncomeSpend,
      rawCurrentSavings,
      savingsUsedByOverflow,
      currentSavings,
      spendBudgetInitial,
      totalSpent,
      spendRemaining,
      totalInitial,
      totalUpdated,
      spendUsedPct,
      savingsSharePct,
    };
  });

  // Table 3: Resumen de Gastos por Día (Ordenado Cronológicamente)
  const dailyMap = {};
  periodTx
    .filter((tr) => tr.type === 'expense')
    .forEach((tr) => {
      if (!dailyMap[tr.date]) {
        dailyMap[tr.date] = { date: tr.date, COP: 0, USD: 0, VES: 0 };
      }
      const cur = normalizeCurrency(tr.currency);
      dailyMap[tr.date][cur] += Number(tr.amount) || 0;
    });

  const dailySummaryRows = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));
  const dailyTotals = {
    COP: accounts.COP.totalSpent,
    USD: accounts.USD.totalSpent,
    VES: accounts.VES.totalSpent,
  };

  return {
    period: moneyPeriod,
    periodTx,
    accounts,
    dailySummaryRows,
    dailyTotals,
  };
}

export async function downloadPeriodExcel({
  transactions = [],
  moneyPeriod,
  periodLabel,
  userName = 'Snoopy',
  lang = 'es',
}) {
  const isEs = lang === 'es';
  const data = computePeriodControlData(transactions, moneyPeriod);

  const headerStyle = {
    fontWeight: 'bold',
    backgroundColor: '#1F7A6E',
    color: '#FFFFFF',
    align: 'center',
  };

  const titleStyle = {
    fontWeight: 'bold',
    backgroundColor: '#E7F5F2',
    color: '#174A43',
  };

  const totalRowStyle = {
    fontWeight: 'bold',
    backgroundColor: '#F3F7F6',
    color: '#1F2A2E',
  };

  const typeLabel = (tp) => {
    if (tp === 'income') return isEs ? 'Ingreso (Para Gastar)' : 'Income (To Spend)';
    if (tp === 'savings_add') return isEs ? 'Aporte a Ahorros' : 'Savings Deposit';
    if (tp === 'savings_withdraw') return isEs ? 'Retiro de Ahorros' : 'Savings Withdrawal';
    return isEs ? 'Gasto' : 'Expense';
  };

  const sortedPeriodTx = [...data.periodTx].sort((a, b) =>
    String(a.date || '').localeCompare(String(b.date || ''))
  );

  // Sheet 1: Resumen General + Tabla Detallada de Gastos (más abajito en la misma hoja)
  const t1Title = [
    {
      value: `${isEs ? 'Resumen General por Divisa' : 'General Summary by Currency'} — ${periodLabel}`,
      ...titleStyle,
    },
  ];
  const t1Header = [
    { value: isEs ? 'Divisa / Cuenta' : 'Currency / Account', ...headerStyle },
    { value: isEs ? 'Monto Total' : 'Total Amount', ...headerStyle },
    { value: isEs ? 'Ahorros' : 'Savings', ...headerStyle },
    { value: isEs ? 'Total Gastado' : 'Total Spent', ...headerStyle },
    { value: isEs ? 'Disponible para Gastar' : 'Available to Spend', ...headerStyle },
    { value: isEs ? 'Total Actualizado' : 'Updated Total', ...headerStyle },
  ];
  const t1Rows = ['USD', 'COP', 'VES'].map((cur) => {
    const a = data.accounts[cur];
    const fmt = '#,##0.00';
    return [
      { value: CURRENCY_META[cur].accountName[lang], fontWeight: 'bold' },
      { type: Number, value: Number(a.totalInitial.toFixed(2)), format: fmt },
      { type: Number, value: Number(a.currentSavings.toFixed(2)), format: fmt, color: '#1F7A6E' },
      { type: Number, value: Number(a.totalSpent.toFixed(2)), format: fmt, color: '#C43A4D' },
      {
        type: Number,
        value: Number(a.spendRemaining.toFixed(2)),
        format: fmt,
        color: a.spendRemaining < 0 ? '#C43A4D' : '#2D4F8E',
      },
      { type: Number, value: Number(a.totalUpdated.toFixed(2)), format: fmt, fontWeight: 'bold' },
    ];
  });

  // Detailed expenses table placed right below summary inside Sheet 1 (and also on Sheet 4)
  const t4Title = [
    {
      value: `${isEs ? 'Detalle de Gastos y Movimientos' : 'Detailed Expenses & Movements'} — ${periodLabel}`,
      ...titleStyle,
    },
  ];
  const t4Header = [
    { value: isEs ? 'Fecha' : 'Date', ...headerStyle },
    { value: isEs ? 'En qué se gastó' : 'What was spent on', ...headerStyle },
    { value: isEs ? 'Categoría' : 'Category', ...headerStyle },
    { value: isEs ? 'Tipo' : 'Type', ...headerStyle },
    { value: isEs ? 'Divisa' : 'Currency', ...headerStyle },
    { value: isEs ? 'Monto' : 'Amount', ...headerStyle },
  ];
  const t4Rows =
    sortedPeriodTx.length > 0
      ? sortedPeriodTx.map((tr) => {
          const cur = normalizeCurrency(tr.currency);
          return [
            { value: tr.date || '' },
            { value: tr.note ? `${tr.desc} (${tr.note})` : tr.desc || '' },
            { value: tr.category || tr.desc || '' },
            { value: typeLabel(tr.type) },
            { value: CURRENCY_META[cur].accountName[lang] },
            {
              type: Number,
              value: Number(Number(tr.amount || 0).toFixed(2)),
              format: '#,##0.00',
              color: tr.type === 'expense' || tr.type === 'savings_withdraw' ? '#C43A4D' : '#217A4F',
            },
          ];
        })
      : [[{ value: isEs ? 'Sin gastos registrados en este periodo.' : 'No expenses logged in this period.' }]];

  // Sheet 2: Control de Presupuesto para Gastar
  const t2Title = [
    {
      value: `${isEs ? 'Tabla 2. Control de Presupuesto para Gastar' : 'Table 2. Spending Budget Control'} — ${periodLabel}`,
      ...titleStyle,
    },
  ];
  const t2Header = [
    { value: isEs ? 'Cuenta / Moneda' : 'Account / Currency', ...headerStyle },
    { value: isEs ? 'Presupuesto Inicial' : 'Initial Budget', ...headerStyle },
    { value: isEs ? 'Total Gastado (Periodo)' : 'Total Spent (Period)', ...headerStyle },
    { value: isEs ? 'Tomado de Ahorros' : 'Taken from Savings', ...headerStyle },
    { value: isEs ? 'Disponible Restante' : 'Remaining Balance', ...headerStyle },
  ];
  const t2Rows = ['USD', 'COP', 'VES'].map((cur) => {
    const a = data.accounts[cur];
    const fmt = '#,##0.00';
    return [
      { value: CURRENCY_META[cur].accountName[lang], fontWeight: 'bold' },
      { type: Number, value: Number(a.spendBudgetInitial.toFixed(2)), format: fmt },
      { type: Number, value: Number(a.totalSpent.toFixed(2)), format: fmt, color: '#C43A4D' },
      {
        type: Number,
        value: Number(a.savingsUsedByOverflow.toFixed(2)),
        format: fmt,
        color: a.savingsUsedByOverflow > 0 ? '#D97706' : '#6B7280',
      },
      {
        type: Number,
        value: Number(a.spendRemaining.toFixed(2)),
        format: fmt,
        fontWeight: 'bold',
        color: a.spendRemaining < 0 ? '#C43A4D' : '#217A4F',
      },
    ];
  });

  // Sheet 3: Resumen de Gastos por Día (Ordenado Cronológicamente)
  const t3Title = [
    {
      value: `${isEs ? 'Tabla 3. Resumen de Gastos por Día (Cronológico)' : 'Table 3. Daily Expense Summary'} — ${periodLabel}`,
      ...titleStyle,
    },
  ];
  const t3Header = [
    { value: isEs ? 'Día del Periodo' : 'Period Day', ...headerStyle },
    { value: isEs ? 'Gastado en USD' : 'Spent in USD', ...headerStyle },
    { value: isEs ? 'Gastado en COP' : 'Spent in COP', ...headerStyle },
    { value: isEs ? 'Gastado en Bolívares (Bs)' : 'Spent in Bolívares (Bs)', ...headerStyle },
  ];
  const t3Rows = data.dailySummaryRows.map((row) => [
    { value: row.date },
    { type: Number, value: Number(row.USD.toFixed(2)), format: '#,##0.00' },
    { type: Number, value: Number(row.COP.toFixed(2)), format: '#,##0.00' },
    { type: Number, value: Number(row.VES.toFixed(2)), format: '#,##0.00' },
  ]);
  const t3TotalRow = [
    { value: isEs ? 'Total Acumulado' : 'Accumulated Total', ...totalRowStyle },
    { type: Number, value: Number(data.dailyTotals.USD.toFixed(2)), format: '#,##0.00', ...totalRowStyle },
    { type: Number, value: Number(data.dailyTotals.COP.toFixed(2)), format: '#,##0.00', ...totalRowStyle },
    { type: Number, value: Number(data.dailyTotals.VES.toFixed(2)), format: '#,##0.00', ...totalRowStyle },
  ];

  const safeUser =
    String(userName || 'snoopy')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'snoopy';

  await writeXlsxFile([
    {
      sheet: isEs ? '1. Resumen y Gastos' : '1. Summary & Expenses',
      data: [t1Title, t1Header, ...t1Rows, [], [], t4Title, t4Header, ...t4Rows],
      columns: [{ width: 26 }, { width: 30 }, { width: 20 }, { width: 20 }, { width: 24 }, { width: 18 }],
    },
    {
      sheet: isEs ? '2. Control Presupuesto' : '2. Budget Control',
      data: [t2Title, t2Header, ...t2Rows],
      columns: [{ width: 26 }, { width: 20 }, { width: 22 }, { width: 20 }, { width: 20 }],
    },
    {
      sheet: isEs ? '3. Resumen por Día' : '3. Daily Summary',
      data: [t3Title, t3Header, ...t3Rows, t3TotalRow],
      columns: [{ width: 18 }, { width: 22 }, { width: 22 }, { width: 24 }],
    },
    {
      sheet: isEs ? '4. Movimientos' : '4. Movements',
      data: [t4Title, t4Header, ...t4Rows],
      columns: [{ width: 14 }, { width: 32 }, { width: 22 }, { width: 20 }, { width: 24 }, { width: 16 }],
    },
  ]).toFile(`control-gastos-${safeUser}-${moneyPeriod.startDate}-a-${moneyPeriod.endDate}.xlsx`);
}

export function downloadPeriodCsv({ transactions = [], moneyPeriod, lang = 'es' }) {
  const isEs = lang === 'es';
  const data = computePeriodControlData(transactions, moneyPeriod);
  const periodTx = (transactions || [])
    .filter((tr) => isDateInPeriod(tr.date, moneyPeriod))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const summaryHeader = isEs
    ? ['Divisa / Cuenta', 'Monto Total', 'Ahorros', 'Total Gastado', 'Disponible para Gastar', 'Total Actualizado']
    : ['Currency / Account', 'Total Amount', 'Savings', 'Total Spent', 'Available to Spend', 'Updated Total'];

  const summaryRows = ['USD', 'COP', 'VES'].map((cur) => {
    const a = data.accounts[cur];
    return [
      CURRENCY_META[cur].accountName[lang],
      a.totalInitial.toFixed(2),
      a.currentSavings.toFixed(2),
      a.totalSpent.toFixed(2),
      a.spendRemaining.toFixed(2),
      a.totalUpdated.toFixed(2),
    ];
  });

  const detailHeader = isEs
    ? ['Fecha', 'En qué se gastó', 'Categoría', 'Tipo', 'Divisa', 'Monto']
    : ['Date', 'What was spent on', 'Category', 'Type', 'Currency', 'Amount'];

  const detailRows = periodTx.map((tr) => {
    const cur = normalizeCurrency(tr.currency);
    return [
      tr.date || '',
      tr.note ? `${tr.desc} (${tr.note})` : tr.desc || '',
      tr.category || tr.desc || '',
      tr.type,
      CURRENCY_META[cur].accountName[lang],
      Number(tr.amount || 0).toFixed(2),
    ];
  });

  const allRows = [
    [isEs ? 'RESUMEN GENERAL POR DIVISA' : 'GENERAL SUMMARY BY CURRENCY'],
    summaryHeader,
    ...summaryRows,
    [],
    [isEs ? 'DETALLE DE GASTOS' : 'DETAILED EXPENSES'],
    detailHeader,
    ...detailRows,
  ];

  const csvContent = '\uFEFF' + allRows.map((r) => r.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `control-gastos-${moneyPeriod.startDate}-a-${moneyPeriod.endDate}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
