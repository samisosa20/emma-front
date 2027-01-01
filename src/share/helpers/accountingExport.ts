import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { GetApiReportsAccounting200 } from "@@@/domain/models/getApiReportsAccounting200";
import { getCurrencyFormatter } from ".";

function formatMoney(
  symbol: string | null | undefined,
  code: string,
  amount: number | null | undefined
): string {
  if (amount === null || amount === undefined) return "Sin tasa FX";
  const prefix = symbol ?? "";
  return `${prefix}${getCurrencyFormatter(code, amount)}`;
}

function buildFileBaseName(report: GetApiReportsAccounting200): string {
  const { year, baseBadge, isYearInProgress } = report.meta;
  const suffix = isYearInProgress ? "_YTD" : "";
  return `estados_financieros_${year}_${baseBadge.code}${suffix}`;
}

/**
 * Formatea YYYY-MM-DD a texto legible en español (ej. 15 Jun 2027) sin desfase por zona horaria.
 */
export function formatIsoDateEs(ymd: string): string {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
  const [y, m, d] = parts;
  const months = [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
  ];
  return `${String(d).padStart(2, "0")} ${months[m - 1] ?? m} ${y}`;
}

export function exportAccountingToXlsx(
  report: GetApiReportsAccounting200
): void {
  const { meta, summary, balanceSheet, incomeStatement } = report;
  const code = meta.baseBadge.code;

  // 1. Resumen
  const resumenRows: (string | number)[][] = [
    ["ESTADOS FINANCIEROS — RESUMEN EJECUTIVO"],
    ["Año Fiscal", meta.year],
    [
      "Estado del Período",
      meta.isYearInProgress
        ? `Año en curso (acumulado al ${formatIsoDateEs(meta.cutoffDate)})`
        : `Año cerrado (al ${formatIsoDateEs(meta.cutoffDate)})`,
    ],
    ["Inicio del Período", formatIsoDateEs(meta.periodStart)],
    ["Fecha de Corte", formatIsoDateEs(meta.cutoffDate)],
    ["Moneda de Presentación", `${code} (${meta.baseBadge.name})`],
    [
      "Valoración de Patrimonio",
      meta.heritageValuation === "legal" ? "Legal / Catastral" : "Comercial",
    ],
    ["Fecha Tasas FX", formatIsoDateEs(meta.fxAsOfDate)],
    ["Incluye tasas FX estimadas", meta.hasEstimatedRates ? "Sí" : "No"],
    [
      "Divisas sin tasa FX",
      meta.missingFxBadges.length > 0
        ? meta.missingFxBadges.join(", ")
        : "Ninguna",
    ],
    [],
    ["INDICADOR CLAVE", `MONTO (${code}) / %`],
    ["Activos Totales", summary.totalAssetsBase],
    ["Liquidez (Efectivo y Cuentas)", summary.liquidityBase],
    ["Pasivos Totales", summary.totalLiabilitiesBase],
    ["Patrimonio Neto (Activos - Pasivos)", summary.netWorthBase],
    ["Ingresos Operativos", summary.totalIncomeBase],
    ["Gastos Operativos", summary.totalOperatingExpensesBase],
    ["Utilidad Operativa", summary.operatingIncomeBase],
    ["Rendimientos Realizados de Inversión", summary.realizedInvestmentReturnsBase],
    ["Valorización Neta de Inversiones", summary.investmentValuationChangeBase],
    ["Resultado Integral / Utilidad Neta", summary.netIncomeBase],
    ["Aportes Netos a Inversiones (Flujo Capital)", summary.netInvestmentContributionsBase],
    ["Tasa de Ahorro Operativo (%)", summary.savingsRate],
    ["Nivel de Endeudamiento (%)", summary.debtToAssetRatio],
  ];

  if (meta.fxRatesUsed.length > 0) {
    resumenRows.push([]);
    resumenRows.push(["TASAS FX APLICADAS AL CORTE", "TASA", "ORIGEN"]);
    for (const fx of meta.fxRatesUsed) {
      resumenRows.push([
        `1 ${fx.code} -> ${code}`,
        fx.rate,
        fx.isEstimated ? "Estimada" : "Exacta / Manual",
      ]);
    }
  }

  const wsResumen = XLSX.utils.aoa_to_sheet(resumenRows);
  wsResumen["!cols"] = [{ wch: 44 }, { wch: 24 }, { wch: 18 }];

  // 2. Balance General
  const balanceRows: (string | number)[][] = [
    ["BALANCE GENERAL (ESTADO DE SITUACIÓN FINANCIERA)"],
    [`Corte al ${formatIsoDateEs(meta.cutoffDate)} | Moneda: ${code}`],
    [],
    [
      "Sección",
      "Concepto / Cuenta",
      "Tipo",
      "Moneda Orig.",
      "Saldo Original",
      "Tasa FX",
      `Saldo Consolidado (${code})`,
    ],
  ];

  for (const acc of balanceSheet.currentAssets) {
    balanceRows.push([
      "Activo Corriente",
      acc.name,
      acc.accountType,
      acc.badgeCode,
      acc.originalBalance,
      acc.fxRateUsed ?? "N/A",
      acc.balanceBase ?? 0,
    ]);
  }
  balanceRows.push([
    "Subtotal",
    "Total Activos Corrientes",
    "",
    code,
    "",
    "",
    balanceSheet.currentAssetsTotalBase,
  ]);

  for (const inv of balanceSheet.investments) {
    balanceRows.push([
      "Inversión Financiera",
      inv.name,
      inv.valuationDate ? `Valorada ${inv.valuationDate}` : "Saldo base",
      inv.badgeCode,
      inv.valuationOriginal,
      inv.fxRateUsed ?? "N/A",
      inv.valuationBase ?? 0,
    ]);
  }
  balanceRows.push([
    "Subtotal",
    "Total Inversiones Financieras",
    "",
    code,
    "",
    "",
    balanceSheet.investmentsTotalBase,
  ]);

  for (const h of balanceSheet.fixedAssets) {
    balanceRows.push([
      "Activo Fijo / Patrimonio",
      h.name,
      meta.heritageValuation === "legal" ? "Legal" : "Comercial",
      h.badgeCode,
      h.selectedAmountOriginal,
      h.fxRateUsed ?? "N/A",
      h.amountBase ?? 0,
    ]);
  }
  balanceRows.push([
    "Subtotal",
    "Total Activos Fijos",
    "",
    code,
    "",
    "",
    balanceSheet.fixedAssetsTotalBase,
  ]);
  balanceRows.push([
    "TOTAL",
    "TOTAL ACTIVOS",
    "",
    code,
    "",
    "",
    balanceSheet.totalAssetsBase,
  ]);

  balanceRows.push([]);
  for (const liab of balanceSheet.liabilities) {
    balanceRows.push([
      "Pasivo",
      liab.name,
      liab.accountType,
      liab.badgeCode,
      liab.originalBalance,
      liab.fxRateUsed ?? "N/A",
      liab.balanceBase ?? 0,
    ]);
  }
  balanceRows.push([
    "TOTAL",
    "TOTAL PASIVOS",
    "",
    code,
    "",
    "",
    balanceSheet.totalLiabilitiesBase,
  ]);
  balanceRows.push([
    "PATRIMONIO",
    "PATRIMONIO NETO (Activos - Pasivos)",
    "",
    code,
    "",
    "",
    balanceSheet.netWorthBase,
  ]);

  const wsBalance = XLSX.utils.aoa_to_sheet(balanceRows);
  wsBalance["!cols"] = [
    { wch: 24 },
    { wch: 30 },
    { wch: 20 },
    { wch: 13 },
    { wch: 18 },
    { wch: 14 },
    { wch: 22 },
  ];

  // 3. Estado de Resultados (P&G)
  const pygRows: (string | number)[][] = [
    ["ESTADO DE RESULTADOS (P&G)"],
    [
      `Período: ${formatIsoDateEs(meta.periodStart)} al ${formatIsoDateEs(meta.cutoffDate)} | Moneda: ${code}`,
    ],
    [],
    ["Sección", "Categoría", "Grupo", `Monto (${code})`, "Participación (%)"],
  ];

  for (const cat of incomeStatement.incomeCategories) {
    pygRows.push(["Ingresos", cat.name, cat.groupName, cat.amountBase, cat.participation]);
  }
  pygRows.push([
    "Subtotal",
    "TOTAL INGRESOS OPERATIVOS",
    "",
    incomeStatement.totalIncomeBase,
    100,
  ]);

  for (const cat of incomeStatement.fixedExpenseCategories) {
    pygRows.push(["Gastos Fijos", cat.name, cat.groupName, cat.amountBase, cat.participation]);
  }
  pygRows.push([
    "Subtotal",
    "Total Gastos Fijos",
    "",
    incomeStatement.totalFixedExpensesBase,
    incomeStatement.totalOperatingExpensesBase > 0
      ? Number(
          (
            (incomeStatement.totalFixedExpensesBase /
              incomeStatement.totalOperatingExpensesBase) *
            100
          ).toFixed(2)
        )
      : 0,
  ]);

  for (const cat of incomeStatement.variableExpenseCategories) {
    pygRows.push([
      "Gastos Variables / Personales",
      cat.name,
      cat.groupName,
      cat.amountBase,
      cat.participation,
    ]);
  }
  pygRows.push([
    "Subtotal",
    "Total Gastos Variables / Personales",
    "",
    incomeStatement.totalVariableExpensesBase,
    incomeStatement.totalOperatingExpensesBase > 0
      ? Number(
          (
            (incomeStatement.totalVariableExpensesBase /
              incomeStatement.totalOperatingExpensesBase) *
            100
          ).toFixed(2)
        )
      : 0,
  ]);

  pygRows.push([
    "Subtotal",
    "TOTAL GASTOS OPERATIVOS",
    "",
    incomeStatement.totalOperatingExpensesBase,
    100,
  ]);
  pygRows.push([
    "RESULTADO",
    "UTILIDAD OPERATIVA (Ingresos - Gastos)",
    "",
    incomeStatement.operatingIncomeBase,
    summary.savingsRate,
  ]);

  pygRows.push([]);
  pygRows.push([
    "Financiero",
    "Rendimientos / Dividendos Realizados",
    "Inversiones",
    incomeStatement.realizedInvestmentReturnsBase,
    "",
  ]);
  pygRows.push([
    "Financiero",
    "Valorización Neta de Inversiones del Período",
    "Inversiones",
    incomeStatement.investmentValuationChangeBase,
    "",
  ]);
  pygRows.push([
    "RESULTADO TOTAL",
    "RESULTADO INTEGRAL / UTILIDAD NETA",
    "",
    incomeStatement.netIncomeBase,
    "",
  ]);
  pygRows.push([]);
  pygRows.push([
    "Informativo (Flujo de Capital)",
    "Aportes Netos a Inversiones",
    "No operativo",
    incomeStatement.netInvestmentContributionsBase,
    "",
  ]);

  const wsPyg = XLSX.utils.aoa_to_sheet(pygRows);
  wsPyg["!cols"] = [
    { wch: 28 },
    { wch: 36 },
    { wch: 22 },
    { wch: 18 },
    { wch: 18 },
  ];

  // 4. Evolución Mensual
  const monthlyRows: (string | number)[][] = [
    ["EVOLUCIÓN MENSUAL DEL P&G"],
    [`Año ${meta.year} | Moneda: ${code}`],
    [],
    [
      "Mes",
      `Ingresos (${code})`,
      `Gastos Fijos (${code})`,
      `Gastos Variables (${code})`,
      `Total Gastos (${code})`,
      `Resultado Operativo (${code})`,
      "Tasa de Ahorro (%)",
    ],
    ...incomeStatement.monthlyBreakdown.map((m) => [
      m.label,
      m.incomeBase,
      m.fixedExpensesBase,
      m.variableExpensesBase,
      m.totalExpensesBase,
      m.operatingResultBase,
      m.savingsRate,
    ]),
  ];

  const wsMonthly = XLSX.utils.aoa_to_sheet(monthlyRows);
  wsMonthly["!cols"] = [
    { wch: 10 },
    { wch: 18 },
    { wch: 20 },
    { wch: 22 },
    { wch: 20 },
    { wch: 24 },
    { wch: 20 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, wsResumen, "Resumen");
  XLSX.utils.book_append_sheet(workbook, wsBalance, "Balance General");
  XLSX.utils.book_append_sheet(workbook, wsPyg, "Estado de Resultados (PyG)");
  XLSX.utils.book_append_sheet(workbook, wsMonthly, "Evolucion Mensual");

  XLSX.writeFile(workbook, `${buildFileBaseName(report)}.xlsx`, {
    bookType: "xlsx",
  });
}

export function exportAccountingToPdf(
  report: GetApiReportsAccounting200
): void {
  const { meta, summary, balanceSheet, incomeStatement } = report;
  const code = meta.baseBadge.code;
  const sym = meta.baseBadge.symbol;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const primaryColor: [number, number, number] = [15, 23, 42]; // slate-900
  const accentColor: [number, number, number] = [16, 185, 129]; // emerald-500

  // Header Banner
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 88, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(`Estados Financieros — Año ${meta.year}`, 40, 38);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const statusLabel = meta.isYearInProgress
    ? `Año en curso (acumulado a la fecha)`
    : `Año cerrado`;
  doc.text(
    `Período: ${formatIsoDateEs(meta.periodStart)} – ${formatIsoDateEs(meta.cutoffDate)}  |  ${statusLabel}`,
    40,
    56
  );
  doc.text(
    `Moneda base: ${code} (${meta.baseBadge.name})  |  Patrimonio: ${
      meta.heritageValuation === "legal" ? "Valor Legal" : "Valor Comercial"
    }`,
    40,
    72
  );

  // KPIs Summary Table
  autoTable(doc, {
    startY: 106,
    head: [["Indicador", "Valor", "Indicador", "Valor"]],
    body: [
      [
        "Activos Totales",
        formatMoney(sym, code, summary.totalAssetsBase),
        "Ingresos Operativos",
        formatMoney(sym, code, summary.totalIncomeBase),
      ],
      [
        "Pasivos Totales",
        formatMoney(sym, code, summary.totalLiabilitiesBase),
        "Gastos Operativos",
        formatMoney(sym, code, summary.totalOperatingExpensesBase),
      ],
      [
        "Patrimonio Neto",
        formatMoney(sym, code, summary.netWorthBase),
        "Utilidad Neta Integral",
        formatMoney(sym, code, summary.netIncomeBase),
      ],
      [
        "Endeudamiento",
        `${summary.debtToAssetRatio.toFixed(2)}%`,
        "Tasa de Ahorro",
        `${summary.savingsRate.toFixed(2)}%`,
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: accentColor, textColor: [15, 23, 42], fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 5 },
    columnStyles: {
      1: { halign: "right", fontStyle: "bold" },
      3: { halign: "right", fontStyle: "bold" },
    },
  });

  // Helper to get next Y safely
  const getLastY = () =>
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 120;

  // Section 1: Income Statement (P&G)
  let nextY = getLastY() + 22;
  doc.setTextColor(...primaryColor);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("1. Estado de Resultados (P&G)", 40, nextY);

  const pygBody: (string | number)[][] = [];

  for (const c of incomeStatement.incomeCategories) {
    pygBody.push([
      "Ingreso",
      c.name,
      formatMoney(sym, code, c.amountBase),
      `${c.participation.toFixed(1)}%`,
    ]);
  }
  pygBody.push([
    "TOTAL",
    "Total Ingresos Operativos",
    formatMoney(sym, code, incomeStatement.totalIncomeBase),
    "100.0%",
  ]);

  for (const c of incomeStatement.fixedExpenseCategories) {
    pygBody.push([
      "Gasto Fijo",
      c.name,
      formatMoney(sym, code, c.amountBase),
      `${c.participation.toFixed(1)}%`,
    ]);
  }
  for (const c of incomeStatement.variableExpenseCategories) {
    pygBody.push([
      "Gasto Variable",
      c.name,
      formatMoney(sym, code, c.amountBase),
      `${c.participation.toFixed(1)}%`,
    ]);
  }
  pygBody.push([
    "TOTAL",
    "Total Gastos Operativos",
    formatMoney(sym, code, incomeStatement.totalOperatingExpensesBase),
    "100.0%",
  ]);
  pygBody.push([
    "RESULTADO",
    "Utilidad Operativa",
    formatMoney(sym, code, incomeStatement.operatingIncomeBase),
    `${summary.savingsRate.toFixed(1)}%`,
  ]);
  pygBody.push([
    "Financiero",
    "Rendimientos Realizados de Inversión",
    formatMoney(sym, code, incomeStatement.realizedInvestmentReturnsBase),
    "-",
  ]);
  pygBody.push([
    "Financiero",
    "Valorización Neta de Inversiones",
    formatMoney(sym, code, incomeStatement.investmentValuationChangeBase),
    "-",
  ]);
  pygBody.push([
    "NETO",
    "Resultado Integral / Utilidad Neta",
    formatMoney(sym, code, incomeStatement.netIncomeBase),
    "-",
  ]);
  pygBody.push([
    "Capital",
    "Aportes Netos a Inversiones (Informativo)",
    formatMoney(sym, code, incomeStatement.netInvestmentContributionsBase),
    "-",
  ]);

  autoTable(doc, {
    startY: nextY + 8,
    head: [["Sección", "Concepto", `Monto (${code})`, "%"]],
    body: pygBody,
    theme: "striped",
    headStyles: { fillColor: primaryColor, fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 4.5 },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right", cellWidth: 52 },
    },
    didParseCell(data) {
      if (data.section === "body") {
        const rawRow = data.row.raw;
        const tag = Array.isArray(rawRow) ? String(rawRow[0] ?? "") : "";
        if (tag === "TOTAL" || tag === "RESULTADO" || tag === "NETO") {
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fillColor =
            tag === "NETO" ? [209, 250, 229] : [241, 245, 249];
        }
      }
    },
  });

  // Section 2: Balance Sheet
  nextY = getLastY() + 22;
  if (nextY > 680) {
    doc.addPage();
    nextY = 48;
  }
  doc.setTextColor(...primaryColor);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("2. Balance General (Situación Financiera)", 40, nextY);

  const balanceBody: (string | number)[][] = [];
  for (const acc of balanceSheet.currentAssets) {
    balanceBody.push([
      "Activo Corriente",
      `${acc.name} (${acc.accountType})`,
      acc.badgeCode,
      formatMoney(sym, code, acc.balanceBase),
    ]);
  }
  balanceBody.push([
    "SUBTOTAL",
    "Total Activos Corrientes",
    code,
    formatMoney(sym, code, balanceSheet.currentAssetsTotalBase),
  ]);

  for (const inv of balanceSheet.investments) {
    balanceBody.push([
      "Inversión",
      inv.name,
      inv.badgeCode,
      formatMoney(sym, code, inv.valuationBase),
    ]);
  }
  balanceBody.push([
    "SUBTOTAL",
    "Total Inversiones Financieras",
    code,
    formatMoney(sym, code, balanceSheet.investmentsTotalBase),
  ]);

  for (const h of balanceSheet.fixedAssets) {
    balanceBody.push([
      "Activo Fijo",
      h.name,
      h.badgeCode,
      formatMoney(sym, code, h.amountBase),
    ]);
  }
  balanceBody.push([
    "SUBTOTAL",
    "Total Activos Fijos",
    code,
    formatMoney(sym, code, balanceSheet.fixedAssetsTotalBase),
  ]);
  balanceBody.push([
    "TOTAL",
    "TOTAL ACTIVOS",
    code,
    formatMoney(sym, code, balanceSheet.totalAssetsBase),
  ]);

  for (const liab of balanceSheet.liabilities) {
    balanceBody.push([
      "Pasivo",
      `${liab.name} (${liab.accountType})`,
      liab.badgeCode,
      formatMoney(sym, code, liab.balanceBase),
    ]);
  }
  balanceBody.push([
    "TOTAL",
    "TOTAL PASIVOS",
    code,
    formatMoney(sym, code, balanceSheet.totalLiabilitiesBase),
  ]);
  balanceBody.push([
    "PATRIMONIO",
    "PATRIMONIO NETO (Activos - Pasivos)",
    code,
    formatMoney(sym, code, balanceSheet.netWorthBase),
  ]);

  autoTable(doc, {
    startY: nextY + 8,
    head: [["Sección", "Concepto / Cuenta", "Divisa", `Valor (${code})`]],
    body: balanceBody,
    theme: "striped",
    headStyles: { fillColor: primaryColor, fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 4.5 },
    columnStyles: {
      2: { halign: "center", cellWidth: 48 },
      3: { halign: "right" },
    },
    didParseCell(data) {
      if (data.section === "body") {
        const rawRow = data.row.raw;
        const tag = Array.isArray(rawRow) ? String(rawRow[0] ?? "") : "";
        if (tag === "SUBTOTAL" || tag === "TOTAL" || tag === "PATRIMONIO") {
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fillColor =
            tag === "PATRIMONIO" ? [209, 250, 229] : [241, 245, 249];
        }
      }
    },
  });

  // Section 3: Monthly Evolution
  nextY = getLastY() + 22;
  if (nextY > 650) {
    doc.addPage();
    nextY = 48;
  }
  doc.setTextColor(...primaryColor);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("3. Evolución Mensual del P&G", 40, nextY);

  autoTable(doc, {
    startY: nextY + 8,
    head: [
      [
        "Mes",
        "Ingresos",
        "G. Fijos",
        "G. Variables",
        "Total Gastos",
        "Resultado Op.",
        "Ahorro %",
      ],
    ],
    body: incomeStatement.monthlyBreakdown.map((m) => [
      m.label,
      formatMoney(sym, code, m.incomeBase),
      formatMoney(sym, code, m.fixedExpensesBase),
      formatMoney(sym, code, m.variableExpensesBase),
      formatMoney(sym, code, m.totalExpensesBase),
      formatMoney(sym, code, m.operatingResultBase),
      `${m.savingsRate.toFixed(1)}%`,
    ]),
    theme: "grid",
    headStyles: { fillColor: primaryColor, fontSize: 8 },
    styles: { fontSize: 7.8, cellPadding: 4 },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right", fontStyle: "bold" },
      6: { halign: "right" },
    },
  });

  // FX Note
  if (meta.fxRatesUsed.length > 0 || meta.missingFxBadges.length > 0) {
    let noteY = getLastY() + 18;
    if (noteY > 750) {
      doc.addPage();
      noteY = 48;
    }
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    const parts: string[] = [];
    if (meta.fxRatesUsed.length > 0) {
      const fxList = meta.fxRatesUsed
        .map(
          (f) =>
            `1 ${f.code} = ${f.rate} ${code}${f.isEstimated ? " (est.)" : ""}`
        )
        .join(" | ");
      parts.push(`Tasas FX al ${formatIsoDateEs(meta.fxAsOfDate)}: ${fxList}`);
    }
    if (meta.missingFxBadges.length > 0) {
      parts.push(
        `Divisas excluidas por falta de tasa FX: ${meta.missingFxBadges.join(", ")}`
      );
    }
    const splitNote = doc.splitTextToSize(parts.join("  —  "), pageWidth - 80);
    doc.text(splitNote, 40, noteY);
  }

  // Footer with page numbering
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Fiona · Estados Financieros ${meta.year} · Generado el ${formatIsoDateEs(
        new Date().toISOString().slice(0, 10)
      )}`,
      40,
      h - 22
    );
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - 92, h - 22);
  }

  doc.save(`${buildFileBaseName(report)}.pdf`);
}
