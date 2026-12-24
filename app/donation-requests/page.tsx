"use client";

import { Suspense } from "react";
import { DonationRequestsPage } from "../donation-requests";

export default function DonationRequestsRoute() {
  return (
    <Suspense fallback={<p className="p-8 text-center">Loading donation requests...</p>}>
      <DonationRequestsPage />
    </Suspense>
  );
}
