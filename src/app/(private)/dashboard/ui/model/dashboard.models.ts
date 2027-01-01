import { useEffect, useState, useMemo, useCallback } from "react";
import { useForm } from "react-hook-form";
import { getISOWeek, format, startOfMonth, endOfMonth } from "date-fns";
import { useRouter } from "next/navigation";

import { driverWelcome } from "@/share/helpers";

import {
  useGetApiReportsTypePeriod,
  useGetApiReportsGeneralBalance,
  useGetApiReportsHistory,
  getApiReportsHistory,
} from "@@@/endpoints/report/report";

import {
  getApiMovements
} from "@@@/endpoints/movement/movement";
import { authClient } from "@/share/lib/auth-client";

export default function useDashboardViewModel() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const currencyOptions = useMemo(
    () =>
      (session?.badges ?? []).map((v) => ({
        label: String(v.code),
        value: String(v.id),
      })),
    [session?.badges],
  );
  const [typeReport, setTypeReport] = useState<"expensive" | "income">(
    "expensive"
  );
  const [periodReport, setPeriodReport] = useState<
    "monthly" | "daily" | "weekly" | "yearly"
  >("monthly");
  const [listMovements, setListMovements] = useState<any[]>([]);
  const [, setHistoryBalance] = useState<any>({
    current: [],
    lastYear: [],
    previousPeriod: [],
  });
  const [filters, setFilters] = useState<{
    badgeId?: number;
    month?: number;
    year?: number;
    datePurchase?: string | null;
    weekNumber?: number | null;
  }>(() => {
    const now = new Date();
    return {
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      datePurchase: null,
      weekNumber: getISOWeek(now),
      badgeId: undefined,
    };
  });
  const [monthIndex, setMonthIndex] = useState(() => new Date().getMonth());
  const [selectedWeek, setSelectedWeek] = useState<number | null>(() =>
    getISOWeek(new Date())
  );
  const [isOpen, setIsOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');

  /**
   * ⚡ Bolt Optimization: Memoized configuration arrays
   * 🎯 Problem: These arrays were being recreated on every render, causing
   *    memoized children components to re-render due to new object references.
   * 📊 Impact: Stabilizes references for listOptions, preventing unnecessary
   *    re-renders in the Dashboard's navigation buttons.
   */
  const listOptionsTypeReport = useMemo(() => [
    {
      label: "Gastos",
      value: "expensive",
      onClick: () => setTypeReport("expensive"),
    },
    {
      label: "Ingresos",
      value: "income",
      onClick: () => setTypeReport("income"),
    },
  ], []);

  const listOptionsPeriodReport = useMemo(() => [
    {
      label: "Diario",
      value: "daily",
      onClick: () => setPeriodReport("daily"),
    },
    {
      label: "Semanal",
      value: "weekly",
      onClick: () => setPeriodReport("weekly"),
    },
    {
      label: "Mensual",
      value: "monthly",
      onClick: () => setPeriodReport("monthly"),
    },
    {
      label: "Anual",
      value: "yearly",
      onClick: () => setPeriodReport("yearly"),
    },
  ], []);

  const [{ defaultStartDate, defaultEndDate }] = useState(() => {
    const now = new Date();
    return { defaultStartDate: now, defaultEndDate: now };
  });

  const { handleSubmit, control, setValue, getValues } = useForm<{
    endDate: Date;
    startDate: Date;
    badgeId: { label?: string; value?: string | number };
  }>({
    defaultValues: {
      endDate: defaultEndDate,
      startDate: defaultStartDate,
      badgeId: {},
    },
  });

  const { isLoading, data: rawData, isError } = useGetApiReportsTypePeriod(
    typeReport,
    periodReport,
    {
      ...(periodReport === "monthly" && {
        month: filters.month,
        year: filters.year,
      }),
      ...(periodReport === "yearly" && { year: filters.year }),
      ...(periodReport === "weekly" && filters.weekNumber != null && {
        weekNumber: filters.weekNumber,
        year: filters.year,
      }),
      ...(filters.badgeId && { badgeId: String(filters.badgeId) }),
    },
    {
      query: {
        queryKey: ["report", typeReport, periodReport, Object.values(filters)],
      },
    }
  );

  /**
   * ⚡ Bolt Optimization: Memoize report data to ensure stable references
   * for memoized child components like Dashboard and ListItems.
   */
  const data = useMemo(
    () => (Array.isArray(rawData) ? rawData : (rawData as any)?.data ?? []),
    [rawData],
  );

  const { data: rawDataBalance } = useGetApiReportsGeneralBalance();

  const dataBalance = useMemo(
    () => {
      const items = Array.isArray(rawDataBalance)
        ? rawDataBalance
        : (rawDataBalance as any)?.data ?? [];
      return items.filter(
        (item: any) =>
          item.amount !== null &&
          item.amount !== undefined &&
          Math.abs(Number(item.amount)) > 0.0001
      );
    },
    [rawDataBalance],
  );

  const { startDateStr, endDateStr } = useMemo(() => {
    return {
      startDateStr: format(startOfMonth(defaultStartDate), "yyyy-MM-dd"),
      endDateStr: format(endOfMonth(defaultStartDate), "yyyy-MM-dd"),
    };
  }, [defaultStartDate]);

  // Llama a la API con las fechas formateadas en paralelo con el resto de reportes
  const { data: rawDataHistory } = useGetApiReportsHistory({
    ...(filters.badgeId && { badgeId: String(filters.badgeId) }),
    startDate: startDateStr,
    endDate: endDateStr,
  });

  /**
   * ⚡ Bolt Optimization: Pre-transform and memoize history data.
   * Moving the .map calls for adding 'day' property out of the render loop
   * of the Dashboard view component.
   */
  const dataHistory = useMemo(() => {
    const raw = (rawDataHistory as any)?.data ?? rawDataHistory;
    if (!raw) return null;

    return {
      current: (raw.current || []).map((v: any, i: number) => ({
        ...v,
        day: i + 1,
      })),
      previousPeriod: (raw.previousPeriod || []).map((v: any, i: number) => ({
        ...v,
        day: i + 1,
      })),
      lastYear: (raw.lastYear || []).map((v: any, i: number) => ({
        ...v,
        day: i + 1,
      })),
    };
  }, [rawDataHistory]);

  const onSubmit = async (data: any) => {
    setFilters((prev) => ({ ...prev, badgeId: data.badgeId?.value }));
    const result = await getApiReportsHistory({
      badgeId: data.badgeId?.value as string,
      startDate: data.startDate.toISOString(),
      endDate: data.endDate.toISOString(),
    });
    setHistoryBalance(result);
  };

  const getMovements = async (id: string) => {
    if (id) {
      getMovementsGroup(id);
    } else {
      setListMovements([]);
    }
  };

  const getMovementsGroup = async (id: string) => {
    if (id) {
      setCategoryId(id);
      setIsOpen(true);
      const result = await getApiMovements({
        categoryId: id,
        ...(periodReport === "monthly" && {
        month: filters.month,
        year: filters.year,
      }),
      ...(periodReport === "yearly" && { year: filters.year }),
      ...(periodReport === "weekly" && filters.weekNumber != null && {
        weekNumber: filters.weekNumber,
        year: filters.year,
      }),
        ...(getValues('badgeId')?.value && { badgeId: String(getValues('badgeId')?.value) }),
        size: '50',
      });

      // @ts-ignore
      setListMovements(result?.content || []); 
    } else {
      setListMovements([]);
    }
  };

  /**
   * ⚡ Bolt Optimization: Stabilize SlideStepper callback.
   * 🎯 Problem: Every time the Dashboard re-renders, a new function reference
   *    was passed to SlideStepper, bypassing its memoization.
   * 📊 Impact: Allows SlideStepper to skip re-renders when unrelated state changes.
   */
  const handleChangeSlideStepper = useCallback((
    val: number,
    type: "week" | "month" | "year"
  ) => {
    if (type === "month") {
      setMonthIndex(val);
      setFilters((prev) => ({ ...prev, month: val + 1 }));
    }
    if (type === "year") {
      setFilters((prev) => ({ ...prev, year: val }));
    }
    if (type === "week") {
      setSelectedWeek(val);
      setFilters((prev) => ({ ...prev, weekNumber: val }));
    }
  }, []);

  useEffect(() => {
    if (isError) router.push("/login");
  }, [isError, router]);

  useEffect(() => {
    if (session?.user) {
      const badges = session?.badges ?? [];
      const badgePreselect = badges.find((v) => v.id == session.user.badgeId);
      setValue("badgeId", {
        label: badgePreselect?.code,
        value: badgePreselect?.id,
      });
      if (!localStorage.getItem("fiona-doesntShow_help")) {
        driverWelcome();
      }
    }
  }, [session?.user, session?.badges, setValue]);

  return {
    data,
    isLoading,
    currencyOptions,
    control,
    handleSubmit,
    onSubmit,
    getMovements,
    listMovements,
    listOptionsTypeReport,
    typeReport,
    listOptionsPeriodReport,
    periodReport,
    filters,
    monthIndex,
    handleChangeSlideStepper,
    selectedWeek,
    dataBalance,
    dataHistory,
    setIsOpen,
    isOpen,
    categoryId
  };
}
