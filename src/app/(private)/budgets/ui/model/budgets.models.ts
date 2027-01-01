"use client";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";

import {
  getApiBudgetsFxRate,
  useGetApiBudgetsConsolidated,
  useGetApiBudgetsListYear,
  usePostApiBudgetsSyncFx,
} from "@@@/endpoints/budget/budget";

export interface EditingFxBadge {
  badgeId: string;
  badgeCode: string;
  badgeFlag?: string | null;
  badgeSymbol?: string | null;
  currentRate?: number | null;
  categoryName?: string;
}

export interface UseBudgetsViewModelOptions {
  initialYear?: number;
  initialMode?: "monthly" | "yearly";
}

export default function useBudgetsViewModel(
  options: UseBudgetsViewModelOptions = {},
) {
  const [periodMode, setPeriodMode] = useState<"monthly" | "yearly">(
    options.initialMode ?? "monthly",
  );
  const [year, setYear] = useState<number>(
    () => options.initialYear ?? new Date().getFullYear(),
  );
  const [month, setMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editingFxBadge, setEditingFxBadge] = useState<EditingFxBadge | null>(
    null,
  );
  const [manualRateInput, setManualRateInput] = useState("");
  const [isFetchingFxRate, setIsFetchingFxRate] = useState(false);

  const { data: listYearData } = useGetApiBudgetsListYear();
  const syncFxMutation = usePostApiBudgetsSyncFx();

  const availableYears = useMemo(() => {
    const yearsSet = new Set<number>();
    if (Array.isArray(listYearData)) {
      for (const group of listYearData) {
        for (const y of group.years ?? []) {
          if (typeof y.year === "number") {
            yearsSet.add(y.year);
          }
        }
      }
    }
    const sorted = Array.from(yearsSet).sort((a, b) => b - a);
    return sorted.length > 0 ? sorted : [year];
  }, [listYearData, year]);

  const effectiveYear =
    !options.initialYear && availableYears.length > 0 && !availableYears.includes(year)
      ? availableYears[0]
      : year;

  const { data, isLoading, isError, refetch } = useGetApiBudgetsConsolidated({
    year: effectiveYear,
    ...(periodMode === "monthly" ? { month } : {}),
    fxTolerancePct: 2,
    includeIsolated: true,
  });

  const toggleExpand = (key: string) => {
    setExpandedKey((prev) => (prev === key ? null : key));
  };

  const onAutoSyncFx = async () => {
    try {
      const result = await syncFxMutation.mutateAsync({
        data: {
          year: effectiveYear,
          ...(periodMode === "monthly" ? { month } : {}),
        },
      });
      await refetch();
      if (result.missingFxBadges.length > 0) {
        toast.warning(
          `Se actualizaron ${result.updatedBudgets} presupuestos y ${result.updatedMovements} movimientos. Faltan tasas para: ${result.missingFxBadges.join(", ")}.`,
        );
      } else {
        toast.success(
          `Tasas FX configuradas (${result.updatedBudgets} presupuestos, ${result.updatedMovements} movimientos actualizados).`,
        );
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudieron configurar las tasas FX automáticamente.",
      );
    }
  };

  const fetchAutoRateForBadge = async (badgeId: string) => {
    setIsFetchingFxRate(true);
    try {
      const dateStr = data?.fxMetadata?.asOfDate?.slice(0, 10);
      const res = await getApiBudgetsFxRate({
        fromBadgeId: badgeId,
        ...(dateStr ? { date: dateStr } : {}),
      });
      if (res.rate !== null && res.rate !== undefined) {
        setManualRateInput(String(res.rate));
      } else {
        toast.warning(
          `No se encontró tasa automática para ${res.fromCode} → ${res.toCode}. Ingrésala manualmente.`,
        );
      }
    } catch {
      toast.error("No se pudo consultar la tasa automática.");
    } finally {
      setIsFetchingFxRate(false);
    }
  };

  const onOpenFxModal = (item: EditingFxBadge) => {
    setEditingFxBadge(item);
    if (
      item.currentRate !== null &&
      item.currentRate !== undefined &&
      item.currentRate > 0
    ) {
      setManualRateInput(String(item.currentRate));
    } else {
      setManualRateInput("");
      void fetchAutoRateForBadge(item.badgeId);
    }
  };

  const onCloseFxModal = () => {
    setEditingFxBadge(null);
    setManualRateInput("");
  };

  const onFetchAutoRateForModal = () => {
    if (!editingFxBadge) return;
    void fetchAutoRateForBadge(editingFxBadge.badgeId);
  };

  const onSaveManualFx = async () => {
    if (!editingFxBadge) return;
    const numericRate = Number(manualRateInput);
    if (!Number.isFinite(numericRate) || numericRate <= 0) {
      toast.warning("Ingresa una tasa FX válida mayor a 0.");
      return;
    }

    try {
      const result = await syncFxMutation.mutateAsync({
        data: {
          year: effectiveYear,
          ...(periodMode === "monthly" ? { month } : {}),
          badgeId: editingFxBadge.badgeId,
          rate: numericRate,
        },
      });
      await refetch();
      toast.success(
        `Tasa FX guardada para ${editingFxBadge.badgeCode} (${result.updatedBudgets} presupuestos, ${result.updatedMovements} movimientos actualizados).`,
      );
      onCloseFxModal();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo guardar la tasa FX.",
      );
    }
  };

  return {
    data,
    isLoading,
    isError,
    refetch,
    periodMode,
    setPeriodMode,
    year: effectiveYear,
    setYear,
    availableYears,
    month,
    setMonth,
    expandedKey,
    toggleExpand,
    search,
    setSearch,
    isSyncingFx: syncFxMutation.isPending,
    onAutoSyncFx,
    editingFxBadge,
    manualRateInput,
    setManualRateInput,
    isFetchingFxRate,
    onOpenFxModal,
    onCloseFxModal,
    onFetchAutoRateForModal,
    onSaveManualFx,
  };
}
