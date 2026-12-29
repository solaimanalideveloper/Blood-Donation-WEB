"use client";

import { Suspense } from "react";
import { PaymentCheckoutPage } from "@/app/payment-checkout";

export default function PaymentCheckoutRoute() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-600">Preparing checkout...</div>}>
      <PaymentCheckoutPage />
    </Suspense>
  );
}
