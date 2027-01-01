import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm } from "react-hook-form";

import { useGetApiAccountsId } from "@@@/endpoints/account/account";
import { useGetApiMovements } from "@@@/endpoints/movement/movement";
import { useGetApiEvents } from "@@@/endpoints/event/event";
import { useGetApiReportsAccountIdBalance } from "@@@/endpoints/report/report";
import { GetApiMovements200ContentItem } from "@@@/domain/models";

const useAccount = () => {
  const param = useParams();

  const router = useRouter();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [listMovements, setListMovement] = useState<
    GetApiMovements200ContentItem[]
  >([]);
  const [prevMovementsKey, setPrevMovementsKey] = useState<{
    content: GetApiMovements200ContentItem[] | undefined;
    page: number;
  }>({ content: undefined, page: 1 });
  const [, setFilters] = useState({
    event_id: null,
    start_date: null,
    end_date: null,
    category: null,
    amount: null,
    description: null,
  });

  const { handleSubmit, control, reset } = useForm({
    defaultValues: {
      event_id: null,
      start_date: null,
      end_date: null,
      category: null,
      amount: null,
      description: null,
    },
  });

  const {
    isLoading: isLoadingAccount,
    data,
    isError,
  } = useGetApiAccountsId(String(param.id));
  const { isLoading: isLoadingBalance, data: dataBalance } =
    useGetApiReportsAccountIdBalance(String(param.id));
  const isLoading = isLoadingAccount || isLoadingBalance;

  const {
    isLoading: loadingMovement,
    data: dataMovements,
  } = useGetApiMovements({
    accountId: String(param.id),
    page: page.toString(),
  });

  const { data: dataListEvents, isError: isErrorEvents } = useGetApiEvents();

  /**
   * ⚡ Bolt Optimization: Stabilize form submission callback.
   */
  const onSubmit = useCallback((data: any) => {
    setPage(1);
    setFilters(data);
  }, []);

  /**
   * ⚡ Bolt Optimization: Stabilize reset callback.
   */
  const handleResetFilters = useCallback(() => {
    reset({
      event_id: null,
      start_date: null,
      end_date: null,
      category: null,
      amount: null,
      description: null,
    });
    setPage(1);
    setFilters({
      event_id: null,
      start_date: null,
      end_date: null,
      category: null,
      amount: null,
      description: null,
    });
  }, [reset]);

  useEffect(() => {
    if (isError || isErrorEvents) router.push("/login");
  }, [isError, isErrorEvents, router]);

  /**
   * ⚡ Bolt Optimization: Memoize events list.
   * 🎯 Problem: Transforming API data in a useEffect causes an extra render cycle.
   * 📊 Impact: Derived data is available immediately when dataListEvents arrives.
   */
  const listEvents = useMemo(() => {
    if (!dataListEvents?.content) return [];
    return dataListEvents.content.map((event) => ({
      label: event.name,
      value: event.id,
    }));
  }, [dataListEvents]);

  /**
   * ⚡ Bolt Optimization: Optimized transaction list synchronization.
   * 🎯 Problem: Adding listMovements to dependencies caused an infinite loop.
   * 📊 Impact: Uses functional updates to append data without re-triggering the effect.
   */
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
    data,
    isLoading,
    search,
    setSearch,
    control,
    handleSubmit,
    onSubmit,
    listEvents,
    handleResetFilters,
    setPage,
    listMovements,
    loadingMovement,
    meta: dataMovements?.meta,
    dataBalance,
  };
};

export default useAccount;
