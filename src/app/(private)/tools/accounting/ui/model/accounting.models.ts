import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { useGetApiReportsAccountingSuspense } from "@@@/endpoints/report/report";
import type { GetApiReportsAccountingHeritageValuation } from "@@@/domain/models/getApiReportsAccountingHeritageValuation";
import { authClient } from "@/share/lib/auth-client";
import {
  exportAccountingToPdf,
  exportAccountingToXlsx,
} from "@/share/helpers/accountingExport";

export type AccountingTab = "pyg" | "balance";

export interface AccountingCurrencyOption {
  label: string;
  value: string;
}

export default function useAccountingViewModel() {
  const { data: session } = authClient.useSession();

  const currencyOptions = useMemo<AccountingCurrencyOption[]>(
    () =>
      (session?.badges ?? []).map((v) => ({
        label: String(v.code),
        value: String(v.id),
      })),
    [session?.badges]
  );

  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | undefined>(
    undefined
  );
  const [heritageValuation, setHeritageValuation] =
    useState<GetApiReportsAccountingHeritageValuation>("comercial");
  const [activeTab, setActiveTab] = useState<AccountingTab>("pyg");

  const defaultBadgeId = session?.user?.badgeId ?? undefined;
  const activeBadgeId = selectedBadgeId ?? defaultBadgeId;

  const { control, handleSubmit, setValue } = useForm<{
    badgeId: AccountingCurrencyOption | null;
  }>({
    defaultValues: {
      badgeId: null,
    },
  });

  useEffect(() => {
    if (session?.user && session?.badges) {
      const preselected = session.badges.find(
        (v) => v.id === (selectedBadgeId ?? session.user.badgeId)
      );
      if (preselected) {
        setValue("badgeId", {
          label: String(preselected.code),
          value: String(preselected.id),
        });
      }
    }
  }, [session?.user, session?.badges, selectedBadgeId, setValue]);

  const { data: report } = useGetApiReportsAccountingSuspense({
    year,
    ...(activeBadgeId ? { badgeId: activeBadgeId } : {}),
    heritageValuation,
  });

  const handleChangeYear = useCallback((val: number) => {
    setYear(val);
  }, []);

  const handleSubmitBadge = useCallback(
    (data: { badgeId: AccountingCurrencyOption | null }) => {
      setSelectedBadgeId(data.badgeId?.value);
    },
    []
  );

  const handleExportXlsx = useCallback(() => {
    try {
      exportAccountingToXlsx(report);
      toast.success("Reporte Excel (.xlsx) descargado correctamente.");
    } catch (err) {
      console.error(err);
      toast.error("No se pudo generar el archivo Excel.");
    }
  }, [report]);

  const handleExportPdf = useCallback(() => {
    try {
      exportAccountingToPdf(report);
      toast.success("Reporte PDF (.pdf) descargado correctamente.");
    } catch (err) {
      console.error(err);
      toast.error("No se pudo generar el archivo PDF.");
    }
  }, [report]);

  return {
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
  };
}
