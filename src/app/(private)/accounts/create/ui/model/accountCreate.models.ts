"use client";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useParams } from "next/navigation";
import { toast } from "react-toastify";

import { accountSchema } from "@/share/validation";

import { useQueryClient } from "@tanstack/react-query";
import {
  useGetApiAccountsId,
  useDeleteApiAccountsId,
  usePostApiAccounts,
  usePutApiAccountsId,
  usePatchApiAccountsIdRestore,
  usePatchApiAccountsIdDesactivate,
} from "@@@/endpoints/account/account";
import { useSession } from "@/share/components/SessionProvider";
import { authClient } from "@/share/lib/auth-client";

const useAccountCreate = () => {
  const router = useRouter();
  const param = useParams();
  const queryClient = useQueryClient();
  const { session: contextSession } = useSession();
  const { data: clientSession } = authClient.useSession();
  const session = (contextSession || clientSession) as any;

  const typeOptions = useMemo(
    () =>
      (session?.accountTypes || []).map((v: any) => ({
        label: String(v.name),
        value: String(v.id),
      })),
    [session?.accountTypes],
  );
  const [isDesactivateOverride, setIsDesactivate] = useState<boolean | null>(null);
  const currencyOptions = useMemo(
    () =>
      (session?.badges || []).map((v: any) => ({
        label: String(v.code),
        value: String(v.id),
      })),
    [session?.badges],
  );
  const title = param.id ? "Edicion de Cuentas" : "Creacion de Cuentas";

  const { handleSubmit, control, reset, setValue } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: "",
      description: "",
      typeId: "",
      badgeId: undefined,
      initAmount: "",
      limit: "",
      interest: "",
    },
  });

  const watchType = useWatch({ control, name: "typeId" });
  const watchBadgeId = useWatch({ control, name: "badgeId" });

  const defaultBadge = useMemo(
    () =>
      (session?.badges || []).find(
        (v: any) => v.id === session?.user?.badgeId,
      ) ??
      (session?.badges || []).find((v: any) => v.code === "USD") ??
      (session?.badges || [])[0] ??
      null,
    [session?.badges, session?.user?.badgeId],
  );

  const mutation = usePostApiAccounts();

  const mutationEdit = usePutApiAccountsId();

  const mutationDelete = useDeleteApiAccountsId();

  const mutationDesactive = usePatchApiAccountsIdDesactivate();

  const mutationRestore = usePatchApiAccountsIdRestore();

  const { data } = useGetApiAccountsId(String(param?.id || ""), {
    query: {
      enabled: !!param?.id,
    },
  });

  const isDesactivate = isDesactivateOverride ?? Boolean(data?.deletedAt);

  const onSubmit = (data: any) => {
    const formData = {
      name: String(data.name || "").trim(),
      description: data.description ? String(data.description) : "",
      typeId: String(data.typeId),
      badgeId: String(data.badgeId?.value ?? data.badgeId),
      initAmount: Number(data.initAmount || 0),
      limit: data.limit ? Number(data.limit) : 0,
    };
    if (param.id) {
      mutationEdit.mutate(
        {
          id: String(param.id),
          data: formData,
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries();
            toast.success("Cuenta actualizada correctamente");
            router.push("/accounts");
          },
          onError: (error: any) => {
            const errMsg =
              error?.response?.data?.message ||
              error?.message ||
              "Error al actualizar la cuenta";
            toast.error(Array.isArray(errMsg) ? errMsg.join(", ") : errMsg);
          },
        }
      );
    } else {
      mutation.mutate(
        {
          data: formData,
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries();
            toast.success("Cuenta creada correctamente");
            router.push("/accounts");
          },
          onError: (error: any) => {
            const errMsg =
              error?.response?.data?.message ||
              error?.message ||
              "Error al crear la cuenta";
            toast.error(Array.isArray(errMsg) ? errMsg.join(", ") : errMsg);
          },
        }
      );
    }
  };

  const handleDelete = () => {
    if (isDesactivate) {
      mutationDelete.mutate(
        {
          id: String(param.id),
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries();
            toast.success("Cuenta eliminada correctamente");
            router.push("/accounts");
          },
          onError: (error: any) => {
            toast.error(error?.message || "Error al eliminar la cuenta");
          },
        }
      );
    } else {
      mutationDesactive.mutate(
        {
          id: String(param.id),
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries();
            toast.success("Cuenta desactivada correctamente");
            setIsDesactivate(true);
          },
          onError: (error: any) => {
            toast.error(error?.message || "Error al desactivar la cuenta");
          },
        }
      );
    }
  };

  const handleReActivate = () => {
    mutationRestore.mutate(
      {
        id: String(param.id),
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries();
          toast.success("Cuenta reactivada correctamente");
          setIsDesactivate(false);
        },
        onError: (error: any) => {
          toast.error(error?.message || "Error al reactivar la cuenta");
        },
      }
    );
  };

  useEffect(() => {
    if (!param.id && defaultBadge && !watchBadgeId) {
      setValue("badgeId", {
        label: String(defaultBadge.code),
        value: String(defaultBadge.id),
      });
    }
  }, [param.id, defaultBadge, watchBadgeId, setValue]);

  useEffect(() => {
    if (!param.id && !watchType && typeOptions.length > 0) {
      const generalType =
        typeOptions.find((t: { label: string; value: string }) =>
          /general/i.test(t.label),
        ) ?? typeOptions[0];
      if (generalType) {
        setValue("typeId", generalType.value);
      }
    }
  }, [param.id, watchType, typeOptions, setValue]);

  useEffect(() => {
    if (data) {
      reset({
        name: data?.name,
        description: data?.description ?? "",
        typeId: data?.type?.id,
        badgeId: {
          label: data?.badge?.code,
          value: data?.badge?.id,
        },
        initAmount: data?.initAmount?.toString(),
      });
    }
  }, [data, reset]);

  const isSubmitting =
    mutation.isPending ||
    mutationEdit.isPending ||
    mutationDelete.isPending ||
    mutationDesactive.isPending ||
    mutationRestore.isPending;

  return {
    handleSubmit,
    onSubmit,
    control,
    typeOptions,
    currencyOptions,
    title,
    handleDelete,
    handleReActivate,
    isDesactivate,
    watchType,
    isSubmitting,
  };
};

export default useAccountCreate;
