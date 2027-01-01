"use client";
import React, { memo, useMemo } from "react";
import { Controller, Control, UseFormHandleSubmit } from "react-hook-form";
import { useRouter } from "next/navigation";
import { MdArrowBack } from "react-icons/md";
import {
  Bar,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { GetApiReportsAccounting200 } from "@@@/domain/models/getApiReportsAccounting200";
import type { GetApiReportsAccountingHeritageValuation } from "@@@/domain/models/getApiReportsAccountingHeritageValuation";
import useComponents from "@/share/components";
import { getCurrencyFormatter } from "@/share/helpers";
import { formatIsoDateEs } from "@/share/helpers/accountingExport";
import type {
  AccountingCurrencyOption,
  AccountingTab,
} from "../model/accounting.models";

const CURRENT_YEAR = new Date().getFullYear();

export interface AccountingViewProps {
  report: GetApiReportsAccounting200;
  year: number;
  handleChangeYear: (val: number) => void;
  heritageValuation: GetApiReportsAccountingHeritageValuation;
  setHeritageValuation: (val: GetApiReportsAccountingHeritageValuation) => void;
  activeTab: AccountingTab;
  setActiveTab: (tab: AccountingTab) => void;
  currencyOptions: AccountingCurrencyOption[];
  control: Control<{ badgeId: AccountingCurrencyOption | null }>;
  handleSubmit: UseFormHandleSubmit<{
    badgeId: AccountingCurrencyOption | null;
  }>;
  handleSubmitBadge: (data: { badgeId: AccountingCurrencyOption | null }) => void;
  handleExportXlsx: () => void;
  handleExportPdf: () => void;
}

const Accounting = memo(function Accounting(props: AccountingViewProps) {
  const {
    report,
    year,
    handleChangeYear,
    heritageValuation,
    setHeritageValuation,
    activeTab,
    setActiveTab,
    currencyOptions,
    control,
    handleSubmit,
    handleSubmitBadge,
    handleExportXlsx,
    handleExportPdf,
  } = props;

  const { Typography, AutoComplete, FormControl, SlideStepper } =
    useComponents();
  const router = useRouter();

  const { meta, summary, balanceSheet, incomeStatement } = report;
  const code = meta.baseBadge.code;
  const sym = meta.baseBadge.symbol ?? "";

  const fmt = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) return "Sin tasa FX";
    return `${sym}${getCurrencyFormatter(code, amount)}`;
  };

  const assetMixData = useMemo(
    () =>
      [
        {
          name: "Liquidez / Cuentas",
          value: Math.max(0, balanceSheet.currentAssetsTotalBase),
          color: "#3B82F6",
        },
        {
          name: "Inversiones",
          value: Math.max(0, balanceSheet.investmentsTotalBase),
          color: "#10B981",
        },
        {
          name: "Activos Fijos",
          value: Math.max(0, balanceSheet.fixedAssetsTotalBase),
          color: "#8B5CF6",
        },
      ].filter((d) => d.value > 0),
    [
      balanceSheet.currentAssetsTotalBase,
      balanceSheet.investmentsTotalBase,
      balanceSheet.fixedAssetsTotalBase,
    ]
  );

  const hasFxNotice =
    meta.hasEstimatedRates || meta.missingFxBadges.length > 0;

  return (
    <div className="space-y-wf-gutter pb-wf-xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-wf-md mb-wf-md">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex-shrink-0 w-10 h-10 mt-1 rounded-full bg-wf-surface-container flex items-center justify-center text-wf-primary hover:bg-wf-primary hover:text-wf-on-primary transition-all active:scale-[0.95] cursor-pointer"
            title="Volver"
          >
            <MdArrowBack className="text-[20px]" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Typography className="text-wf-primary font-wf-headline-lg font-bold">
                Estados Financieros (Balance y P&amp;G)
              </Typography>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  meta.isYearInProgress
                    ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                    : "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                }`}
              >
                {meta.isYearInProgress
                  ? `Año en curso · Corte al ${formatIsoDateEs(meta.cutoffDate)}`
                  : `Año cerrado · Al ${formatIsoDateEs(meta.cutoffDate)}`}
              </span>
            </div>
            <Typography className="text-wf-on-surface-variant font-wf-body-regular mt-1">
              Balance General y Estado de Resultados consolidado en {code} (
              {formatIsoDateEs(meta.periodStart)} –{" "}
              {formatIsoDateEs(meta.cutoffDate)}).
            </Typography>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportXlsx}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              table_view
            </span>
            Exportar Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              picture_as_pdf
            </span>
            Exportar PDF (.pdf)
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-md shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50">
        <div className="flex flex-wrap items-center justify-between gap-wf-md">
          <div className="flex flex-wrap items-center gap-wf-md">
            <div className="flex items-center gap-wf-sm bg-wf-surface-container-low/50 px-wf-md py-wf-xs rounded-full border border-white/30">
              <span className="text-[10px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                Año
              </span>
              <SlideStepper
                value={year}
                min={2018}
                max={CURRENT_YEAR + 1}
                onChange={(val: number) => handleChangeYear(val)}
                type="year"
                decreaseAriaLabel="Año anterior"
                increaseAriaLabel="Año siguiente"
              />
            </div>

            <div className="inline-flex items-center gap-1 bg-slate-950/70 p-1 rounded-full border border-slate-800">
              <button
                type="button"
                onClick={() => setHeritageValuation("comercial")}
                className={`px-3 py-1 rounded-full font-mono text-[11px] uppercase font-bold tracking-wider transition-colors cursor-pointer ${
                  heritageValuation === "comercial"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Patrimonio Comercial
              </button>
              <button
                type="button"
                onClick={() => setHeritageValuation("legal")}
                className={`px-3 py-1 rounded-full font-mono text-[11px] uppercase font-bold tracking-wider transition-colors cursor-pointer ${
                  heritageValuation === "legal"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Patrimonio Legal
              </button>
            </div>
          </div>

          <div className="w-full md:w-64">
            <form onSubmit={handleSubmit(handleSubmitBadge)}>
              <Controller
                name="badgeId"
                control={control}
                render={({ field: { onChange, value }, fieldState }) => (
                  <FormControl
                    fieldState={fieldState}
                    withLabel={false}
                    withOutHeight={true}
                  >
                    <AutoComplete
                      placeholder="Divisa de presentación..."
                      id="accounting-badgeId"
                      instanceId="accounting-badge-select"
                      handleOnChange={(
                        selected: AccountingCurrencyOption | null
                      ) => {
                        onChange(selected);
                        handleSubmitBadge({ badgeId: selected });
                      }}
                      options={currencyOptions}
                      value={value}
                    />
                  </FormControl>
                )}
              />
            </form>
          </div>
        </div>
      </div>

      {/* FX Notice Banner */}
      {hasFxNotice && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-3">
          <span className="material-symbols-outlined text-amber-600 text-[20px] mt-0.5">
            currency_exchange
          </span>
          <div className="text-xs text-amber-900 space-y-1">
            {meta.hasEstimatedRates && (
              <p>
                Algunos saldos o movimientos en otra divisa usaron la tasa FX
                más cercana disponible al{" "}
                <strong>{formatIsoDateEs(meta.fxAsOfDate)}</strong> (estimada).
              </p>
            )}
            {meta.missingFxBadges.length > 0 && (
              <p>
                No se encontró tasa FX para:{" "}
                <strong>{meta.missingFxBadges.join(", ")}</strong>. Esos valores
                no se sumaron al consolidado en {code}.
              </p>
            )}
          </div>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-wf-md">
        <div className="bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-lg shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50">
          <span className="text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold block">
            Patrimonio Neto
          </span>
          <span
            className={`text-2xl font-bold block mt-1 ${
              summary.netWorthBase >= 0 ? "text-wf-primary" : "text-rose-600"
            }`}
          >
            {fmt(summary.netWorthBase)}
          </span>
          <span className="text-xs text-wf-on-surface-variant block mt-1">
            Activos: {fmt(summary.totalAssetsBase)} · Pasivos:{" "}
            {fmt(summary.totalLiabilitiesBase)}
          </span>
        </div>

        <div className="bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-lg shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50">
          <span className="text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold block">
            Utilidad Neta Integral
          </span>
          <span
            className={`text-2xl font-bold block mt-1 ${
              summary.netIncomeBase >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {fmt(summary.netIncomeBase)}
          </span>
          <span className="text-xs text-wf-on-surface-variant block mt-1">
            Operativa: {fmt(summary.operatingIncomeBase)}
          </span>
        </div>

        <div className="bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-lg shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50">
          <span className="text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold block">
            Ingresos Operativos
          </span>
          <span className="text-2xl font-bold text-emerald-600 block mt-1">
            {fmt(summary.totalIncomeBase)}
          </span>
          <span className="text-xs text-wf-on-surface-variant block mt-1">
            Tasa de ahorro: <strong>{summary.savingsRate.toFixed(1)}%</strong>
          </span>
        </div>

        <div className="bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-lg shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50">
          <span className="text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold block">
            Gastos Operativos
          </span>
          <span className="text-2xl font-bold text-rose-600 block mt-1">
            {fmt(summary.totalOperatingExpensesBase)}
          </span>
          <span className="text-xs text-wf-on-surface-variant block mt-1">
            Liquidez: {fmt(summary.liquidityBase)}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex bg-slate-950/70 p-1 rounded-full border border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab("pyg")}
          className={`px-4 py-1.5 rounded-full text-xs uppercase font-bold tracking-wider transition-colors cursor-pointer ${
            activeTab === "pyg"
              ? "bg-emerald-500 text-slate-950"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          Estado de Resultados (P&amp;G)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("balance")}
          className={`px-4 py-1.5 rounded-full text-xs uppercase font-bold tracking-wider transition-colors cursor-pointer ${
            activeTab === "balance"
              ? "bg-emerald-500 text-slate-950"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          Balance General
        </button>
      </div>

      {/* Tab Content: P&G */}
      {activeTab === "pyg" && (
        <div className="space-y-wf-gutter">
          {/* Monthly Evolution Chart */}
          <div className="bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50">
            <div className="mb-4">
              <Typography className="font-bold text-wf-primary text-lg">
                Evolución Mensual (Ingresos vs Gastos y Resultado Operativo)
              </Typography>
              <Typography className="text-xs text-wf-on-surface-variant">
                Excluye transferencias internas y aportes/retiros de capital a
                inversiones.
              </Typography>
            </div>
            <div className="h-[290px] w-full min-w-0">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={0}
                debounce={50}
              >
                <ComposedChart data={incomeStatement.monthlyBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} width={72} />
                  <Tooltip
                    formatter={(val: unknown) => [fmt(Number(val)), ""]}
                  />
                  <Legend />
                  <Bar
                    dataKey="incomeBase"
                    name="Ingresos"
                    fill="#10B981"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="totalExpensesBase"
                    name="Gastos"
                    fill="#F43F5E"
                    radius={[4, 4, 0, 0]}
                  />
                  <Line
                    type="monotone"
                    dataKey="operatingResultBase"
                    name="Resultado Op."
                    stroke="#3B82F6"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Structured P&G Table */}
          <div className="bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50 space-y-4">
            <Typography className="font-bold text-wf-primary text-lg">
              Estado de Resultados Detallado
            </Typography>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-wf-surface-variant/20">
                    <th className="py-2.5 text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Concepto / Categoría
                    </th>
                    <th className="py-2.5 text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold hidden md:table-cell">
                      Grupo
                    </th>
                    <th className="py-2.5 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Monto ({code})
                    </th>
                    <th className="py-2.5 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold w-24">
                      %
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-wf-surface-variant/10">
                  {/* Ingresos */}
                  <tr className="bg-emerald-500/5 font-bold text-emerald-700">
                    <td className="py-2.5 px-2" colSpan={2}>
                      Ingresos Operativos
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {fmt(incomeStatement.totalIncomeBase)}
                    </td>
                    <td className="py-2.5 px-2 text-right">100.0%</td>
                  </tr>
                  {incomeStatement.incomeCategories.map((c) => (
                    <tr key={`inc-${c.id}`}>
                      <td className="py-2 pl-6">{c.name}</td>
                      <td className="py-2 text-wf-on-surface-variant hidden md:table-cell">
                        {c.groupName}
                      </td>
                      <td className="py-2 text-right font-mono">
                        {fmt(c.amountBase)}
                      </td>
                      <td className="py-2 text-right font-mono text-xs">
                        {c.participation.toFixed(1)}%
                      </td>
                    </tr>
                  ))}

                  {/* Gastos Fijos */}
                  <tr className="bg-blue-500/5 font-bold text-blue-700">
                    <td className="py-2.5 px-2" colSpan={2}>
                      Gastos Fijos
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {fmt(incomeStatement.totalFixedExpensesBase)}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {incomeStatement.totalOperatingExpensesBase > 0
                        ? `${(
                            (incomeStatement.totalFixedExpensesBase /
                              incomeStatement.totalOperatingExpensesBase) *
                            100
                          ).toFixed(1)}%`
                        : "0.0%"}
                    </td>
                  </tr>
                  {incomeStatement.fixedExpenseCategories.map((c) => (
                    <tr key={`fix-${c.id}`}>
                      <td className="py-2 pl-6">{c.name}</td>
                      <td className="py-2 text-wf-on-surface-variant hidden md:table-cell">
                        {c.groupName}
                      </td>
                      <td className="py-2 text-right font-mono">
                        {fmt(c.amountBase)}
                      </td>
                      <td className="py-2 text-right font-mono text-xs">
                        {c.participation.toFixed(1)}%
                      </td>
                    </tr>
                  ))}

                  {/* Gastos Variables */}
                  <tr className="bg-amber-500/5 font-bold text-amber-700">
                    <td className="py-2.5 px-2" colSpan={2}>
                      Gastos Variables / Personales
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {fmt(incomeStatement.totalVariableExpensesBase)}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {incomeStatement.totalOperatingExpensesBase > 0
                        ? `${(
                            (incomeStatement.totalVariableExpensesBase /
                              incomeStatement.totalOperatingExpensesBase) *
                            100
                          ).toFixed(1)}%`
                        : "0.0%"}
                    </td>
                  </tr>
                  {incomeStatement.variableExpenseCategories.map((c) => (
                    <tr key={`var-${c.id}`}>
                      <td className="py-2 pl-6">{c.name}</td>
                      <td className="py-2 text-wf-on-surface-variant hidden md:table-cell">
                        {c.groupName}
                      </td>
                      <td className="py-2 text-right font-mono">
                        {fmt(c.amountBase)}
                      </td>
                      <td className="py-2 text-right font-mono text-xs">
                        {c.participation.toFixed(1)}%
                      </td>
                    </tr>
                  ))}

                  {/* Subtotals */}
                  <tr className="bg-slate-500/10 font-bold text-wf-primary">
                    <td className="py-2.5 px-2" colSpan={2}>
                      Total Gastos Operativos
                    </td>
                    <td className="py-2.5 px-2 text-right text-rose-600">
                      {fmt(incomeStatement.totalOperatingExpensesBase)}
                    </td>
                    <td className="py-2.5 px-2 text-right">100.0%</td>
                  </tr>
                  <tr className="bg-slate-500/15 font-bold text-wf-primary">
                    <td className="py-3 px-2" colSpan={2}>
                      Utilidad Operativa (Ingresos - Gastos)
                    </td>
                    <td
                      className={`py-3 px-2 text-right ${
                        incomeStatement.operatingIncomeBase >= 0
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {fmt(incomeStatement.operatingIncomeBase)}
                    </td>
                    <td className="py-3 px-2 text-right">
                      {summary.savingsRate.toFixed(1)}%
                    </td>
                  </tr>

                  {/* Financial / Investment items */}
                  <tr>
                    <td className="py-2 pl-6">
                      Rendimientos / Dividendos Realizados
                    </td>
                    <td className="py-2 text-wf-on-surface-variant hidden md:table-cell">
                      Resultado Financiero
                    </td>
                    <td className="py-2 text-right font-mono">
                      {fmt(incomeStatement.realizedInvestmentReturnsBase)}
                    </td>
                    <td className="py-2 text-right text-xs">—</td>
                  </tr>
                  <tr>
                    <td className="py-2 pl-6">
                      Valorización Neta de Inversiones del Período
                    </td>
                    <td className="py-2 text-wf-on-surface-variant hidden md:table-cell">
                      Resultado Financiero
                    </td>
                    <td className="py-2 text-right font-mono">
                      {fmt(incomeStatement.investmentValuationChangeBase)}
                    </td>
                    <td className="py-2 text-right text-xs">—</td>
                  </tr>
                  <tr className="bg-emerald-500/15 font-bold text-base">
                    <td className="py-3.5 px-2 text-wf-primary" colSpan={2}>
                      Resultado Integral / Utilidad Neta Total
                    </td>
                    <td
                      className={`py-3.5 px-2 text-right ${
                        incomeStatement.netIncomeBase >= 0
                          ? "text-emerald-700"
                          : "text-rose-600"
                      }`}
                    >
                      {fmt(incomeStatement.netIncomeBase)}
                    </td>
                    <td className="py-3.5 px-2 text-right">—</td>
                  </tr>
                  <tr className="text-wf-on-surface-variant italic">
                    <td className="py-2.5 pl-6">
                      Aportes Netos a Inversiones (Informativo — flujo de
                      capital)
                    </td>
                    <td className="py-2.5 hidden md:table-cell">No operativo</td>
                    <td className="py-2.5 text-right font-mono">
                      {fmt(incomeStatement.netInvestmentContributionsBase)}
                    </td>
                    <td className="py-2.5 text-right text-xs">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Monthly Table */}
          <div className="bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50 space-y-3">
            <Typography className="font-bold text-wf-primary text-lg">
              Resumen Mes a Mes
            </Typography>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-wf-surface-variant/20">
                    <th className="py-2 text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Mes
                    </th>
                    <th className="py-2 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Ingresos
                    </th>
                    <th className="py-2 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold hidden sm:table-cell">
                      G. Fijos
                    </th>
                    <th className="py-2 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold hidden sm:table-cell">
                      G. Variables
                    </th>
                    <th className="py-2 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Total Gastos
                    </th>
                    <th className="py-2 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Resultado Op.
                    </th>
                    <th className="py-2 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Ahorro
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-wf-surface-variant/10 font-mono text-xs md:text-sm">
                  {incomeStatement.monthlyBreakdown.map((m) => (
                    <tr key={m.month}>
                      <td className="py-2.5 font-sans font-semibold text-wf-primary">
                        {m.label}
                      </td>
                      <td className="py-2.5 text-right text-emerald-600">
                        {fmt(m.incomeBase)}
                      </td>
                      <td className="py-2.5 text-right hidden sm:table-cell">
                        {fmt(m.fixedExpensesBase)}
                      </td>
                      <td className="py-2.5 text-right hidden sm:table-cell">
                        {fmt(m.variableExpensesBase)}
                      </td>
                      <td className="py-2.5 text-right text-rose-600">
                        {fmt(m.totalExpensesBase)}
                      </td>
                      <td
                        className={`py-2.5 text-right font-bold ${
                          m.operatingResultBase >= 0
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {fmt(m.operatingResultBase)}
                      </td>
                      <td className="py-2.5 text-right">
                        {m.savingsRate.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Balance General */}
      {activeTab === "balance" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-wf-gutter">
          {/* Assets Chart + Health Ratios */}
          <div className="lg:col-span-5 bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50 flex flex-col justify-between">
            <div>
              <Typography className="font-bold text-wf-primary text-lg">
                Composición de Activos
              </Typography>
              <Typography className="text-xs text-wf-on-surface-variant">
                Distribución consolidada al {formatIsoDateEs(meta.cutoffDate)}.
              </Typography>
            </div>

            <div className="h-[240px] w-full min-w-0 my-3">
              {assetMixData.length > 0 ? (
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                  minWidth={0}
                  minHeight={0}
                  debounce={50}
                >
                  <PieChart>
                    <Pie
                      data={assetMixData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {assetMixData.map((entry, idx) => (
                        <Cell key={`asset-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [fmt(Number(val)), ""]}
                    />
                    <Legend verticalAlign="bottom" height={32} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-wf-on-surface-variant/60 text-xs italic">
                  Sin activos registrados al corte
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-wf-surface-variant/20 text-xs">
              <div className="p-3 rounded-xl bg-wf-surface-container-lowest/40">
                <span className="text-wf-on-surface-variant block">
                  Endeudamiento
                </span>
                <span className="text-lg font-bold text-wf-primary">
                  {summary.debtToAssetRatio.toFixed(1)}%
                </span>
              </div>
              <div className="p-3 rounded-xl bg-wf-surface-container-lowest/40">
                <span className="text-wf-on-surface-variant block">
                  Liquidez
                </span>
                <span className="text-lg font-bold text-blue-600">
                  {fmt(summary.liquidityBase)}
                </span>
              </div>
            </div>
          </div>

          {/* Balance Sheet Tables */}
          <div className="lg:col-span-7 bg-wf-on-primary backdrop-blur-md rounded-2xl p-4 xl:p-wf-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50 space-y-5">
            <div>
              <Typography className="font-bold text-wf-primary text-lg">
                Balance General (Activos, Pasivos y Patrimonio Neto)
              </Typography>
              <Typography className="text-xs text-wf-on-surface-variant">
                Identidad contable: Activos = Pasivos + Patrimonio Neto.
              </Typography>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-wf-surface-variant/20">
                    <th className="py-2 text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Concepto / Cuenta
                    </th>
                    <th className="py-2 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold hidden sm:table-cell">
                      Original
                    </th>
                    <th className="py-2 text-right text-[11px] font-wf-label-caps text-wf-surface-tint uppercase font-bold">
                      Consolidado ({code})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-wf-surface-variant/10">
                  {/* Activos Corrientes */}
                  <tr className="bg-blue-500/5 font-bold text-blue-700">
                    <td className="py-2.5 px-2" colSpan={2}>
                      Activos Corrientes (Cuentas y Efectivo)
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {fmt(balanceSheet.currentAssetsTotalBase)}
                    </td>
                  </tr>
                  {balanceSheet.currentAssets.map((a) => (
                    <tr key={`ca-${a.id}`}>
                      <td className="py-2 pl-5">
                        <span className="font-medium text-wf-primary">
                          {a.name}
                        </span>
                        <span className="text-[11px] text-wf-on-surface-variant block">
                          {a.accountType}
                          {a.isEstimated ? " · FX est." : ""}
                        </span>
                      </td>
                      <td className="py-2 text-right font-mono text-xs hidden sm:table-cell">
                        {a.badgeSymbol ?? ""}
                        {getCurrencyFormatter(a.badgeCode, a.originalBalance)}{" "}
                        {a.badgeCode}
                      </td>
                      <td className="py-2 text-right font-mono">
                        {fmt(a.balanceBase)}
                      </td>
                    </tr>
                  ))}

                  {/* Inversiones */}
                  <tr className="bg-emerald-500/5 font-bold text-emerald-700">
                    <td className="py-2.5 px-2" colSpan={2}>
                      Inversiones Financieras
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {fmt(balanceSheet.investmentsTotalBase)}
                    </td>
                  </tr>
                  {balanceSheet.investments.map((inv) => (
                    <tr key={`inv-${inv.id}`}>
                      <td className="py-2 pl-5">
                        <span className="font-medium text-wf-primary">
                          {inv.name}
                        </span>
                        <span className="text-[11px] text-wf-on-surface-variant block">
                          {inv.valuationDate
                            ? `Valorada al ${formatIsoDateEs(inv.valuationDate)}`
                            : "Valor base"}
                          {inv.isEstimated ? " · FX est." : ""}
                        </span>
                      </td>
                      <td className="py-2 text-right font-mono text-xs hidden sm:table-cell">
                        {inv.badgeSymbol ?? ""}
                        {getCurrencyFormatter(
                          inv.badgeCode,
                          inv.valuationOriginal
                        )}{" "}
                        {inv.badgeCode}
                      </td>
                      <td className="py-2 text-right font-mono">
                        {fmt(inv.valuationBase)}
                      </td>
                    </tr>
                  ))}

                  {/* Activos Fijos */}
                  <tr className="bg-purple-500/5 font-bold text-purple-700">
                    <td className="py-2.5 px-2" colSpan={2}>
                      Activos Fijos / Patrimonio (
                      {meta.heritageValuation === "legal"
                        ? "Legal"
                        : "Comercial"}
                      )
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {fmt(balanceSheet.fixedAssetsTotalBase)}
                    </td>
                  </tr>
                  {balanceSheet.fixedAssets.map((h) => (
                    <tr key={`fa-${h.id}`}>
                      <td className="py-2 pl-5">
                        <span className="font-medium text-wf-primary">
                          {h.name}
                        </span>
                        {h.isEstimated && (
                          <span className="text-[11px] text-amber-600 block">
                            FX est.
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-right font-mono text-xs hidden sm:table-cell">
                        {h.badgeSymbol ?? ""}
                        {getCurrencyFormatter(
                          h.badgeCode,
                          h.selectedAmountOriginal
                        )}{" "}
                        {h.badgeCode}
                      </td>
                      <td className="py-2 text-right font-mono">
                        {fmt(h.amountBase)}
                      </td>
                    </tr>
                  ))}

                  <tr className="bg-slate-500/10 font-bold text-wf-primary">
                    <td className="py-3 px-2" colSpan={2}>
                      TOTAL ACTIVOS
                    </td>
                    <td className="py-3 px-2 text-right">
                      {fmt(balanceSheet.totalAssetsBase)}
                    </td>
                  </tr>

                  {/* Pasivos */}
                  <tr className="bg-rose-500/5 font-bold text-rose-700">
                    <td className="py-2.5 px-2" colSpan={2}>
                      Pasivos (Deudas y Saldos Negativos)
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {fmt(balanceSheet.totalLiabilitiesBase)}
                    </td>
                  </tr>
                  {balanceSheet.liabilities.map((l) => (
                    <tr key={`liab-${l.id}`}>
                      <td className="py-2 pl-5">
                        <span className="font-medium text-wf-primary">
                          {l.name}
                        </span>
                        <span className="text-[11px] text-wf-on-surface-variant block">
                          {l.accountType}
                          {l.isEstimated ? " · FX est." : ""}
                        </span>
                      </td>
                      <td className="py-2 text-right font-mono text-xs hidden sm:table-cell">
                        {l.badgeSymbol ?? ""}
                        {getCurrencyFormatter(l.badgeCode, l.originalBalance)}{" "}
                        {l.badgeCode}
                      </td>
                      <td className="py-2 text-right font-mono text-rose-600">
                        {fmt(l.balanceBase)}
                      </td>
                    </tr>
                  ))}
                  {balanceSheet.liabilities.length === 0 && (
                    <tr>
                      <td
                        className="py-2.5 pl-5 text-xs italic text-wf-on-surface-variant"
                        colSpan={3}
                      >
                        Sin pasivos registrados al corte.
                      </td>
                    </tr>
                  )}

                  {/* Patrimonio Neto */}
                  <tr className="bg-emerald-500/15 font-bold text-base">
                    <td className="py-3.5 px-2 text-wf-primary" colSpan={2}>
                      PATRIMONIO NETO (Activos − Pasivos)
                    </td>
                    <td
                      className={`py-3.5 px-2 text-right ${
                        balanceSheet.netWorthBase >= 0
                          ? "text-emerald-700"
                          : "text-rose-600"
                      }`}
                    >
                      {fmt(balanceSheet.netWorthBase)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

Accounting.displayName = "Accounting";
export default Accounting;
