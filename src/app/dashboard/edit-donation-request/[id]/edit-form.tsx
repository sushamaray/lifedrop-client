
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { useSession } from "@/lib/auth-client";
import {
  ApiRequestError,
  authenticatedFetch,
} from "@/lib/authenticated-api";

import {
  ArrowLeft,
  ArrowRight,
  Droplets,
  LoaderCircle,
  Pencil,
  ShieldCheck,
} from "lucide-react";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

interface RequestForm {
  recipientName: string;
  bloodGroup: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

interface OwnDonationRequest extends RequestForm {
  _id: string;
  status: "pending" | "inprogress" | "done" | "canceled";
}

interface OwnRequestsResponse {
  success: boolean;
  data: OwnDonationRequest[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

const inputStyles =
  "h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10";

const labelStyles =
  "mb-2 block text-sm font-semibold text-[#1F2937]";

function isValidId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

function toForm(request: OwnDonationRequest): RequestForm {
  return {
    recipientName: request.recipientName,
    bloodGroup: request.bloodGroup,
    recipientDistrict: request.recipientDistrict,
    recipientUpazila: request.recipientUpazila,
    hospitalName: request.hospitalName,
    fullAddress: request.fullAddress,
    donationDate: request.donationDate,
    donationTime: request.donationTime,
    requestMessage: request.requestMessage,
  };
}

// The backend currently exposes a paginated own-requests
// endpoint rather than a single private request endpoint.
// Search authenticated pages until the requested ID is found.
async function findOwnRequest(
  id: string
): Promise<OwnDonationRequest | null> {
  let page = 1;

  while (true) {
    const response = await authenticatedFetch(
      `/api/donation-requests/my?page=${page}&limit=100`
    );

    if (!response.ok) {
      throw new ApiRequestError(
        response.status === 401
          ? "Your session has expired. Please sign in again."
          : response.status === 403
            ? "You do not have permission to access this request."
            : "Unable to load donation request.",
        response.status
      );
    }

    const result: OwnRequestsResponse =
      await response.json();

    if (
      !result.success ||
      !Array.isArray(result.data) ||
      !result.pagination ||
      !Number.isSafeInteger(result.pagination.totalPages)
    ) {
      throw new Error("Invalid donation request response.");
    }

    const matchedRequest = result.data.find(
      (request) => request._id === id
    );

    if (matchedRequest) {
      return matchedRequest;
    }

    if (page >= result.pagination.totalPages) {
      return null;
    }

    page += 1;
  }
}

export default function EditDonationRequestPage() {
  const router = useRouter();
  const params = useParams();

  const requestId =
    typeof params.id === "string" ? params.id : "";

  const { data: session, isPending } = useSession();

  const user = session?.user;

  const canAccess =
    !isPending &&
    Boolean(session?.session && user) &&
    user?.role === "donor" &&
    user?.status === "active";

  const [form, setForm] = useState<RequestForm | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] =
    useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!isPending && !session?.session) {
      router.replace("/login");
    }
  }, [isPending, session?.session, router]);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!canAccess) {
      setIsLoading(false);
      return;
    }

    if (!isValidId(requestId)) {
      setLoadError("Invalid donation request ID.");
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function loadRequest() {
      setIsLoading(true);
      setLoadError("");

      try {
        const request = await findOwnRequest(requestId);

        if (cancelled) {
          return;
        }

        if (!request) {
          setLoadError(
            "This donation request was not found in your account."
          );
          return;
        }

        if (request.status !== "pending") {
          setLoadError(
            "Only pending donation requests can be edited."
          );
          return;
        }

        setForm(toForm(request));
      } catch (caughtError) {
        if (!cancelled) {
          setLoadError(
            caughtError instanceof Error
              ? caughtError.message
              : "Unable to load donation request."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadRequest();

    return () => {
      cancelled = true;
    };
  }, [canAccess, isPending, requestId]);

  function updateField(
    field: keyof RequestForm,
    value: string
  ) {
    setForm((previous) =>
      previous
        ? {
            ...previous,
            [field]: value,
          }
        : previous
    );

    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      !canAccess ||
      !form ||
      isSubmitting ||
      !isValidId(requestId)
    ) {
      return;
    }

    const payload: RequestForm = {
      recipientName: form.recipientName.trim(),
      bloodGroup: form.bloodGroup,
      recipientDistrict: form.recipientDistrict.trim(),
      recipientUpazila: form.recipientUpazila.trim(),
      hospitalName: form.hospitalName.trim(),
      fullAddress: form.fullAddress.trim(),
      donationDate: form.donationDate,
      donationTime: form.donationTime,
      requestMessage: form.requestMessage.trim(),
    };

    if (Object.values(payload).some((value) => !value)) {
      setError("Please fill in all required fields.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await authenticatedFetch(
        `/api/donation-requests/${requestId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json().catch(
        () => null
      );

      if (!response.ok || !result?.success) {
        let message =
          typeof result?.message === "string"
            ? result.message
            : "Unable to update donation request.";

        if (response.status === 401) {
          message =
            "Your session has expired. Please sign in again.";
        } else if (response.status === 403) {
          message =
            "You do not have permission to edit this request.";
        } else if (response.status === 404) {
          message =
            "This request is no longer available for editing.";
        }

        throw new ApiRequestError(
          message,
          response.status
        );
      }

      router.push("/dashboard/my-donation-requests");
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isPending || (canAccess && isLoading)) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />
      </main>
    );
  }

  if (!canAccess) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 text-xl font-bold text-[#1F2937]">
            Access Restricted
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            Only active donor accounts can edit their
            donation requests.
          </p>

          <Link
            href={session?.session ? "/dashboard" : "/login"}
            className="mt-6 inline-flex min-h-11 items-center rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white"
          >
            {session?.session
              ? "Back to Dashboard"
              : "Go to Login"}
          </Link>
        </div>
      </main>
    );
  }

  if (loadError || !form) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
          <Droplets className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 text-xl font-bold text-[#1F2937]">
            Request Unavailable
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            {loadError || "Unable to load this request."}
          </p>

          <Link
            href="/dashboard/my-donation-requests"
            className="mt-6 inline-flex min-h-11 items-center rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white"
          >
            Back to My Requests
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 bg-[#FFF7F5] py-14 md:py-20">
      <div className="lifedrop-container">
        <Link
          href="/dashboard/my-donation-requests"
          className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE]"
        >
          <ArrowLeft className="size-4" />
          Back to My Requests
        </Link>

        <div className="mx-auto mt-10 max-w-4xl">
          <div className="mb-9">
            <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#B91C1C]">
              DONOR WORKSPACE
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
              Edit Donation{" "}
              <span className="text-[#B91C1C]">
                Request.
              </span>
            </h1>

            <p className="mt-4 text-sm leading-7 text-[#64748B] sm:text-base">
              Update your pending donation request.
              All fields are required.
            </p>
          </div>

          <div className="overflow-hidden rounded-[10px] border border-[#EADAD7] bg-white shadow-[0_12px_40px_rgba(31,41,55,0.04)]">
            <div className="flex items-center gap-3 border-b border-[#F0E5E2] p-6 sm:p-8">
              <span className="flex size-11 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
                <Pencil className="size-5 text-[#B91C1C]" />
              </span>

              <div>
                <h2 className="text-lg font-bold text-[#1F2937]">
                  Edit Donation Information
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  Request status: Pending
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-6 p-6 sm:p-8"
            >
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-recipient-name"
                    className={labelStyles}
                  >
                    Recipient Name
                  </label>

                  <input
                    id="edit-recipient-name"
                    required
                    maxLength={100}
                    value={form.recipientName}
                    onChange={(event) =>
                      updateField(
                        "recipientName",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-blood-group"
                    className={labelStyles}
                  >
                    Blood Group
                  </label>

                  <select
                    id="edit-blood-group"
                    required
                    value={form.bloodGroup}
                    onChange={(event) =>
                      updateField(
                        "bloodGroup",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  >
                    {BLOOD_GROUPS.map((group) => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-district"
                    className={labelStyles}
                  >
                    Recipient District
                  </label>

                  <input
                    id="edit-district"
                    required
                    maxLength={100}
                    value={form.recipientDistrict}
                    onChange={(event) =>
                      updateField(
                        "recipientDistrict",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-upazila"
                    className={labelStyles}
                  >
                    Recipient Upazila
                  </label>

                  <input
                    id="edit-upazila"
                    required
                    maxLength={100}
                    value={form.recipientUpazila}
                    onChange={(event) =>
                      updateField(
                        "recipientUpazila",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-hospital"
                    className={labelStyles}
                  >
                    Hospital Name
                  </label>

                  <input
                    id="edit-hospital"
                    required
                    maxLength={200}
                    value={form.hospitalName}
                    onChange={(event) =>
                      updateField(
                        "hospitalName",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-date"
                    className={labelStyles}
                  >
                    Donation Date
                  </label>

                  <input
                    id="edit-date"
                    type="date"
                    required
                    value={form.donationDate}
                    onChange={(event) =>
                      updateField(
                        "donationDate",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-time"
                    className={labelStyles}
                  >
                    Donation Time
                  </label>

                  <input
                    id="edit-time"
                    type="time"
                    required
                    value={form.donationTime}
                    onChange={(event) =>
                      updateField(
                        "donationTime",
                        event.target.value
                      )
                    }
                    className={inputStyles}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-address"
                  className={labelStyles}
                >
                  Full Donation Address
                </label>

                <textarea
                  id="edit-address"
                  required
                  rows={3}
                  maxLength={500}
                  value={form.fullAddress}
                  onChange={(event) =>
                    updateField(
                      "fullAddress",
                      event.target.value
                    )
                  }
                  className={`${inputStyles} h-auto min-h-24 resize-y py-3`}
                />
              </div>

              <div>
                <label
                  htmlFor="edit-message"
                  className={labelStyles}
                >
                  Request Message
                </label>

                <textarea
                  id="edit-message"
                  required
                  rows={4}
                  maxLength={2000}
                  value={form.requestMessage}
                  onChange={(event) =>
                    updateField(
                      "requestMessage",
                      event.target.value
                    )
                  }
                  className={`${inputStyles} h-auto min-h-30 resize-y py-3`}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-[6px] border border-[#F1CBC7] bg-[#FFF7F5] px-4 py-3 text-sm leading-6 text-[#B91C1C]"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-4 border-t border-[#F0E5E2] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-md text-xs leading-6 text-[#64748B]">
                  Only pending requests can be edited.
                  Request ownership and permissions are
                  verified by LifeDrop.
                </p>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-7 text-sm font-bold text-white transition-colors hover:bg-[#991B1B] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" />
                      Saving Changes...
                    </>
                  ) : (
                    <>
                      Save Changes
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
