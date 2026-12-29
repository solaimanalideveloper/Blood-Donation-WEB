"use client";

import { Suspense } from "react";
import { PaymentStatusPage } from "@/app/payment-status";

export default function PaymentStatusRoute() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-600">Loading payment status...</div>}>
      <PaymentStatusPage />
    </Suspense>
  );
}
