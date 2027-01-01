"use client";
import { useParams } from "next/navigation";
import Budgets from "@/app/(private)/budgets/ui/view/Budgets";
import useBudgetsViewModel from "@/app/(private)/budgets/ui/model/budgets.models";
import BudgetCreate from "@/app/(private)/budgets/create/ui/view/BudgetCreate";
import useBudgetsCreateViewModel from "@/app/(private)/budgets/create/ui/model/budgetsCreate.models";

const ConsolidatedYearView = ({ year }: { year: number }) => {
  const vm = useBudgetsViewModel({ initialYear: year, initialMode: "yearly" });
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

const LegacyEditView = () => {
  const vm = useBudgetsCreateViewModel();
  return (
    <BudgetCreate
      handleSubmit={vm.handleSubmit}
      onSubmit={vm.onSubmit}
      control={vm.control}
      title={vm.title}
      currencyOptions={vm.currencyOptions}
      periodsOptions={vm.periodsOptions}
      handleDelete={vm.handleDelete}
      listCategories={vm.listCategories}
      isLoading={vm.isLoading}
      baseBadgeCode={vm.baseBadgeCode}
      selectedBadgeCode={vm.selectedBadgeCode}
      showFxHint={vm.showFxHint}
      isLoadingFx={vm.isLoadingFx}
      autoFxRate={vm.autoFxRate}
      autoFxSource={vm.autoFxSource}
      autoFxDate={vm.autoFxDate}
      autoFxEstimated={vm.autoFxEstimated}
      isManualFx={vm.isManualFx}
      handleManualFxChange={vm.handleManualFxChange}
      handleResetToAutoFx={vm.handleResetToAutoFx}
    />
  );
};

const Page = () => {
  const params = useParams();
  const idStr = String(params.id ?? "");

  if (/^\d{4}$/.test(idStr)) {
    return <ConsolidatedYearView year={Number(idStr)} />;
  }
  return <LegacyEditView />;
};

export default Page;
