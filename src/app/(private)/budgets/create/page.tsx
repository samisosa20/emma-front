"use client";
import BudgetCreate from "./ui/view/BudgetCreate";

import useBudgetsCreateViewModel from "./ui/model/budgetsCreate.models";

const Page = () => {
  const {
    handleSubmit,
    onSubmit,
    control,
    title,
    currencyOptions,
    periodsOptions,
    listCategories,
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
  } = useBudgetsCreateViewModel();
  return (
    <BudgetCreate
      handleSubmit={handleSubmit}
      onSubmit={onSubmit}
      control={control}
      title={title}
      currencyOptions={currencyOptions}
      periodsOptions={periodsOptions}
      listCategories={listCategories}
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
