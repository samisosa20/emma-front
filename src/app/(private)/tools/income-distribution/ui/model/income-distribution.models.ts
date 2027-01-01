import { useEffect, useState, useMemo, useCallback } from "react";
import { useForm } from "react-hook-form";
import { useGetApiReportsIncomeDistributionSuspense } from "@@@/endpoints/report/report";
import { authClient } from "@/share/lib/auth-client";

export default function useIncomeDistributionViewModel() {
  const { data: session } = authClient.useSession();

  const currencyOptions = useMemo(
    () =>
      (session?.badges ?? []).map((v) => ({
        label: String(v.code),
        value: String(v.id),
      })),
    [session?.badges],
  );

  const [periodMode, setPeriodMode] = useState<"monthly" | "yearly">("monthly");
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | undefined>(
    undefined,
  );
  const [filters, setFilters] = useState<{
    month: number;
    year: number;
  }>(() => {
    const now = new Date();
    return {
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    };
  });

  const [monthIndex, setMonthIndex] = useState(() => new Date().getMonth());

  const defaultBadgeId = session?.user?.badgeId ?? undefined;
  const activeBadgeId = selectedBadgeId ?? defaultBadgeId;

  const { handleSubmit, control, setValue } = useForm({
    defaultValues: {
      badgeId: {},
    },
  });

  // Fetch 50/30/20 report data using the generated suspense hook
  const { data: rawReport } = useGetApiReportsIncomeDistributionSuspense(
    {
      period: periodMode,
      ...(periodMode === "monthly" ? { month: filters.month } : {}),
      year: filters.year,
      ...(activeBadgeId && { badgeId: activeBadgeId }),
    },
    {
      query: {
        queryKey: [
          "report",
          "income-distribution",
          periodMode,
          filters.month,
          filters.year,
          activeBadgeId,
        ],
      },
    }
  );

  const report = useMemo(() => {
    return (rawReport as any)?.data ?? rawReport ?? null;
  }, [rawReport]);

  const handleChangeSlideStepper = useCallback((
    val: number,
    type: "month" | "year"
  ) => {
    if (type === "month") {
      setMonthIndex(val);
      setFilters((prev) => ({ ...prev, month: val + 1 }));
    }
    if (type === "year") {
      setFilters((prev) => ({ ...prev, year: val }));
    }
  }, []);

  const onSubmit = (data: any) => {
    setSelectedBadgeId(data.badgeId?.value);
  };

  useEffect(() => {
    if (session?.user && session?.badges) {
      const badgePreselect = session.badges.find(
        (v) => v.id === session.user.badgeId,
      );
      if (badgePreselect) {
        setValue("badgeId", {
          label: badgePreselect.code,
          value: badgePreselect.id,
        });
      }
    }
  }, [session?.user, session?.badges, setValue]);

  return {
    report,
    currencyOptions,
    control,
    handleSubmit,
    onSubmit,
    filters,
    monthIndex,
    handleChangeSlideStepper,
    periodMode,
    setPeriodMode,
  };
}
