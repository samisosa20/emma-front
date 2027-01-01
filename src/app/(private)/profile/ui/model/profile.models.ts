import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";

import { AuthUseCase } from "@@/application/auth.use-case";
import { AuthApiAdapter } from "@@/infrastructure/auth-api.adapter";

import { customConfigHeader } from "@/share/helpers";
import { paramsProfileSchema, destroyAccountSchema } from "@/share/validation";
import type { DestroyAccountSchema } from "@/share/validation";

import {
  useGetApiAuthProfileSuspense,
  usePatchApiAuthBaseBadge,
} from "@@@/endpoints/auth/auth";
import { authClient } from "@/share/lib/auth-client";

export default function useProfileViewModel() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const user = session?.user || {
    email: "",
    name: "",
    image: "",
    isConfirmed: true,
  };

  const currencyOptions = useMemo(
    () =>
      (session?.badges ?? []).map((v) => ({
        label: String(v.code),
        value: String(v.id),
      })),
    [session?.badges],
  );
  const verify = Boolean(user?.isConfirmed);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { handleSubmit, control, reset } = useForm({
    resolver: zodResolver(paramsProfileSchema),
  });

  const {
    handleSubmit: handleSubmitDestroy,
    control: controlDestroy,
    setError,
  } = useForm({
    resolver: zodResolver(destroyAccountSchema),
  });

  const { isLoading, data, isError } = useGetApiAuthProfileSuspense();
  const updateBaseBadgeMutation = usePatchApiAuthBaseBadge();

  const mutationDestroy = useMutation({
    mutationFn: async () => {
      const user = localStorage.getItem("fiona-user");
      if (user) {
        const { destroyProfile } = new AuthUseCase(
          new AuthApiAdapter({
            baseUrl: "/api",
            customConfig: customConfigHeader(),
          }),
        );
        const result = await destroyProfile();
        if (result.error) {
          toast.error(result.message);
          setIsSubmitting(true);
          return;
        }
        toast.success(result.message);
        localStorage.removeItem("fiona-user");
        router.push("/login");
      }
    },
  });

  const mutationResendVerify = useMutation({
    mutationFn: async () => {
      const { postResendVerify } = new AuthUseCase(
        new AuthApiAdapter({
          baseUrl: "/api",
          customConfig: customConfigHeader(),
        }),
      );
      const result = await postResendVerify(user?.email);

      if (result.error) {
        toast.error(result.message);
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
      toast.success(result.message);
    },
  });

  const onSubmitDestroy = (data: DestroyAccountSchema) => {
    if (data.email !== user?.email) {
      setError("email", {
        type: "custom",
        message: "El texto ingresado no coincide con el solicitado",
      });
    } else {
      setIsSubmitting(true);
      mutationDestroy.mutate();
    }
  };

  const onSubmit = (formData: any) => {
    const selectedBadgeId =
      typeof formData.badgeId === "object" && formData.badgeId !== null
        ? String(formData.badgeId.value)
        : String(formData.badgeId ?? "");

    if (!selectedBadgeId) {
      toast.error("Selecciona una moneda válida");
      return;
    }

    setIsSubmitting(true);
    updateBaseBadgeMutation.mutate(
      { data: { badgeId: selectedBadgeId } },
      {
        onSuccess: (res) => {
          const savedUser = localStorage.getItem("fiona-user");
          if (savedUser) {
            try {
              const profile = JSON.parse(savedUser);
              profile.badgeId = selectedBadgeId;
              localStorage.setItem("fiona-user", JSON.stringify(profile));
            } catch {
              // ignore localStorage parse error
            }
          }
          toast.success(
            `Moneda por defecto actualizada a ${res.badge?.code ?? "nueva moneda"}`,
          );
          queryClient.invalidateQueries();
          setIsSubmitting(false);
        },
        onError: () => {
          toast.error("No se pudo actualizar la moneda por defecto");
          setIsSubmitting(false);
        },
      },
    );
  };

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/login");
  };

  const handleClose = () => {
    setIsOpen(!isOpen);
  };

  const handeResendVerify = () => {
    setIsSubmitting(true);
    mutationResendVerify.mutate();
  };

  useEffect(() => {
    if (isError) router.push("/login");
  }, [isError, router]);

  useEffect(() => {
    if (data) {
      const matchedBadge = currencyOptions.find(
        (opt) => opt.value === String(data.badgeId ?? ""),
      );
      reset({
        name: data.name ?? "",
        password: undefined,
        badgeId: matchedBadge ?? String(data.badgeId ?? ""),
      });
    }
  }, [data, currencyOptions, reset]);

  return {
    data,
    isLoading,
    currencyOptions,
    control,
    handleSubmit,
    onSubmit,
    handleLogout,
    isOpen,
    handleClose,
    controlDestroy,
    onSubmitDestroy,
    handleSubmitDestroy,
    user,
    verify,
    handeResendVerify,
    isSubmitting,
  };
}
