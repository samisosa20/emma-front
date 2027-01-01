"use client";
import BudgetCreate from "@/app/(private)/budgets/create/ui/view/BudgetCreate";

import useBudgetCreate from "@/app/(private)/budgets/create/ui/model/budgetsCreate.models";

const Page = () => {
  const {
    handleSubmit,
    onSubmit,
    control,
    title,
    currencyOptions,
    periodsOptions,
    listCategories,
    handleDelete,
    isLoading,
    baseBadgeCode,
    selectedBadgeCode,
    showFxHint,
    isLoadingFx,
    autoFxRate,
    autoFxSource,
    autoFxDate,
    autoFxEstimated,
    isManualFx,
    handleManualFxChange,
    handleResetToAutoFx,
  } = useBudgetCreate();

  return (
    <BudgetCreate
      handleSubmit={handleSubmit}
      onSubmit={onSubmit}
      control={control}
      title={title}
      currencyOptions={currencyOptions}
      periodsOptions={periodsOptions}
      listCategories={listCategories}
      handleDelete={handleDelete}
      isLoading={isLoading}
      baseBadgeCode={baseBadgeCode}
      selectedBadgeCode={selectedBadgeCode}
      showFxHint={showFxHint}
      isLoadingFx={isLoadingFx}
      autoFxRate={autoFxRate}
      autoFxSource={autoFxSource}
      autoFxDate={autoFxDate}
      autoFxEstimated={autoFxEstimated}
      isManualFx={isManualFx}
      handleManualFxChange={handleManualFxChange}
      handleResetToAutoFx={handleResetToAutoFx}
    />
  );
};

export default Page;
