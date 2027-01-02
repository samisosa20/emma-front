"use client";
import { useMemo } from "react";
import Link from "next/link";

import useComponents from "@/share/components";
import CurrencyBadgeFlag from "@/app/(private)/components/CurrencyBadgeFlag";
import MobileCardSlider from "@/app/(private)/components/MobileCardSlider";
import { getCurrencyFormatter } from "@/share/helpers";
import type {
  GetApiBudgetsConsolidated200,
  GetApiBudgetsConsolidated200ConsolidatedItem,
  GetApiBudgetsConsolidated200IsolatedItem,
} from "@@@/domain/models";
import type { EditingFxBadge } from "../model/budgets.models";

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  ok: {
    label: "En rango",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  warning: {
    label: "Cerca del límite",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  within_fx_tolerance: {
    label: "Dentro tolerancia FX",
    className: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  },
  exceeded: {
    label: "Excedido",
    className: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
};

const FX_RATE_LABEL: Record<string, string> = {
  historical: "Tasa histórica bloqueada",
  locked: "Tasa bloqueada",
  estimated: "Tasa estimada",
};

interface BudgetsProps {
  data?: GetApiBudgetsConsolidated200;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  periodMode: "monthly" | "yearly";
  setPeriodMode: (mode: "monthly" | "yearly") => void;
  year: number;
  setYear: (year: number) => void;
  availableYears: number[];
  month: number;
  setMonth: (month: number) => void;
  expandedKey: string | null;
  toggleExpand: (key: string) => void;
  search: string;
  setSearch: (val: string) => void;
  isSyncingFx: boolean;
  onAutoSyncFx: () => void;
  editingFxBadge: EditingFxBadge | null;
  manualRateInput: string;
  setManualRateInput: (val: string) => void;
  isFetchingFxRate: boolean;
  onOpenFxModal: (item: EditingFxBadge) => void;
  onCloseFxModal: () => void;
  onFetchAutoRateForModal: () => void;
  onSaveManualFx: () => void;
}

export default function Budgets(props: BudgetsProps) {
  const {
    data,
    isLoading,
    isError,
    onRetry,
    periodMode,
    setPeriodMode,
    year,
    setYear,
    availableYears,
    month,
    setMonth,
    expandedKey,
    toggleExpand,
    search,
    setSearch,
    isSyncingFx,
    onAutoSyncFx,
    editingFxBadge,
    manualRateInput,
    setManualRateInput,
    isFetchingFxRate,
    onOpenFxModal,
    onCloseFxModal,
    onFetchAutoRateForModal,
    onSaveManualFx,
  } = props;
  const { Typography, CategoryIcon, Loading, SlideStepper, Modal } = useComponents();

  const sortedYearsAsc = useMemo(
    () => [...availableYears].sort((a, b) => a - b),
    [availableYears],
  );
  const yearIndex = Math.max(0, sortedYearsAsc.indexOf(year));

  const baseCode = data?.baseBadge?.code ?? "USD";
  const summary = data?.summary;
  const fxMeta = data?.fxMetadata;

  const plannedExpenses = summary?.totalPlannedExpensesBase ?? 0;
  const spentExpenses = summary?.totalSpentExpensesBase ?? 0;
  const plannedIncomes = summary?.totalPlannedIncomesBase ?? 0;
  const earnedIncomes = summary?.totalEarnedIncomesBase ?? 0;
  const netPlanned = summary?.netPlannedBase ?? plannedIncomes - plannedExpenses;
  const netActual = summary?.netActualBase ?? earnedIncomes - spentExpenses;
  const incomeExecutionPct =
    plannedIncomes > 0 ? (earnedIncomes / plannedIncomes) * 100 : 0;
  const expenseExecutionPct = summary?.expenseExecutionPct ?? 0;
  const plannedCoveragePct =
    plannedIncomes > 0 ? (plannedExpenses / plannedIncomes) * 100 : 0;
  const actualCoveragePct =
    earnedIncomes > 0 ? (spentExpenses / earnedIncomes) * 100 : 0;

  const filteredConsolidated = useMemo(() => {
    const list = data?.consolidated ?? [];
    const filtered = !search.trim()
      ? [...list]
      : list.filter((item) =>
          item.category?.name?.toLowerCase().includes(search.toLowerCase().trim()),
        );
    return filtered.sort(
      (a, b) => (a.type === "income" ? 0 : 1) - (b.type === "income" ? 0 : 1),
    );
  }, [data?.consolidated, search]);

  const filteredIsolated = useMemo(() => {
    const list = data?.isolated ?? [];
    if (!search.trim()) return list;
    const q = search.toLowerCase().trim();
    return list.filter((item) => item.category?.name?.toLowerCase().includes(q));
  }, [data?.isolated, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-emerald-400 font-bold text-2xl sm:text-3xl tracking-tight">
            Presupuestos {periodMode === "monthly" ? `${MONTH_NAMES[month - 1]} ${year}` : year}
          </h1>
          <Typography className="text-slate-400 text-sm">
            Consolidado en divisa base ({baseCode}) conservando trazabilidad y snapshots FX.
          </Typography>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            href="/budgets/create"
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl font-mono text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Crear Presupuesto
          </Link>
        </div>
      </div>

      {/* Controls bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl bg-slate-900/60 border border-slate-800/80 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode switch */}
          <div className="inline-flex bg-slate-950/70 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setPeriodMode("monthly")}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold transition-colors ${
                periodMode === "monthly"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Mensual
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode("yearly")}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold transition-colors ${
                periodMode === "yearly"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Anual
            </button>
          </div>

          {/* Year SlideStepper */}
          <div className="flex items-center gap-2 bg-slate-950/70 px-3.5 py-1.5 rounded-full border border-slate-800">
            <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold tracking-wider">
              Año
            </span>
            <SlideStepper
              value={yearIndex}
              min={0}
              max={Math.max(sortedYearsAsc.length - 1, 0)}
              onChange={(idx) => {
                const next = sortedYearsAsc[idx];
                if (next !== undefined) setYear(next);
              }}
              type="year"
              formatValue={(idx) => String(sortedYearsAsc[idx] ?? year)}
              decreaseAriaLabel="Año anterior"
              increaseAriaLabel="Año siguiente"
            />
          </div>

          {/* Month SlideStepper */}
          {periodMode === "monthly" && (
            <div className="flex items-center gap-2 bg-slate-950/70 px-3.5 py-1.5 rounded-full border border-slate-800">
              <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold tracking-wider">
                Mes
              </span>
              <SlideStepper
                value={month - 1}
                min={0}
                max={11}
                onChange={(val) => setMonth(val + 1)}
                type="month"
                formatValue={(val) => MONTH_NAMES[val]}
                decreaseAriaLabel="Mes anterior"
                increaseAriaLabel="Mes siguiente"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {fxMeta && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-mono ${
                fxMeta.isClosedPeriod
                  ? "border-slate-700 bg-slate-800/80 text-slate-300"
                  : fxMeta.rateType === "estimated"
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              }`}
              title={`Fecha de corte: ${fxMeta.asOfDate ? fxMeta.asOfDate.slice(0, 10) : "N/A"}`}
            >
              <span className="material-symbols-outlined text-[14px]">
                {fxMeta.isClosedPeriod ? "lock" : "currency_exchange"}
              </span>
              {FX_RATE_LABEL[fxMeta.rateType ?? "locked"] ?? "Tasa FX"}
              {fxMeta.asOfDate ? ` · ${fxMeta.asOfDate.slice(0, 10)}` : ""}
            </span>
          )}

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar categoría..."
            aria-label="Buscar categoría"
            className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-emerald-500/50 w-full sm:w-48"
          />
        </div>
      </div>

      {/* Missing FX warning */}
      {fxMeta?.missingFxBadges && fxMeta.missingFxBadges.length > 0 && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-lg text-rose-400 shrink-0 leading-none">
              warning
            </span>
            <span className="leading-snug">
              Falta tasa de cambio hacia <strong>{baseCode}</strong> para:{" "}
              <strong>{fxMeta.missingFxBadges.join(", ")}</strong>. Algunos montos no se incluyeron en el consolidado para evitar conversiones inexactas.
            </span>
          </div>
          <button
            type="button"
            onClick={onAutoSyncFx}
            disabled={isSyncingFx}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-mono font-bold text-[11px] uppercase tracking-wider px-3.5 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]">
              {isSyncingFx ? "sync" : "auto_fix_high"}
            </span>
            {isSyncingFx ? "Configurando..." : "Configurar automáticamente"}
          </button>
        </div>
      )}

      {/* Loading / Error */}
      {isLoading && <Loading />}
      {isError && !isLoading && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center space-y-3">
          <Typography className="text-rose-200 text-sm">
            No se pudo cargar el presupuesto consolidado.
          </Typography>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-mono font-bold uppercase"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Summary Cards */}
      {!isLoading && !isError && summary && (
        <>
          <MobileCardSlider
            gridClassName="sm:pb-0 sm:grid sm:grid-cols-3 sm:gap-4"
            dotsHideClassName="sm:hidden"
          >
            {/* Card 1: Ingresos */}
            <div className="min-w-[82%] shrink-0 snap-center sm:min-w-0 bg-slate-900/60 rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Ingresos ({baseCode})
                </span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono text-emerald-300">
                  {incomeExecutionPct.toFixed(1)}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Planificado
                  </span>
                  <p className="mt-0.5 font-mono text-lg font-bold text-slate-100 truncate">
                    {getCurrencyFormatter(baseCode, plannedIncomes)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Ejecutado
                  </span>
                  <p className="mt-0.5 font-mono text-lg font-bold text-emerald-400 truncate">
                    {getCurrencyFormatter(baseCode, earnedIncomes)}
                  </p>
                </div>
              </div>

              <div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 bg-emerald-500"
                    style={{
                      width: `${Math.min(Math.max(incomeExecutionPct, 0), 100)}%`,
                    }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Solo presupuestos consolidados
                </p>
              </div>
            </div>

            {/* Card 2: Gastos */}
            <div className="min-w-[82%] shrink-0 snap-center sm:min-w-0 bg-slate-900/60 rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Gastos ({baseCode})
                </span>
                {summary.status && STATUS_BADGE[summary.status] && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-mono ${STATUS_BADGE[summary.status].className}`}
                  >
                    {STATUS_BADGE[summary.status].label}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Planificado
                  </span>
                  <p className="mt-0.5 font-mono text-lg font-bold text-slate-100 truncate">
                    {getCurrencyFormatter(baseCode, plannedExpenses)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Ejecutado
                  </span>
                  <p
                    className={`mt-0.5 font-mono text-lg font-bold truncate ${
                      summary.status === "exceeded"
                        ? "text-rose-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {getCurrencyFormatter(baseCode, spentExpenses)}
                  </p>
                </div>
              </div>

              <div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      summary.status === "exceeded"
                        ? "bg-rose-500"
                        : summary.status === "within_fx_tolerance"
                          ? "bg-cyan-400"
                          : summary.status === "warning"
                            ? "bg-amber-400"
                            : "bg-emerald-500"
                    }`}
                    style={{
                      width: `${Math.min(Math.max(expenseExecutionPct, 0), 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>{expenseExecutionPct.toFixed(1)}% ejecutado</span>
                  <span>Tol. FX ±{data?.fxTolerancePct ?? 2}%</span>
                </div>
              </div>
            </div>

            {/* Card 3: Balance (Planificado vs Ejecutado) */}
            <div className="min-w-[82%] shrink-0 snap-center sm:min-w-0 bg-slate-900/60 rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Balance ({baseCode})
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-mono whitespace-nowrap ${
                    plannedIncomes <= 0
                      ? "border-slate-700 bg-slate-800/80 text-slate-300"
                      : netPlanned >= 0
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {plannedIncomes <= 0
                    ? "Sin ingresos"
                    : netPlanned >= 0
                      ? "Dentro de ingresos"
                      : "Supera ingresos"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Planificado
                  </span>
                  <p
                    className={`mt-0.5 font-mono text-lg font-bold truncate ${
                      netPlanned >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {netPlanned >= 0 ? "+" : "-"}
                    {getCurrencyFormatter(baseCode, Math.abs(netPlanned))}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Ejecutado
                  </span>
                  <p
                    className={`mt-0.5 font-mono text-lg font-bold truncate ${
                      netActual >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {netActual >= 0 ? "+" : "-"}
                    {getCurrencyFormatter(baseCode, Math.abs(netActual))}
                  </p>
                </div>
              </div>

              <div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      plannedIncomes <= 0
                        ? "bg-slate-600"
                        : plannedCoveragePct > 100
                          ? "bg-rose-500"
                          : plannedCoveragePct > 80
                            ? "bg-amber-400"
                            : "bg-emerald-500"
                    }`}
                    style={{
                      width: `${
                        plannedIncomes > 0
                          ? Math.min(Math.max(plannedCoveragePct, 0), 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                  <span>
                    {plannedIncomes > 0
                      ? `Plan: ${plannedCoveragePct.toFixed(1)}% del ingreso`
                      : "Registra ingresos presupuestados para comparar"}
                  </span>
                  {earnedIncomes > 0 && (
                    <span className="whitespace-nowrap">
                      Real: {actualCoveragePct.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>
            </div>
          </MobileCardSlider>

          {/* Consolidated Categories */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-emerald-400">
                Consolidado por Categoría ({filteredConsolidated.length})
              </h2>
              <div className="h-px flex-1 bg-slate-800/70" />
            </div>

            {filteredConsolidated.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-500 mb-2 block">
                  savings
                </span>
                <Typography className="text-slate-400 text-sm italic">
                  {search.trim()
                    ? `No se encontraron categorías para "${search}".`
                    : "No hay presupuestos consolidados registrados para este periodo."}
                </Typography>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredConsolidated.map((item: GetApiBudgetsConsolidated200ConsolidatedItem) => {
                  const key = item.key ?? `${item.categoryId}-${item.periodId}`;
                  const isExpanded = expandedKey === key;
                  const pct = item.percentage ?? 0;
                  const statusCfg = STATUS_BADGE[item.status ?? "ok"] ?? STATUS_BADGE.ok;
                  const editId = item.budgetIds?.[0];
                  const breakdown = item.breakdownByBadge ?? [];

                  return (
                    <div
                      key={key}
                      className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 flex flex-col gap-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <CategoryIcon
                            icon={item.category?.icon ?? undefined}
                            color={item.category?.color ?? undefined}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-slate-100 truncate">
                              {item.category?.name}
                            </h3>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] font-mono uppercase text-slate-400">
                                {item.type === "income" ? "Ingreso" : "Gasto"} · {item.period?.name}
                              </span>
                            </div>
                          </div>
                        </div>
                        {editId && (item.budgetIds?.length ?? 0) > 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!isExpanded) toggleExpand(key);
                            }}
                            title="Selecciona la divisa a editar"
                            aria-label={`Seleccionar divisa a editar en ${item.category?.name ?? ""}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-lg">edit</span>
                          </button>
                        ) : (
                          editId && (
                            <Link
                              href={`/budgets/${editId}/edit`}
                              aria-label={`Editar presupuesto ${item.category?.name ?? ""}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
                            >
                              <span className="material-symbols-outlined text-lg">edit</span>
                            </Link>
                          )
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950/60 border border-slate-800/60 p-3 text-xs">
                        <div>
                          <span className="block text-[10px] font-mono uppercase text-slate-500">
                            Planificado
                          </span>
                          <span className="font-mono font-bold text-slate-100">
                            {getCurrencyFormatter(baseCode, item.consolidatedBudgetBase ?? 0)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] font-mono uppercase text-slate-500">
                            Ejecutado
                          </span>
                          <span
                            className={`font-mono font-bold ${
                              item.status === "exceeded" ? "text-rose-400" : "text-emerald-400"
                            }`}
                          >
                            {getCurrencyFormatter(baseCode, item.consolidatedSpentBase ?? 0)}
                          </span>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-mono ${statusCfg.className}`}
                          >
                            {statusCfg.label}
                          </span>
                          <span className="font-mono font-bold text-slate-200">
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              item.status === "exceeded"
                                ? "bg-rose-500"
                                : item.status === "within_fx_tolerance"
                                  ? "bg-cyan-400"
                                  : item.status === "warning"
                                    ? "bg-amber-400"
                                    : "bg-emerald-500"
                            }`}
                            style={{
                              width: `${Math.min(Math.max(pct, 0), 100)}%`,
                            }}
                          />
                        </div>
                      </div>

                      {breakdown.length > 0 && (
                        <div>
                          <button
                            type="button"
                            onClick={() => toggleExpand(key)}
                            className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 hover:text-emerald-400 transition-colors pt-1 border-t border-slate-800/60"
                          >
                            <span>Desglose por divisa ({breakdown.length})</span>
                            <span className="material-symbols-outlined text-base">
                              {isExpanded ? "expand_less" : "expand_more"}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="mt-2 space-y-2">
                              {breakdown.map((b) => (
                                <div
                                  key={b.badgeId}
                                  className="rounded-lg bg-slate-950/70 border border-slate-800/60 p-2.5 text-[11px] space-y-1"
                                >
                                  <div className="flex items-center justify-between font-mono font-bold text-slate-200 gap-2">
                                    <CurrencyBadgeFlag
                                      badge={{
                                        code: b.badgeCode,
                                        flag: b.badgeFlag,
                                        symbol: b.badgeSymbol,
                                      }}
                                    />
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (
                                            b.badgeId &&
                                            b.badgeCode &&
                                            b.badgeId !== data?.baseBadgeId
                                          ) {
                                            onOpenFxModal({
                                              badgeId: b.badgeId,
                                              badgeCode: b.badgeCode,
                                              badgeFlag: b.badgeFlag,
                                              badgeSymbol: b.badgeSymbol,
                                              currentRate: b.fxRateUsed,
                                              categoryName: item.category?.name,
                                            });
                                          }
                                        }}
                                        disabled={
                                          !b.badgeId ||
                                          b.badgeId === data?.baseBadgeId
                                        }
                                        className={`text-[10px] ${
                                          b.badgeId &&
                                          b.badgeId !== data?.baseBadgeId
                                            ? "text-amber-300 hover:text-emerald-400 underline decoration-dotted cursor-pointer"
                                            : "text-slate-400 cursor-default"
                                        }`}
                                      >
                                        FX: {b.fxRateUsed ?? "N/A"}
                                        {b.isEstimated ? " (est.)" : ""}
                                      </button>
                                      {b.budgetId ? (
                                        <Link
                                          href={`/budgets/${b.budgetId}/edit`}
                                          title={`Editar ${item.category?.name ?? ""} (${b.badgeCode})`}
                                          aria-label={`Editar ${item.category?.name ?? ""} (${b.badgeCode})`}
                                          className="p-1 rounded-md text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
                                        >
                                          <span className="material-symbols-outlined text-[15px]">
                                            edit
                                          </span>
                                        </Link>
                                      ) : (
                                        b.badgeId &&
                                        b.badgeCode &&
                                        b.badgeId !== data?.baseBadgeId && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onOpenFxModal({
                                                badgeId: b.badgeId as string,
                                                badgeCode: b.badgeCode as string,
                                                badgeFlag: b.badgeFlag,
                                                badgeSymbol: b.badgeSymbol,
                                                currentRate: b.fxRateUsed,
                                                categoryName:
                                                  item.category?.name,
                                              })
                                            }
                                            title={`Definir tasa FX para ${b.badgeCode} en ${item.category?.name ?? ""}`}
                                            aria-label={`Definir tasa FX para ${b.badgeCode} en ${item.category?.name ?? ""}`}
                                            className="p-1 rounded-md text-amber-300 hover:text-emerald-400 hover:bg-slate-800 transition-colors cursor-pointer"
                                          >
                                            <span className="material-symbols-outlined text-[15px]">
                                              edit
                                            </span>
                                          </button>
                                        )
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex justify-between text-slate-400 font-mono">
                                    <span>
                                      Orig: {getCurrencyFormatter(b.badgeCode, Math.abs(b.spentOriginal ?? 0))} / {getCurrencyFormatter(b.badgeCode, Math.abs(b.plannedOriginal ?? 0))}
                                    </span>
                                    <span className="text-emerald-400">
                                      Base: {getCurrencyFormatter(baseCode, Math.abs(b.spentBase ?? 0))}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Isolated budgets (isConsolidated = false) */}
          {filteredIsolated.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-amber-300">
                  Presupuestos aislados ({filteredIsolated.length})
                </h2>
                <div className="h-px flex-1 bg-slate-800/70" />
              </div>
              <p className="text-xs text-slate-400">
                Estos presupuestos están marcados como aislados (<code>isConsolidated = false</code>) y no se incluyen en el total global.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredIsolated.map((item: GetApiBudgetsConsolidated200IsolatedItem) => {
                  const badgeCode = item.badge?.code ?? baseCode;
                  const pct = item.percentage ?? 0;
                  return (
                    <Link
                      key={item.id}
                      href={`/budgets/${item.id}/edit`}
                      className="rounded-2xl bg-slate-900/50 border border-dashed border-amber-500/30 hover:border-amber-400/60 p-5 flex flex-col gap-3 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <CategoryIcon
                            icon={item.category?.icon ?? undefined}
                            color={item.category?.color ?? undefined}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-100 truncate">
                              {item.category?.name}
                            </h3>
                            <span className="text-[10px] font-mono text-amber-300 uppercase">
                              Aislado · {badgeCode}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-slate-200">
                          {pct.toFixed(1)}%
                        </span>
                      </div>

                      <div className="flex justify-between text-xs font-mono text-slate-300">
                        <span>
                          Plan: {getCurrencyFormatter(badgeCode, item.plannedOriginal ?? 0)}
                        </span>
                        <span>
                          Real: {getCurrencyFormatter(badgeCode, item.spentOriginal ?? 0)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Manual / Auto FX Rate Modal */}
      <Modal
        title={`Tasa FX · ${editingFxBadge?.badgeCode ?? ""} → ${baseCode}`}
        isOpen={Boolean(editingFxBadge)}
        onClose={onCloseFxModal}
      >
        {editingFxBadge && (
          <div className="space-y-4 p-2">
            <div className="flex items-center justify-center gap-3 rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <CurrencyBadgeFlag
                badge={{
                  code: editingFxBadge.badgeCode,
                  flag: editingFxBadge.badgeFlag,
                  symbol: editingFxBadge.badgeSymbol,
                }}
              />
              <span className="material-symbols-outlined text-slate-400 text-lg">
                arrow_forward
              </span>
              {data?.baseBadge ? (
                <CurrencyBadgeFlag badge={data.baseBadge} />
              ) : (
                <span className="font-mono font-bold text-emerald-400 text-xs">
                  {baseCode}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Esta tasa se aplicará a los presupuestos y movimientos en{" "}
              <strong className="text-slate-200">
                {editingFxBadge.badgeCode}
              </strong>{" "}
              del periodo{" "}
              <strong className="text-slate-200">
                {periodMode === "monthly"
                  ? `${MONTH_NAMES[month - 1]} ${year}`
                  : year}
              </strong>
              .
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor="budget-fx-rate-input"
                className="block text-[11px] font-mono uppercase tracking-wider text-slate-400"
              >
                1 {editingFxBadge.badgeCode} = ({baseCode})
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="budget-fx-rate-input"
                  type="number"
                  step="any"
                  min="0"
                  value={manualRateInput}
                  onChange={(e) => setManualRateInput(e.target.value)}
                  placeholder="Ej. 0.00024"
                  className="w-full rounded-xl bg-slate-950/80 border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100 outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={onFetchAutoRateForModal}
                  disabled={isFetchingFxRate}
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-60 px-3 py-2 text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {isFetchingFxRate ? "sync" : "auto_fix_high"}
                  </span>
                  {isFetchingFxRate ? "Buscando..." : "Auto"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onCloseFxModal}
                className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-mono font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={onSaveManualFx}
                disabled={isSyncingFx || isFetchingFxRate}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer"
              >
                {isSyncingFx ? "Guardando..." : "Guardar tasa"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
