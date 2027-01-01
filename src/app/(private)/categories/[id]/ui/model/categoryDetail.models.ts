"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";

import {
  useGetApiCategoriesId,
  usePutApiCategoriesId,
  useDeleteApiCategoriesId,
} from "@@@/endpoints/category/category";
import { useGetApiMovements } from "@@@/endpoints/movement/movement";
import { useGetApiReportsCategoryIdStats } from "@@@/endpoints/report/report";
import { GetApiMovements200ContentItem } from "@@@/domain/models";
import { toast } from "react-toastify";
import { authClient } from "@/share/lib/auth-client";

const EMPTY_CURRENCIES: never[] = [];
let cachedCurrenciesRaw: string | null = null;
let cachedCurrenciesParsed: any[] = EMPTY_CURRENCIES;

const getClientCurrencies = () => {
  try {
    const raw = localStorage.getItem("fiona-user");
    if (raw !== cachedCurrenciesRaw) {
      cachedCurrenciesRaw = raw;
      cachedCurrenciesParsed = raw ? JSON.parse(raw).currencies || EMPTY_CURRENCIES : EMPTY_CURRENCIES;
    }
    return cachedCurrenciesParsed;
  } catch {
    return EMPTY_CURRENCIES;
  }
};

export default function useCategoryDetailViewModel() {
  const param = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currencyParams = searchParams.get("c");

  const { data: session } = authClient.useSession();

  const [isChecked, setIsChecked] = useState(true);
  const [search, setSearch] = useState("");
  const groupsOptions = useMemo(
    () =>
      (session?.groupCategories ?? []).map((g) => ({
        value: g.id,
        label: String(g.name),
      })),
    [session?.groupCategories],
  );
  const [, setFilters] = useState({
    badge_id: currencyParams,
  });
  const [currency, setCurrency] = useState("");
  const [page, setPage] = useState(1);
  const [listMovements, setListMovement] = useState<
    GetApiMovements200ContentItem[]
  >([]);
  const [prevMovementsKey, setPrevMovementsKey] = useState<{
    content: GetApiMovements200ContentItem[] | undefined;
    page: number;
  }>({ content: undefined, page: 1 });

  const { handleSubmit: handleFilterSubmit, control: controlFilters } =
    useForm();

  const {
    isLoading: isLoadingCategory,
    data,
    isError,
    refetch: refetchCategory,
  } = useGetApiCategoriesId(String(param.id), {
    query: {
      queryKey: ["categoryDetail", param.id ?? 0],
    },
  });

  const {
    reset,
    watch,
    setValue,
    control: controlEdit,
    handleSubmit: handleSubmitEdit,
  } = useForm();

  const mutationEdit = usePutApiCategoriesId();
  const mutationDelete = useDeleteApiCategoriesId();

  useEffect(() => {
    if (data) {
      const resetData = { ...data } as any;
      if (data.groupId && groupsOptions.length > 0) {
        const matched = groupsOptions.find(
          (g: any) => g.value === data.groupId,
        );
        if (matched) {
          resetData.groupId = matched;
        }
      }
      reset(resetData);
    }
  }, [data, groupsOptions, reset]);

  const onEditSubmit = (formData: any) => {
    const id = Array.isArray(param.id) ? param.id[0] : param.id;
    const payload = {
      ...formData,
      groupId:
        typeof formData.groupId === "object" && formData.groupId
          ? formData.groupId.value
          : formData.groupId,
    };
    mutationEdit.mutate(
      {
        id: String(id),
        data: payload,
      },
      {
        onSuccess: (_result) => {
          toast.success("Categoría actualizada");
          refetchCategory();
        },
      },
    );
  };

  const handleDelete = () => {
    const id = Array.isArray(param.id) ? param.id[0] : param.id;
    if (id) {
      mutationDelete.mutate(
        {
          id: String(id),
        },
        {
          onSuccess: () => {
            toast.success("Categoría eliminada");
            router.push("/categories");
          },
        },
      );
    }
  };

  const { isLoading: isLoadingBalance, data: dataBalance } =
    useGetApiReportsCategoryIdStats(String(param.id));
  const isLoading = isLoadingCategory || isLoadingBalance;

  const {
    isLoading: loadingMovement,
    data: dataMovements,
  } = useGetApiMovements({
    categoryId: String(param.id),
    page: page.toString(),
  });

  const handleToggle = () => {
    setSearch("");
    setIsChecked(!isChecked);
  };

  const onSubmit = (data: any) => {
    setFilters({ ...data, badge_id: data.badge_id?.value });
    setCurrency(data?.badge_id?.label);
  };

  useEffect(() => {
    if (isError) router.push("/login");
  }, [isError, router]);

  const currencyOptions = useSyncExternalStore(
    () => () => {},
    getClientCurrencies,
    () => EMPTY_CURRENCIES,
  );

  if (
    dataMovements?.content &&
    (prevMovementsKey.content !== dataMovements.content ||
      prevMovementsKey.page !== page)
  ) {
    setPrevMovementsKey({ content: dataMovements.content, page });
    const combinedUniqueMovements = new Set([
      ...(page > 1 ? listMovements : []),
      ...dataMovements.content,
    ]);
    setListMovement(Array.from(combinedUniqueMovements));
  }

  return {
    isLoading,
    data,
    setSearch,
    handleToggle,
    search,
    isChecked,
    currencyOptions,
    controlFilters,
    controlEdit,
    onSubmit,
    handleFilterSubmit,
    currency,
    loadingMovement,
    listMovements,
    meta: dataMovements?.meta,
    page,
    setPage,
    dataBalance,
    watch,
    setValue,
    handleSubmitEdit,
    onEditSubmit,
    handleDelete,
    groupsOptions,
  };
}
