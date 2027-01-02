"use client";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useParams } from "next/navigation";
import { toast } from "react-toastify";

import { budgetSchema } from "@/share/validation";

import { useGetApiCategories } from "@@@/endpoints/category/category";
import {
  useGetApiBudgetsId,
  useGetApiBudgetsFxRate,
  usePostApiBudgets,
  usePutApiBudgetsId,
  useDeleteApiBudgetsId,
} from "@@@/endpoints/budget/budget";
import { authClient } from "@/share/lib/auth-client";

export default function useBudgetsCreateViewModel() {
  const router = useRouter();
  const param = useParams();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();

  const title = param.id ? "Edicion de Presupuesto" : "Creacion de Presupuesto";
  const currencyOptions = useMemo(
    () =>
      (session?.badges ?? []).map((v) => ({
        label: String(v.code),
        value: String(v.id),
      })),
    [session?.badges],
  );
  const periodsOptions = useMemo(
    () =>
      (session?.periods ?? []).map((v) => ({
        label: String(v.name),
        value: String(v.id),
      })),
    [session?.periods],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isManualFx, setIsManualFx] = useState(false);
  const [defaultYear] = useState(() => new Date().getFullYear().toString());

  const { handleSubmit, control, reset, setValue } = useForm({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      periodId: "",
      amount: 0,
      year: defaultYear,
      categoryId: undefined,
      badgeId: undefined,
      isConsolidated: true,
      fxRateUsed: undefined,
    },
  });

  const selectedBadge = useWatch({ control, name: "badgeId" });
  const selectedPeriodId = useWatch({ control, name: "periodId" });
  const baseBadge = useMemo(
    () =>
      (session?.badges ?? []).find((b) => b.id === session?.user?.badgeId) ??
      (session?.badges ?? []).find((b) => b.code === "USD") ??
      (session?.badges ?? [])[0] ??
      null,
    [session?.badges, session?.user?.badgeId],
  );
  const showFxHint = Boolean(
    selectedBadge?.value &&
      baseBadge?.id &&
      String(selectedBadge.value) !== baseBadge.id,
  );

  const { data: fxRateData, isFetching: isLoadingFx } = useGetApiBudgetsFxRate(
    {
      fromBadgeId: selectedBadge?.value ? String(selectedBadge.value) : "",
      ...(baseBadge?.id ? { toBadgeId: baseBadge.id } : {}),
    },
    {
      query: {
        enabled: showFxHint && Boolean(selectedBadge?.value),
      },
    },
  );

  const autoFxRate = fxRateData?.rate ?? null;
  const autoFxSource = fxRateData?.source ?? null;
  const autoFxDate = fxRateData?.fxRateAt ?? null;
  const autoFxEstimated = Boolean(fxRateData?.isEstimated);

  useEffect(() => {
    if (!param.id && !selectedPeriodId && periodsOptions.length > 0) {
      const monthlyPeriod =
        periodsOptions.find((p) => /monthly|mensual/i.test(p.label)) ??
        periodsOptions[0];
      if (monthlyPeriod) {
        setValue("periodId", monthlyPeriod.value);
      }
    }
  }, [param.id, selectedPeriodId, periodsOptions, setValue]);

  useEffect(() => {
    if (!param.id && baseBadge && !selectedBadge) {
      setValue("badgeId", {
        label: String(baseBadge.code),
        value: String(baseBadge.id),
      });
    }
  }, [param.id, baseBadge, selectedBadge, setValue]);

  useEffect(() => {
    if (showFxHint && autoFxRate !== null && !isManualFx && !param.id) {
      setValue("fxRateUsed", autoFxRate);
    }
  }, [showFxHint, autoFxRate, isManualFx, param.id, setValue]);

  const handleManualFxChange = () => {
    setIsManualFx(true);
  };

  const handleResetToAutoFx = () => {
    setIsManualFx(false);
    if (autoFxRate !== null) {
      setValue("fxRateUsed", autoFxRate);
    } else {
      setValue("fxRateUsed", undefined);
    }
  };

  const { data: dataListCategories } = useGetApiCategories();

  const mutation = usePostApiBudgets();

  const mutationEdit = usePutApiBudgetsId();

  const mutationDelete = useDeleteApiBudgetsId();

  const { data } = useGetApiBudgetsId(String(param.id), {
    query: {
      enabled: Boolean(param.id),
    },
  });

  const onSubmit = (data: any) => {
    const formData = {
      ...data,
      amount: Number(data.amount),
      year: Number(data.year),
      categoryId: String(data.categoryId.value),
      badgeId: String(data.badgeId.value),
      isConsolidated: data.isConsolidated !== false,
      ...(data.fxRateUsed !== undefined &&
      data.fxRateUsed !== null &&
      data.fxRateUsed !== ""
        ? { fxRateUsed: Number(data.fxRateUsed) }
        : {}),
    };
    setIsLoading(true);
    if (param.id) {
      mutationEdit.mutate(
        {
          id: String(param.id),
          data: formData,
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries();
            setIsLoading(false);
            toast.success("Presupuesto actualizado correctamente");
            router.back();
          },
          onError: (error: any) => {
            setIsLoading(false);
            toast.error(
              error?.response?.data?.message ||
                error?.message ||
                "Error al actualizar el presupuesto",
            );
          },
        },
      );
    } else {
      mutation.mutate(
        {
          data: formData,
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries();
            toast.success("Presupuesto creado correctamente");
            router.back();
            setIsLoading(false);
          },
          onError: (error: any) => {
            setIsLoading(false);
            toast.error(
              error?.response?.data?.message ||
                error?.message ||
                "Error al crear el presupuesto",
            );
          },
        },
      );
    }
  };

  const handleDelete = () => {
    setIsLoading(true);
    mutationDelete.mutate(
      {
        id: String(param.id),
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries();
          toast.success("Presupuesto eliminado correctamente");
          router.back();
          setIsLoading(false);
        },
        onError: () => {
          setIsLoading(false);
        },
      },
    );
  };

  const listCategories = useMemo(
    () =>
      dataListCategories && Array.isArray(dataListCategories.content)
        ? dataListCategories.content
            .filter((category) => !category.deletedAt)
            .map((category) => ({
              label: category.name,
              value: category.id,
              icon: category.icon,
              color: category.color,
            }))
        : [],
    [dataListCategories],
  );

  useEffect(() => {
    if (data?.id) {
      reset({
        categoryId: { value: data.category?.id, label: data.category?.name },
        amount: data.amount,
        periodId: data.periodId,
        badgeId: { value: data.badge?.id, label: data.badge?.code },
        year: data.year.toString(),
        isConsolidated: data.isConsolidated !== false,
        fxRateUsed: data.fxRateUsed ?? undefined,
      });
    }
  }, [data, reset]);

  return {
    handleSubmit,
    onSubmit,
    control,
    title,
    currencyOptions,
    handleDelete,
    periodsOptions,
    listCategories,
    isLoading,
    baseBadgeCode: baseBadge?.code ?? undefined,
    selectedBadgeCode: selectedBadge?.label ?? undefined,
    showFxHint,
    isLoadingFx,
    autoFxRate,
    autoFxSource,
    autoFxDate,
    autoFxEstimated,
    isManualFx,
    handleManualFxChange,
    handleResetToAutoFx,
  };
}
