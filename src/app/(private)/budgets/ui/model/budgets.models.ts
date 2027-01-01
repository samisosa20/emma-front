"use client";
import { useMemo, useState } from "react";

import {
  useGetApiBudgetsConsolidated,
  useGetApiBudgetsListYear,
} from "@@@/endpoints/budget/budget";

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

  const { data: listYearData } = useGetApiBudgetsListYear();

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
  };
}
