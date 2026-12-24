"use client";

import { Suspense } from "react";
import { SearchDonorsPage } from "../search-donors";

export default function SearchDonorsRoute() {
  return (
    <Suspense fallback={<p className="p-8 text-center">Loading donor search...</p>}>
      <SearchDonorsPage />
    </Suspense>
  );
}
