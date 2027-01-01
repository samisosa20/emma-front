"use client";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useParams } from "next/navigation";
import { toast } from "react-toastify";

import { budgetSchema } from "@/share/validation";

import { useGetApiCategories } from "@@@/endpoints/category/category";
import {
  useGetApiBudgetsId,
  usePostApiBudgets,
  usePutApiBudgetsId,
  useDeleteApiBudgetsId,
} from "@@@/endpoints/budget/budget";
import { authClient } from "@/share/lib/auth-client";

export default function useBudgetsCreateViewModel() {
  const router = useRouter();
  const param = useParams();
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
  const [defaultYear] = useState(() => new Date().getFullYear().toString());

  const { handleSubmit, control, reset } = useForm({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      periodId: "",
      amount: 0,
      year: defaultYear,
      categoryId: undefined,
      badgeId: undefined,
    },
  });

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
      categoryId: data.categoryId.value,
      badgeId: data.badgeId.value,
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
            setIsLoading(false);
            toast.success("Presupuesto actualizado correctamente");
            router.back();
          },
          onError: () => {
            setIsLoading(false);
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
            toast.success("Presupuesto creado correctamente");
            router.back();
            setIsLoading(false);
          },
          onError: () => {
            setIsLoading(false);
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
        ? dataListCategories.content.map((category) => ({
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
  };
}
