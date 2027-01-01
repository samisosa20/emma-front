"use client";
import Budgets from "./ui/view/Budgets";
import useBudgetsViewModel from "./ui/model/budgets.models";

const Page = () => {
  const vm = useBudgetsViewModel({ initialMode: "monthly" });

  return (
    <Budgets
      data={vm.data}
      isLoading={vm.isLoading}
      isError={vm.isError}
      onRetry={() => vm.refetch()}
      periodMode={vm.periodMode}
      setPeriodMode={vm.setPeriodMode}
      year={vm.year}
      setYear={vm.setYear}
      availableYears={vm.availableYears}
      month={vm.month}
      setMonth={vm.setMonth}
      expandedKey={vm.expandedKey}
      toggleExpand={vm.toggleExpand}
      search={vm.search}
      setSearch={vm.setSearch}
      isSyncingFx={vm.isSyncingFx}
      onAutoSyncFx={vm.onAutoSyncFx}
      editingFxBadge={vm.editingFxBadge}
      manualRateInput={vm.manualRateInput}
      setManualRateInput={vm.setManualRateInput}
      isFetchingFxRate={vm.isFetchingFxRate}
      onOpenFxModal={vm.onOpenFxModal}
      onCloseFxModal={vm.onCloseFxModal}
      onFetchAutoRateForModal={vm.onFetchAutoRateForModal}
      onSaveManualFx={vm.onSaveManualFx}
    />
  );
};

export default Page;
