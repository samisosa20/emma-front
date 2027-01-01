"use client";
import React, { Suspense } from "react";
import useComponents from "@/share/components";
import Accounting from "./ui/view/Accounting";
import useAccountingViewModel from "./ui/model/accounting.models";

function AccountingContainer() {
  const props = useAccountingViewModel();
  return <Accounting {...props} />;
}

export default function Page() {
  const { Loading } = useComponents();

  return (
    <Suspense fallback={<Loading />}>
      <AccountingContainer />
    </Suspense>
  );
}
