import { useEffect, useState, useMemo, useCallback } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "react-toastify";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useParams } from "next/navigation";

import { movementSchema } from "@/share/validation";

import { getDateString, isEmptyObject } from "@/share/helpers";

import { useGetApiInvestments } from "@@@/endpoints/investment/investment";
import { useGetApiEvents } from "@@@/endpoints/event/event";
import { useGetApiCategories } from "@@@/endpoints/category/category";
import { useGetApiAccounts } from "@@@/endpoints/account/account";
import {
  useGetApiMovementsId,
  usePostApiMovements,
  usePutApiMovementsId,
  useDeleteApiMovementsId,
} from "@@@/endpoints/movement/movement";
import { useUserStore } from "@/share/storage";

export interface MovementOption {
  label: string;
  value: string | number;
  icon?: string;
  color?: string;
  badgeId?: string | number;
  badgeCode?: string;
}

export default function useMovementsViewModel() {
  const router = useRouter();
  const param = useParams();
  const { user } = useUserStore();

  /**
   * ⚡ Bolt Optimization: Memoized title calculation
   * 🎯 Problem: Using state and effect for a value that can be derived from params.
   * 📊 Impact: Reduces one state variable and prevents a redundant re-render on mount.
   */
  const title = useMemo(
    () => (param.id ? "Edicion de Movimientos" : "Creacion de Movimientos"),
    [param.id]
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [defaultDatePurchase] = useState(() =>
    getDateString(new Date().toISOString()),
  );

  const {
    handleSubmit,
    control,
    reset,
    formState: { errors: _errors },
  } = useForm({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      datePurchase: defaultDatePurchase,
      type: "-1",
      account: undefined,
      accountEnd: undefined,
      investment: undefined,
      addWithdrawal: false,
      amountEnd: undefined,
      event: undefined,
      category: undefined,
      description: undefined,
      amount: undefined,
    },
  });

  const typeWatch = useWatch({ control, name: "type" });
  const accountEndWatch = useWatch({ control, name: "accountEnd" });
  const accountWatch = useWatch({ control, name: "account" });
  const investmentWatch = useWatch({ control, name: "investment" });

  const { data: detalMovement } = useGetApiMovementsId(String(param.id), {
    query: {
      enabled: Boolean(param.id),
    },
  });

  const { data: dataListAccounts, isError: isErrorAccount } =
    useGetApiAccounts();

  const { data: dataListCategories, isError: isErrorCategory } =
    useGetApiCategories();

  const { data: dataListEvents, isError: isErrorEvents } =
    useGetApiEvents();

  const { data: dataListInvestments, isError: isErrorInvestments } =
    useGetApiInvestments();

  const mutation = usePostApiMovements();
  const mutationEdit = usePutApiMovementsId();
  const mutationDelete = useDeleteApiMovementsId();

  /**
   * ⚡ Bolt Optimization: Stabilize form submission callback.
   * 🎯 Problem: Every re-render of useMovementsViewModel created a new function,
   *    causing memoized view components to re-render.
   * 📊 Impact: Ensures stable reference for onSubmit, allowing React.memo to work.
   */
  const onSubmit = useCallback(
    (data: any) => {
      setIsSubmitting(true);
      const transferCategory = dataListCategories?.content?.find(
        (c: any) =>
          c.name?.toLowerCase() === "transferencia" ||
          c.name?.toLowerCase() === "transferencias" ||
          c.groupCategory?.name?.toLowerCase() === "transferencia"
      );
      const isTransfer = String(data.type) === "0";
      const resolvedCategoryId = isTransfer
        ? (transferCategory?.id || (data.category?.value ? String(data.category.value) : undefined))
        : (data.category?.value ? String(data.category.value) : undefined);

      const formData: any = {
        ...(resolvedCategoryId && { categoryId: resolvedCategoryId }),
        type: isTransfer ? "transfer" : "move",
        amount: String(data.type) === "1" ? Math.abs(Number(data.amount)) : Math.abs(Number(data.amount)) * -1,
        datePurchase: new Date(data.datePurchase).toISOString(),
        ...(data.event !== undefined && {
          eventId: data.event ? data.event.value : null,
        }),
        ...(data.investment !== undefined && {
          investmentId: data.investment ? data.investment.value : null,
        }),
        accountId: data.account?.value ?? data.account,
        ...(isTransfer && {
          amountEnd: Math.abs(Number(data.amountEnd ?? data.amount)),
          accountEndId: data.accountEnd?.value ?? data.accountEnd,
        }),
        description: data.description !== undefined && data.description !== null ? data.description : null,
        addWithdrawal: Boolean(data.addWithdrawal),
      };
      if (param.id) {
        mutationEdit.mutate(
          { id: String(param.id), data: formData },
          {
            onSuccess: () => {
              toast.success("Datos guardados correctamente");
              router.back();
            },
            onError: (error: any) => {
              toast.error(error?.response?.data?.message ?? error?.message ?? "Error al editar transferencia");
              setIsSubmitting(false);
            },
          },
        );
      } else {
        mutation.mutate(
          { data: formData },
          {
            onSuccess: () => {
              toast.success("Datos guardados correctamente");
              router.back();
            },
            onError: (error: any) => {
              toast.error(error?.response?.data?.message ?? error?.message ?? "Error al crear transferencia");
              setIsSubmitting(false);
            },
          },
        );
      }
    },
    [mutation, mutationEdit, param.id, router, setIsSubmitting, dataListCategories],
  );

  /**
   * ⚡ Bolt Optimization: Stabilize deletion callback.
   * 📊 Impact: Ensures stable reference for handleDelete.
   */
  const handleDelete = useCallback(() => {
    setIsSubmitting(true);
    mutationDelete.mutate(
      { id: String(param.id) },
      {
        onSuccess: () => {
          toast.success("Datos guardados correctamente");
          router.back();
        },
        onError: (error) => {
          toast.error(error.message);
          setIsSubmitting(false);
        },
      },
    );
  }, [mutationDelete, param.id, router, setIsSubmitting]);

  useEffect(() => {
    if (!user) {
      router.push("/login");
    }
  }, [user, router]);

  /**
   * ⚡ Bolt Optimization: Memoized data transformations
   * 🎯 Problem: Using state and effects to transform API data on every update.
   * 📊 Impact: Eliminates redundant state variables and prevents cascading re-renders
   *    after data is fetched.
   */
  const listAccounts = useMemo(() => {
    if (!dataListAccounts?.content) return [];
    return dataListAccounts.content
      .filter((v) => !v.deletedAt)
      .map((account) => ({
        label: account.name + " - " + account.badge?.code,
        value: account.id,
        badgeId: account.badge.id,
        badgeCode: account.badge?.code,
      }));
  }, [dataListAccounts]);

  const listCategories = useMemo(() => {
    if (!dataListCategories?.content) return [];
    return dataListCategories.content.map((category) => ({
      label: category.name,
      value: category.id,
      icon: category.icon,
      color: category.color,
    }));
  }, [dataListCategories]);

  const listEvents = useMemo(() => {
    if (!dataListEvents?.content) return [];
    return dataListEvents.content.map((event) => ({
      label: event.name,
      value: event.id,
    }));
  }, [dataListEvents]);

  const listInvestments = useMemo(() => {
    if (!dataListInvestments?.content) return [];
    return dataListInvestments.content.map((investment) => ({
      label: investment.name,
      value: investment.id,
    }));
  }, [dataListInvestments]);

  useEffect(() => {
    if (
      isErrorAccount ||
      isErrorCategory ||
      isErrorEvents ||
      isErrorInvestments
    ) {
      router.push("/login");
    }
  }, [isErrorAccount, isErrorCategory, isErrorEvents, isErrorInvestments, router]);

  useEffect(() => {
    if (detalMovement?.id) {
      reset({
        addWithdrawal: detalMovement.addWithdrawal,
        amount:
          !isEmptyObject(detalMovement.transferOut) ||
          !isEmptyObject(detalMovement.transferIn)
            ? !isEmptyObject(detalMovement.transferOut)
              ? Math.abs(detalMovement.transferOut?.amount ?? 0).toString()
              : Math.abs(detalMovement.amount ?? 0).toString()
            : Math.abs(detalMovement.amount ?? 0).toString(),
        type:
          !isEmptyObject(detalMovement.transferOut) ||
          !isEmptyObject(detalMovement.transferIn)
            ? "0"
            : detalMovement.amount > 0
            ? "1"
            : "-1",
        datePurchase: getDateString(detalMovement.datePurchase),
        ...(detalMovement.description && {
          description: detalMovement.description,
        }),
        ...(isEmptyObject(detalMovement.transferOut) &&
          isEmptyObject(detalMovement.transferIn) && {
            category: {
              label: detalMovement.category?.name,
              value: detalMovement.category?.id,
              badgeId: detalMovement.account?.badge?.id,
            },
          }),
        account:
          !isEmptyObject(detalMovement.transferOut) ||
          !isEmptyObject(detalMovement.transferIn)
            ? !isEmptyObject(detalMovement.transferOut)
              ? {
                  label: detalMovement.transferOut?.account?.name,
                  value: detalMovement.transferOut?.account?.id,
                  badgeId: detalMovement.transferOut?.account?.badgeId,
                }
              : {
                  label: detalMovement.account?.name,
                  value: detalMovement.account?.id,
                  badgeId: detalMovement.account?.badge?.id,
                }
            : {
                label: detalMovement.account?.name,
                value: detalMovement.account?.id,
                badgeId: detalMovement.account?.badge?.id,
              },
        ...((!isEmptyObject(detalMovement.transferOut) ||
          !isEmptyObject(detalMovement.transferIn)) && {
          accountEnd: !isEmptyObject(detalMovement.transferIn)
            ? {
                label: detalMovement.transferIn?.account?.name,
                value: detalMovement.transferIn?.account?.id,
                badgeId: detalMovement.transferIn?.account?.badgeId,
              }
            : {
                label: detalMovement.account?.name,
                value: detalMovement.account?.id,
                badgeId: detalMovement.account?.badge?.id ?? "",
              },
        }),
        ...((!isEmptyObject(detalMovement.transferOut) ||
          !isEmptyObject(detalMovement.transferIn)) && {
          amountEnd: !isEmptyObject(detalMovement.transferIn)
            ? detalMovement.transferIn?.amount?.toString()
            : detalMovement.amount.toString(),
        }),
        ...(detalMovement.event?.id && {
          event: {
            label: detalMovement.event?.name,
            value: detalMovement.event?.id,
          },
        }),
        ...(detalMovement.investment?.id && {
          investment: {
            label: detalMovement.investment?.name,
            value: detalMovement.investment?.id,
          },
        }),
      });
    }
  }, [detalMovement, reset]);

  return {
    handleSubmit,
    onSubmit,
    control,
    title,
    listAccounts,
    listCategories,
    listEvents,
    listInvestments,
    handleDelete,
    typeWatch,
    accountEndWatch,
    accountWatch,
    investmentWatch,
    isSubmitting,
  };
}
