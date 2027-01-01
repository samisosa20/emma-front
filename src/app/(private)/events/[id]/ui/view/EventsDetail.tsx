"use client";
import React, { useState, memo, useMemo } from "react";
import Link from "next/link";
import { Controller } from "react-hook-form";
import { useRouter } from "next/navigation";

//components
import useComponents from "@/share/components";
import useComponentsLayout from "../../../../components";
import MobileCardSlider from "@/app/(private)/components/MobileCardSlider";

// Helpers
import {
  getCurrencyFormatter,
  listEventTypes,
  eventTypesMap,
} from "@/share/helpers";

/**
 * ⚡ Bolt Optimization: Memoization of EventsDetail View
 * 🎯 Problem: Complex view with multiple calculated breakdowns and filters.
 * 📊 Impact: Skips the expensive reconciliation of the entire event detail layout when
 *    the parent Page component re-renders without prop changes.
 */
const EventsDetail = memo((props: any) => {
  const router = useRouter();
  const { FormControl, Modal, Typography } = useComponents();
  const { ListMovementsDetail, CurrencyBadgeFlag } = useComponentsLayout();
  const [isEditPanelOpen, setIsEditPanelOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const {
    handleSubmit,
    onSubmit,
    control,
    title: _title,
    listMovements,
    listCategories,
    data,
    onDelete,
    handleFilterSubmit,
    onFilterSubmit,
    controlFilters,
    currencyOptions,
    meta,
    setPage,
  } = props;

  /**
   * ⚡ Bolt Optimization: Constant time lookup for event type.
   * 🎯 Problem: Components were using .find() on listEventTypes in render loops.
   * 📊 Impact: O(1) lookup instead of O(n) during each render cycle.
   */
  const eventType = eventTypesMap[data?.type || "event"];
  const consolidated = data?.consolidated;
  const baseBadge = consolidated?.baseBadge;

  const consolidatedExpenses = useMemo(
    () =>
      (consolidated?.categories ?? []).filter((c: any) => c.type === "expense"),
    [consolidated?.categories],
  );

  const consolidatedIncomes = useMemo(
    () =>
      (consolidated?.categories ?? []).filter((c: any) => c.type === "income"),
    [consolidated?.categories],
  );

  /**
   * ⚡ Bolt Optimization: Memoize derived event metrics.
   * 🎯 Problem: Filtering, sorting, and total calculations were running in the render loop.
   * 📊 Impact: Reduces O(n*m) work during render to O(1) after first pass, ensuring
   *    smooth UI even with many categories and sub-categories.
   */
  const expenses = useMemo(
    () =>
      listCategories
        ?.map((cat: any) => {
          const subs = cat.categories
            .filter((s: any) => s.amount < 0)
            .sort((a: any, b: any) => a.amount - b.amount);

          if (subs.length === 0) return null;

          return {
            ...cat,
            filteredSubs: subs,
            totalAmount: subs.reduce(
              (acc: number, curr: any) => acc + Math.abs(curr.amount),
              0,
            ),
          };
        })
        .filter(Boolean) || [],
    [listCategories],
  );

  const incomes = useMemo(
    () =>
      listCategories
        ?.map((cat: any) => {
          const subs = cat.categories
            .filter((s: any) => s.amount >= 0)
            .sort((a: any, b: any) => b.amount - a.amount);

          if (subs.length === 0) return null;

          return {
            ...cat,
            filteredSubs: subs,
            totalAmount: subs.reduce(
              (acc: number, curr: any) => acc + curr.amount,
              0,
            ),
          };
        })
        .filter(Boolean) || [],
    [listCategories],
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-wf-background -m-wf-container-margin md:-m-wf-xl">
      {/* Center Content Area */}
      <div className="flex-1 p-wf-container-margin md:p-wf-xl space-y-wf-lg overflow-y-auto">
        {/* Page Header (Sub-header) */}
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() => router.push("/events")}
            className="text-wf-on-surface-variant hover:text-wf-on-surface transition-colors flex items-center gap-2 group"
            aria-label="Volver a la lista de eventos"
          >
            <span
              className="material-symbols-outlined transition-transform group-hover:-translate-x-1"
              aria-hidden="true"
            >
              arrow_back
            </span>
            <span className="font-wf-body-regular text-base">
              Volver a Eventos
            </span>
          </button>
        </div>

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-wf-md mb-wf-xl">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="font-wf-headline-lg text-[32px] text-wf-primary">
                {data?.name || "Cargando..."}
              </h1>
              {eventType && (
                <span
                  className="px-3 py-1 text-wf-label-caps text-[10px] font-semibold rounded-full uppercase tracking-wider"
                  style={{
                    backgroundColor: eventType.bgColor,
                    color: eventType.textColor,
                  }}
                >
                  {eventType.label}
                </span>
              )}
            </div>
            <p className="text-wf-body-regular text-wf-on-surface-variant">
              Seguimiento integral
              {baseBadge?.code ? ` consolidado en ${baseBadge.code}` : ""} para
              este evento financiero.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {baseBadge && (
              <div className="flex items-center gap-2 rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2">
                <span className="text-[11px] font-mono uppercase text-slate-400 whitespace-nowrap">
                  Divisa base
                </span>
                <CurrencyBadgeFlag badge={baseBadge} />
                <Link
                  href="/profile"
                  className="text-[10px] font-mono text-slate-400 hover:text-emerald-400 underline whitespace-nowrap ml-1"
                >
                  Cambiar en perfil
                </Link>
              </div>
            )}
            <button
              onClick={() => setIsEditPanelOpen(!isEditPanelOpen)}
              aria-expanded={isEditPanelOpen}
              aria-controls="edit-event-panel"
              className="bg-white border border-wf-outline px-wf-lg py-wf-sm rounded-lg font-semibold text-wf-primary flex items-center gap-2 hover:bg-wf-surface-container-low transition-all shadow-sm"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                edit
              </span>
              Editar Evento
            </button>
          </div>
        </div>

        {/* Consolidated KPI Summary */}
        {consolidated && baseBadge && (
          <div className="space-y-3">
            <MobileCardSlider gridClassName="md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
              <div className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-center rounded-2xl bg-slate-900/80 border border-slate-800 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono uppercase text-slate-400">
                    Total Gastado
                  </span>
                  <CurrencyBadgeFlag badge={baseBadge} />
                </div>
                <div className="text-xl font-bold font-mono text-rose-400">
                  {baseBadge.symbol}
                  {getCurrencyFormatter(
                    baseBadge.code,
                    Number(consolidated.totalExpensesBase ?? 0),
                  )}
                </div>
              </div>

              <div className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-center rounded-2xl bg-slate-900/80 border border-slate-800 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono uppercase text-slate-400">
                    Total Ingresado
                  </span>
                  <CurrencyBadgeFlag badge={baseBadge} />
                </div>
                <div className="text-xl font-bold font-mono text-emerald-400">
                  {baseBadge.symbol}
                  {getCurrencyFormatter(
                    baseBadge.code,
                    Number(consolidated.totalIncomesBase ?? 0),
                  )}
                </div>
              </div>

              <div className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-center rounded-2xl bg-slate-900/80 border border-emerald-500/30 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono uppercase text-slate-400">
                    Balance Neto
                  </span>
                  <CurrencyBadgeFlag badge={baseBadge} />
                </div>
                <div
                  className={`text-xl font-bold font-mono ${
                    Number(consolidated.netBalanceBase ?? 0) >= 0
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {baseBadge.symbol}
                  {getCurrencyFormatter(
                    baseBadge.code,
                    Number(consolidated.netBalanceBase ?? 0),
                  )}
                </div>
              </div>
            </MobileCardSlider>

            {consolidated.missingFxBadges &&
              consolidated.missingFxBadges.length > 0 && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-2.5 text-xs font-mono text-amber-300">
                  No se encontró tasa FX para:{" "}
                  {consolidated.missingFxBadges.join(", ")}. Esos movimientos no
                  se incluyeron en el consolidado.
                </div>
              )}

            {(consolidatedExpenses.length > 0 ||
              consolidatedIncomes.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-wf-gutter">
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-wf-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[12px] font-mono font-semibold text-rose-300 uppercase tracking-wider">
                      Gastos por categoría ({baseBadge.code})
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {consolidatedExpenses.map((cat: any) => (
                      <div key={cat.id}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-slate-200">
                            {cat.name} ({cat.percentage}%)
                          </span>
                          <span className="font-bold font-mono text-rose-300">
                            {baseBadge.symbol}
                            {getCurrencyFormatter(
                              baseBadge.code,
                              Number(cat.amountBase),
                            )}
                          </span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.max(0, Number(cat.percentage)))}%`,
                              backgroundColor: cat.color || "#fb7185",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    {consolidatedExpenses.length === 0 && (
                      <p className="text-xs text-slate-400 italic">
                        No hay gastos consolidados.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-wf-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[12px] font-mono font-semibold text-emerald-300 uppercase tracking-wider">
                      Ingresos por categoría ({baseBadge.code})
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {consolidatedIncomes.map((cat: any) => (
                      <div key={cat.id}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-slate-200">
                            {cat.name} ({cat.percentage}%)
                          </span>
                          <span className="font-bold font-mono text-emerald-300">
                            {baseBadge.symbol}
                            {getCurrencyFormatter(
                              baseBadge.code,
                              Number(cat.amountBase),
                            )}
                          </span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.max(0, Number(cat.percentage)))}%`,
                              backgroundColor: cat.color || "#34d399",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    {consolidatedIncomes.length === 0 && (
                      <p className="text-xs text-slate-400 italic">
                        No hay ingresos consolidados.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {consolidated.breakdownByBadge &&
              consolidated.breakdownByBadge.length > 0 && (
                <details className="rounded-xl bg-slate-900/50 border border-slate-800/80 px-4 py-3">
                  <summary className="cursor-pointer text-xs font-mono uppercase tracking-wider text-slate-300">
                    Desglose por divisa nativa (
                    {consolidated.breakdownByBadge.length})
                  </summary>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                    {consolidated.breakdownByBadge.map((b: any) => (
                      <div
                        key={b.badgeId}
                        className="rounded-lg bg-slate-950/60 border border-slate-800 p-3 space-y-1.5 text-xs font-mono"
                      >
                        <div className="flex items-center justify-between">
                          <CurrencyBadgeFlag badge={b} />
                          <span className="text-[10px] text-slate-400">
                            FX: {b.fxRateUsed ?? "N/A"}
                            {b.isEstimated ? " (est.)" : ""}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span>Gasto orig:</span>
                          <span>
                            {b.symbol}
                            {getCurrencyFormatter(
                              b.code,
                              Number(b.expensesOriginal),
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span>Ingreso orig:</span>
                          <span>
                            {b.symbol}
                            {getCurrencyFormatter(
                              b.code,
                              Number(b.incomesOriginal),
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between text-emerald-400 pt-1 border-t border-slate-800">
                          <span>Neto ({baseBadge.code}):</span>
                          <span>
                            {b.netBase !== null
                              ? `${baseBadge.symbol}${getCurrencyFormatter(baseBadge.code, Number(b.netBase))}`
                              : "Sin FX"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </details>
              )}
          </div>
        )}

        {/* Balanced Section: Expenses & Income */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-wf-gutter">
          {/* Expenses Breakdown Card */}
          <div className="bg-wf-on-primary backdrop-blur-md p-wf-lg rounded-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50 flex flex-col space-y-4 transition-all">
            <div className="flex justify-between items-center">
              <h3 className="text-wf-label-caps text-[12px] font-semibold text-wf-on-tertiary-container uppercase tracking-wider">
                Desglose de Gastos
              </h3>
            </div>
            <div className="space-y-4">
              {expenses.map((category: any, i: number) => (
                <div key={i} className="flex flex-col space-y-3">
                  <div className="flex justify-between items-center">
                    <CurrencyBadgeFlag badge={category} />
                    <span className="text-xs font-bold text-wf-on-surface">
                      $
                      {getCurrencyFormatter(
                        category.code,
                        category.totalAmount,
                      )}
                    </span>
                  </div>
                  <div className="space-y-3 pl-2 border-l-2 border-wf-surface-variant/20">
                    {category.filteredSubs.map(
                      (subCategory: any, idx: number) => (
                        <div key={`${category.code}-${idx}`}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium text-wf-on-surface-variant">
                              {subCategory.name}
                            </span>
                            <span className="font-bold text-wf-primary">
                              $
                              {getCurrencyFormatter(
                                category.code,
                                Math.abs(subCategory.amount),
                              )}
                            </span>
                          </div>
                          <div className="w-full bg-wf-surface-container-low h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-wf-on-tertiary-container h-full"
                              style={{ width: `${subCategory.percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              ))}
              {expenses.length === 0 && (
                <p className="text-sm text-wf-on-surface-variant italic">
                  No hay gastos registrados.
                </p>
              )}
            </div>
          </div>

          {/* Income Breakdown Card */}
          <div className="bg-wf-on-primary backdrop-blur-md p-wf-lg rounded-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50 flex flex-col space-y-4 transition-all">
            <div className="flex justify-between items-center">
              <h3 className="text-wf-label-caps text-[12px] font-semibold text-wf-on-secondary-container uppercase tracking-wider">
                Ingresos Totales
              </h3>
            </div>
            <div className="space-y-4">
              {incomes.map((category: any, i: number) => (
                <div key={i} className="flex flex-col space-y-3">
                  <div className="flex justify-between items-center">
                    <CurrencyBadgeFlag badge={category} />
                    <span className="text-xs font-bold text-wf-on-surface">
                      $
                      {getCurrencyFormatter(
                        category.code,
                        category.totalAmount,
                      )}
                    </span>
                  </div>
                  <div className="space-y-3 pl-2 border-l-2 border-wf-surface-variant/20">
                    {category.filteredSubs.map(
                      (subCategory: any, idx: number) => (
                        <div key={`${category.code}-${idx}`}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium text-wf-on-surface-variant">
                              {subCategory.name}
                            </span>
                            <span className="font-bold text-wf-primary">
                              $
                              {getCurrencyFormatter(
                                category.code,
                                subCategory.amount,
                              )}
                            </span>
                          </div>
                          <div className="w-full bg-wf-surface-container-low h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-wf-secondary h-full"
                              style={{ width: `${subCategory.percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              ))}
              {incomes.length === 0 && (
                <p className="text-sm text-wf-on-surface-variant italic">
                  No hay ingresos registrados.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Recent Transactions Table */}
        <div className="bg-wf-on-primary backdrop-blur-md rounded-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-white/50 overflow-hidden">
          <ListMovementsDetail
            listMovements={listMovements}
            handleFilterSubmit={handleFilterSubmit}
            onFilterSubmit={onFilterSubmit}
            controlFilters={controlFilters}
            currencyOptions={currencyOptions}
            meta={meta}
            setPage={setPage}
            showCategory={true}
          />
        </div>
      </div>

      {/* Integrated Edit Panel (Right Sidebar) */}
      <aside
        id="edit-event-panel"
        className={`${
          isEditPanelOpen
            ? "translate-x-0 opacity-100 visible"
            : "translate-x-full opacity-0 invisible pointer-events-none"
        } fixed lg:relative right-0 top-0 h-screen w-80 bg-wf-surface-container border-l border-wf-outline-variant p-wf-lg space-y-wf-lg transition-all duration-300 z-50 flex flex-col shadow-xl lg:shadow-none ${
          !isEditPanelOpen ? "lg:hidden" : ""
        }`}
      >
        <div className="flex justify-between items-center lg:block">
          <div>
            <h3 className="font-wf-headline-md text-[20px] text-wf-primary mb-1">
              Editar Detalles
            </h3>
            <p className="text-sm text-wf-on-surface-variant">
              Actualiza los parámetros principales del evento.
            </p>
          </div>
          <button
            onClick={() => setIsEditPanelOpen(false)}
            className="lg:hidden p-2 text-wf-on-surface-variant"
            aria-label="Cerrar panel de edición"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-wf-md flex-1"
        >
          <div>
            <Controller
              name={"name"}
              control={control}
              render={({ field: { onChange, value }, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={true}>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="event-name"
                      className="block text-wf-label-caps text-[12px] font-semibold text-wf-on-surface-variant uppercase tracking-wider"
                    >
                      Nombre del Evento
                    </label>
                    <input
                      id="event-name"
                      className="w-full bg-wf-surface-container-lowest border border-wf-outline-variant rounded-lg p-3 text-sm focus:ring-1 focus:ring-wf-primary focus:border-wf-primary transition-all outline-none"
                      type="text"
                      onChange={onChange}
                      value={value}
                    />
                  </div>
                </FormControl>
              )}
            />
          </div>

          <div>
            <Controller
              name={"endEvent"}
              control={control}
              render={({ field: { onChange, value }, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={true}>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="target-date"
                      className="block text-wf-label-caps text-[12px] font-semibold text-wf-on-surface-variant uppercase tracking-wider"
                    >
                      Fecha Objetivo
                    </label>
                    <div className="relative">
                      <input
                        id="target-date"
                        className="w-full bg-wf-surface-container-lowest border border-wf-outline-variant rounded-lg p-3 text-sm focus:ring-1 focus:ring-wf-primary focus:border-wf-primary transition-all outline-none"
                        type="date"
                        onChange={onChange}
                        value={value}
                      />
                    </div>
                  </div>
                </FormControl>
              )}
            />
          </div>

          <div>
            <Controller
              name={"type"}
              control={control}
              render={({ field: { onChange, value }, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={true}>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="event-type"
                      className="block text-wf-label-caps text-[12px] font-semibold text-wf-on-surface-variant uppercase tracking-wider"
                    >
                      Tipo de Evento
                    </label>
                    <div className="relative">
                      <select
                        id="event-type"
                        className="w-full bg-wf-surface-container-lowest border border-wf-outline-variant rounded-lg p-3 text-sm focus:ring-1 focus:ring-wf-primary focus:border-wf-primary transition-all outline-none appearance-none"
                        onChange={onChange}
                        value={value}
                      >
                        <option value="" disabled>
                          Selecciona un tipo
                        </option>
                        {listEventTypes.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                      <span
                        className="material-symbols-outlined absolute right-3 top-2.5 text-wf-outline pointer-events-none"
                        aria-hidden="true"
                      >
                        expand_more
                      </span>
                    </div>
                  </div>
                </FormControl>
              )}
            />
          </div>

          <div className="pt-wf-lg flex flex-col gap-3">
            <button
              type="submit"
              className="w-full bg-wf-primary text-wf-on-primary py-3 rounded-lg font-bold shadow-md hover:opacity-90 transition-all active:scale-[0.98]"
            >
              Guardar
            </button>
            <button
              type="button"
              onClick={() => setIsEditPanelOpen(false)}
              className="w-full bg-transparent border border-wf-outline-variant text-wf-on-surface-variant py-3 rounded-lg font-semibold hover:bg-wf-surface-container-low transition-all"
            >
              Cancelar
            </button>
          </div>
          <div className="pt-wf-lg border-t border-wf-outline-variant/30 mt-wf-lg">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="w-full bg-transparent border border-wf-error/30 text-wf-error py-3 rounded-lg font-semibold hover:bg-wf-error/5 transition-all flex items-center justify-center gap-2"
              aria-label="Eliminar este evento"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                delete
              </span>
              Eliminar Evento
            </button>
          </div>
        </form>
      </aside>

      {/* Delete Confirmation Modal */}
      <Modal
        title="Confirmar Eliminación"
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
      >
        <div className="flex flex-col gap-4 p-4">
          <Typography variant="p" className="text-wf-on-surface-variant">
            ¿Estás seguro de que deseas eliminar este evento? Esta acción no se
            puede deshacer.
          </Typography>
          <div className="flex gap-3 justify-end mt-4">
            <button
              onClick={() => setIsDeleteModalOpen(false)}
              className="px-4 py-2 rounded-lg font-semibold text-wf-on-surface-variant hover:bg-wf-surface-container transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={() => onDelete(() => setIsDeleteModalOpen(false))}
              className="px-4 py-2 rounded-lg font-semibold bg-wf-error text-white hover:opacity-90 transition-opacity shadow-md"
            >
              Eliminar
            </button>
          </div>
        </div>
      </Modal>

      {/* Overlay for mobile sidebar */}
      <div
        className={`${
          isEditPanelOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        } fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300`}
        onClick={() => setIsEditPanelOpen(false)}
        aria-hidden="true"
      />
    </div>
  );
});

export default EventsDetail;
