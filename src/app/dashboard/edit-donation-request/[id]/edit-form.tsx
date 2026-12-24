"use client";

import {
  DistrictSelect,
  UpazilaSelect,
} from "@/components/shared/location-select";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Droplets,
  LoaderCircle,
  Pencil,
  ShieldCheck,
} from "lucide-react";

import { useSession } from "@/lib/auth-client";
import {
  ApiRequestError,
  authenticatedFetch,
} from "@/lib/authenticated-api";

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

interface DonationRequestDetails extends RequestForm {
  _id: string;
  requesterId?: string;
  status: "pending" | "inprogress" | "done" | "canceled";
}

const inputStyles =
  "h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10 disabled:opacity-60";

const labelStyles =
  "mb-2 block text-sm font-semibold text-[#1F2937]";

const backButtonStyles =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE]";

function isValidId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

function toForm(
  request: DonationRequestDetails
): RequestForm {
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

export default function EditDonationRequestPage() {
  const router = useRouter();
  const params = useParams();

  const requestId =
    typeof params.id === "string" ? params.id : "";

  const { data: session, isPending } = useSession();

  const user = session?.user;
  const userId = user?.id;
  const isAdmin = user?.role === "admin";

  const canAccess =
    !isPending &&
    Boolean(session?.session && user) &&
    (user?.role === "donor" || isAdmin) &&
    user?.status === "active";

  const backPath = isAdmin
    ? "/dashboard/all-blood-donation-request"
    : "/dashboard/my-donation-requests";

  const backLabel = isAdmin
    ? "Back to All Requests"
    : "Back to My Requests";

  const [form, setForm] =
    useState<RequestForm | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  const submitLock = useRef(false);

  useEffect(() => {
    if (!isPending && !session?.session) {
      router.replace("/login");
    }
  }, [isPending, session?.session, router]);

  useEffect(() => {
    if (isPending) return;

    if (!canAccess) {
      setForm(null);
      setIsLoading(false);
      return;
    }

    if (!isValidId(requestId)) {
      setForm(null);
      setLoadError("Invalid donation request ID.");
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadRequest() {
      setIsLoading(true);
      setLoadError("");
      setError("");
      setForm(null);

      try {
        const response = await authenticatedFetch(
          `/api/donation-requests/${requestId}/details`,
          {
            signal: controller.signal,
          }
        );

        const result = await response
          .json()
          .catch(() => null);

        if (controller.signal.aborted) return;

        if (!response.ok || !result?.success) {
          let message =
            result?.message ||
            "Unable to load donation request.";

          if (response.status === 401) {
            message =
              "Your session has expired. Please sign in again.";
          } else if (response.status === 403) {
            message =
              "You do not have permission to edit this request.";
          } else if (response.status === 404) {
            message =
              "This donation request was not found.";
          }

          throw new ApiRequestError(
            message,
            response.status
          );
        }

        const request =
          result.data as DonationRequestDetails;

        if (!request || request._id !== requestId) {
          throw new Error(
            "Invalid donation request response."
          );
        }

        if (!isAdmin && request.requesterId !== userId) {
          throw new Error(
            "You can only edit your own donation requests."
          );
        }

        if (request.status !== "pending") {
          throw new Error(
            "Only pending donation requests can be edited."
          );
        }

        const nextForm = toForm(request);

        if (
          Object.values(nextForm).some(
            (value) => typeof value !== "string"
          )
        ) {
          throw new Error(
            "Invalid donation request information."
          );
        }

        setForm(nextForm);
      } catch (caughtError) {
        if (!controller.signal.aborted) {
          setLoadError(
            caughtError instanceof Error
              ? caughtError.message
              : "Unable to load donation request."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadRequest();

    return () => controller.abort();
  }, [
    canAccess,
    isPending,
    isAdmin,
    requestId,
    userId,
  ]);

  function updateField(
    field: keyof RequestForm,
    value: string
  ) {
    setForm((previous) =>
      previous
        ? {
            ...previous,
            [field]: value,
            ...(field === "recipientDistrict"
              ? { recipientUpazila: "" }
              : {}),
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
      submitLock.current ||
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

    submitLock.current = true;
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

      const result = await response
        .json()
        .catch(() => null);

      if (!response.ok || !result?.success) {
        let message =
          result?.message ||
          "Unable to update donation request.";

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

      router.push(backPath);
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  }

  if (isPending || (canAccess && isLoading)) {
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

  if (!canAccess) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 text-xl font-bold text-[#1F2937]">
            Access Restricted
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
            Only active donors and administrators can
            edit donation requests according to their
            permissions.
          </p>

          <Link
            href={
              session?.session ? "/dashboard" : "/login"
            }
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
            href={backPath}
            className="mt-6 inline-flex min-h-11 items-center rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white"
          >
            {backLabel}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-w-0 flex-1 bg-[#FFF7F5] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mx-auto w-full max-w-[1600px]">
        <Link
          href={backPath}
          className={backButtonStyles}
        >
          <ArrowLeft className="size-4" />
          {backLabel}
        </Link>

        <div className="mx-auto mt-10 max-w-4xl">
          <div className="mb-9">
            <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#B91C1C]">
              {isAdmin
                ? "ADMIN WORKSPACE"
                : "DONOR WORKSPACE"}
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
              Edit Donation{" "}
              <span className="text-[#B91C1C]">
                Request.
              </span>
            </h1>

            <p className="mt-4 text-sm leading-7 text-[#64748B] sm:text-base">
              {isAdmin
                ? "Update the selected pending donation request."
                : "Update your pending donation request."}{" "}
              All fields are required.
            </p>
          </div>

          <div className="overflow-hidden rounded-[10px] border border-[#EADAD7] bg-white shadow-[0_12px_40px_rgba(31,41,55,0.04)]">
            <div className="flex items-center gap-3 border-b border-[#F0E5E2] p-6 sm:p-8">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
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
                    disabled={isSubmitting}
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
                    disabled={isSubmitting}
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

                  <DistrictSelect
                    id="edit-district"
                    value={form.recipientDistrict}
                    onChange={(value) => updateField("recipientDistrict", value)}
                    required
                    disabled={isSubmitting}
                    preserveExistingValue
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

                  <UpazilaSelect
                    id="edit-upazila"
                    value={form.recipientUpazila}
                    onChange={(value) => updateField("recipientUpazila", value)}
                    district={form.recipientDistrict}
                    required
                    disabled={isSubmitting}
                    preserveExistingValue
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
                    disabled={isSubmitting}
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
                    disabled={isSubmitting}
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
                    disabled={isSubmitting}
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
                  disabled={isSubmitting}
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
                  disabled={isSubmitting}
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
                  className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-7 text-sm font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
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