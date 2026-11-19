import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useParams } from "next/navigation";
import { toast } from "react-toastify";

import { paymentsSchema } from "@/share/validation";

import {
  useGetApiPlannedPaymentsId,
  useDeleteApiPlannedPaymentsId,
  usePutApiPlannedPaymentsId,
  usePostApiPlannedPayments,
} from "@@@/endpoints/planned-payment/planned-payment";
import { useGetApiAccounts } from "@@@/endpoints/account/account";
import { useGetApiCategories } from "@@@/endpoints/category/category";
import { useGetApiInvestments } from "@@@/endpoints/investment/investment";
import { useSession } from "@/share/components/SessionProvider";
import { GetApiPlannedPaymentsId200 } from "@@@/domain/models";

export default function usePaymentsCreateViewModel() {
  const router = useRouter();
  const param = useParams();

  const { session } = useSession();
  const user = session?.user;

  const [title, setTitle] = useState("Creacion de Pagos");
  const [listAccounts, setListAccounts] = useState<any>([]);
  const [listCategories, setListCategories] = useState<any>([]);
  const [listInvestments, setListInvestments] = useState<any>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { handleSubmit, control, reset, watch, formState: { errors } } = useForm({
    resolver: zodResolver(paymentsSchema),
    defaultValues: {
      account: undefined,
      category: undefined,
      investment: undefined,
      addWithdrawal: false,
      description: "",
      endDate: "",
      startDate: undefined,
      amount: "" as any,
      specificDay: 1,
    },
  });

  const mutation = usePostApiPlannedPayments();

  const mutationEdit = usePutApiPlannedPaymentsId();

  const mutationDelete = useDeleteApiPlannedPaymentsId();

  const { data } = useGetApiPlannedPaymentsId(
    String(param.id),
    {
      query: {
        enabled: !!param.id,
      }
    }
  );

  const { data: dataListAccounts, isError: isErrorAccount } =
    useGetApiAccounts();

  const { data: dataListCategories, isError: isErrorCategory } =
    useGetApiCategories();

  const { data: dataListInvestments, isError: isErrorInvestments } =
    useGetApiInvestments();

  const onSubmit = (data: any) => {
    try {
      setIsSubmitting(true);
      const formData = {
        amount: Number(data.amount),
        specificDay: Number(data.specificDay),
        description: data.description ? data.description : null,
        categoryId: data.category ? data.category.value : 0,
        accountId: data.account.value,
        startDate: new Date(data.startDate).toISOString(),
        endDate: data.endDate ? new Date(data.endDate).toISOString() : null,
        ...(data.investment !== undefined && {
          investmentId: data.investment ? data.investment.value : null,
        }),
        addWithdrawal: Boolean(data.addWithdrawal),
      };
      if (param.id) {
        mutationEdit.mutate(
          {
            data: formData,
            id: String(param.id),
          },
          {
            onSuccess: (data) => {
              toast.success("Pago editado correctamente");
              router.back();
            },
            onError: (error) => {
              toast.error(error.message);
              setIsSubmitting(false);
            },
          }
        );
      } else {
        mutation.mutate(
          {
            data: formData,
          },
          {
            onSuccess: (data) => {
              toast.success("Pago creado correctamente");
              router.back();
            },
            onError: (error) => {
              toast.error(error.message);
              setIsSubmitting(false);
            },
          }
        );
      }
    } catch (e: any) {
      console.error("Error formatting form data:", e);
      toast.error("Error al procesar las fechas del formulario");
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    setIsSubmitting(true);
    mutationDelete.mutate(
      { id: String(param.id) },
      {
        onSuccess: (data) => {
          toast.success("Pago eliminado correctamente");
          router.back();
        },
        onError: (error) => {
          toast.error(error.message);
          setIsSubmitting(false);
        },
      }
    );
  };

  useEffect(() => {
    if (!user) {
      router.push("/login");
    } else if (param.id) {
      setTitle("Edicion de Pagos");
    }
  }, [user, param.id, router]);

  useEffect(() => {
    if (data) {
      const paymentData = data as any;
      reset({
        account: paymentData.account
          ? {
              value: paymentData.account.id,
              label: `${paymentData.account.name} - ${paymentData.account.badge?.code}`,
            }
          : undefined,
        category: paymentData.category
          ? {
              value: paymentData.category.id,
              label: paymentData.category.name,
            }
          : undefined,
        investment: paymentData.investment?.id
          ? {
              value: paymentData.investment.id,
              label: `${paymentData.investment.name}${paymentData.investment.badge?.code ? ` (${paymentData.investment.badge.code})` : ""}`,
            }
          : undefined,
        addWithdrawal: Boolean(paymentData.addWithdrawal),
        description: paymentData.description ? paymentData.description : "",
        endDate: paymentData.endDate ? paymentData.endDate.split("T")[0] : "",
        startDate: paymentData.startDate.split("T")[0],
        amount: paymentData.amount,
        specificDay: paymentData.specificDay,
      });
    }
  }, [data]);

  useEffect(() => {
    if (dataListAccounts && dataListAccounts.content) {
      setListAccounts(
        dataListAccounts.content
          .filter((v) => !v.deletedAt)
          .map((account) => {
            return {
              label: account.name + " - " + account.badge?.code,
              value: account.id,
              badgeId: account.badge.id,
            };
          })
      );
    }
  }, [dataListAccounts]);

  useEffect(() => {
    if (dataListCategories && Array.isArray(dataListCategories.content)) {
      setListCategories(
        dataListCategories.content.map((category) => {
          return {
            label: category.name,
            value: category.id,
            icon: category.icon,
            color: category.color,
          };
        })
      );
    }
  }, [dataListCategories]);

  useEffect(() => {
    if (dataListInvestments && Array.isArray(dataListInvestments.content)) {
      setListInvestments(
        dataListInvestments.content.map((investment) => {
          return {
            label: `${investment.name}${investment.badge?.code ? ` (${investment.badge.code})` : ""}`,
            value: investment.id,
          };
        })
      );
    }
  }, [dataListInvestments]);

  return {
    handleSubmit,
    onSubmit,
    control,
    title,
    listCategories,
    listAccounts,
    listInvestments,
    handleDelete,
    isSubmitting,
    watch,
    errors,
  };
}
