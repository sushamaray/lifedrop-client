
"use client";

import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";

import EditDonationRequestPage from "./edit-form";

function EditRequestLoading() {
  return (
    <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
      <div className="flex flex-col items-center gap-4">
        <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />

        <p className="text-sm text-[#64748B]">
          Loading donation request...
        </p>
      </div>
    </main>
  );
}

export default function EditDonationRequestRoute() {
  return (
    <Suspense fallback={<EditRequestLoading />}>
      <EditDonationRequestPage />
    </Suspense>
  );
}