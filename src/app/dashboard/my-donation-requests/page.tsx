"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Droplets, LoaderCircle, Plus, RefreshCw } from "lucide-react";
import { authenticatedFetch, ApiRequestError } from "@/lib/authenticated-api";
import { useSession } from "@/lib/auth-client";
import DonationRequestsTable, { type DonationRequest, type DonationRequestsResponse, type DonationRequestStatus, type FinalDonationStatus } from "@/components/dashboard/donation-requests-table";
import ConfirmationModal from "@/components/shared/confirmation-modal";

const PAGE_LIMIT = 10;
const FILTERS = [
  { value: "all", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In Progress" },
  { value: "done", label: "Done" },
  { value: "canceled", label: "Canceled" },
] as const;
type Filter = "all" | DonationRequestStatus;
type Action = { request: DonationRequest; kind: "delete" | FinalDonationStatus };
const validId = (id: string) => /^[a-f\d]{24}$/i.test(id);
const errorText = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Please try again.";

export default function MyDonationRequestsPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const userId = user?.id;
  const canAccess = !isPending && Boolean(session?.session && user) && user?.role === "donor" && user?.status === "active";
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [action, setAction] = useState<Action | null>(null);
  const [modalError, setModalError] = useState("");
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const mutationLock = useRef(false);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isPending && !session?.session) router.replace("/login");
  }, [isPending, session?.session, router]);

  const loadRequests = useCallback(async () => {
    if (!canAccess || !userId) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setIsLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) });
      if (filter !== "all") query.set("status", filter);
      const response = await authenticatedFetch(`/api/donation-requests/my?${query}`, { signal: controller.signal });
      if (!response.ok) {
        throw new ApiRequestError(response.status === 401 ? "Your session has expired. Please sign in again." : response.status === 403 ? "You do not have permission to view these requests." : "Unable to load your donation requests.", response.status);
      }
      const result: DonationRequestsResponse = await response.json();
      if (controller.signal.aborted) return;
      if (!result.success || !Array.isArray(result.data) || !result.pagination) throw new Error("Invalid donation requests response.");
      const lastPage = Math.max(1, result.pagination.totalPages);
      setTotal(result.pagination.total);
      setTotalPages(result.pagination.totalPages);
      if (page > lastPage) {
        setRequests([]);
        setPage(lastPage);
        return;
      }
      setRequests(result.data);
    } catch (caughtError) {
      if (controller.signal.aborted) return;
      setRequests([]);
      setTotal(0);
      setTotalPages(0);
      setError(errorText(caughtError));
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }, [canAccess, userId, page, filter]);

  useEffect(() => {
    if (!canAccess) {
      controllerRef.current?.abort();
      setRequests([]);
      setTotal(0);
      setTotalPages(0);
      setAction(null);
      setSuccessMessage("");
      setError("");
      setIsLoading(false);
      return;
    }
    void loadRequests();
    return () => controllerRef.current?.abort();
  }, [canAccess, loadRequests]);

  function openAction(request: DonationRequest, kind: Action["kind"]) {
    if (!canAccess || mutationLock.current || !validId(request._id)) return;
    if (kind === "delete" ? request.status !== "pending" : request.status !== "inprogress") return;
    setModalError("");
    setAction({ request, kind });
  }

  async function confirmAction() {
    if (!action || !canAccess || mutationLock.current || !validId(action.request._id)) return;
    const { request, kind } = action;
    if (kind === "delete" ? request.status !== "pending" : request.status !== "inprogress") return;
    mutationLock.current = true;
    setBusyRequestId(request._id);
    setModalError("");
    setSuccessMessage("");
    try {
      const path = `/api/donation-requests/${request._id}`;
      const response = await authenticatedFetch(kind === "delete" ? path : `${path}/status`, kind === "delete" ? { method: "DELETE" } : { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: kind }) });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new ApiRequestError(response.status === 401 ? "Your session has expired. Please sign in again." : response.status === 403 ? "You do not have permission to perform this action." : result?.message || "Unable to update this donation request. Please refresh and try again.", response.status);
      }
      setAction(null);
      setSuccessMessage(kind === "delete" ? "Donation request deleted successfully." : kind === "done" ? "Donation marked as done successfully." : "Donation request canceled successfully.");
      await loadRequests();
    } catch (caughtError) {
      setModalError(errorText(caughtError));
    } finally {
      mutationLock.current = false;
      setBusyRequestId(null);
    }
  }

  if (isPending || (!canAccess && !session?.session)) return (
    <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]"><LoaderCircle className="size-9 animate-spin text-[#B91C1C]" /></main>
  );
  if (!canAccess) return (
    <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
      <div className="w-full max-w-lg rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
        <h1 className="text-xl font-extrabold text-[#1F2937]">Access Restricted</h1>
        <p className="mt-3 text-sm leading-7 text-[#64748B]">Only active donor accounts can access this page.</p>
        <Link href="/dashboard" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[5px] bg-[#B91C1C] px-6 text-sm font-semibold text-white">Back to Dashboard</Link>
      </div>
    </main>
  );

  const busy = busyRequestId !== null;
  const buttonClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-4 text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-40";
  const kind = action?.kind;
  return (
    <main className="min-w-0 flex-1 bg-[#FFF7F5] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mx-auto w-full max-w-[1600px] min-w-0">
        <Link href="/dashboard" className={buttonClass}><ArrowLeft className="size-4" />Back to Dashboard</Link>
        <div className="mb-8 mt-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#B91C1C]">DONOR WORKSPACE</span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">My Donation <span className="text-[#B91C1C]">Requests.</span></h1>
            <p className="mt-3 text-sm leading-7 text-[#64748B]">View, filter and manage the blood donation requests you have created.</p>
          </div>
          <Link href="/dashboard/create-donation-request" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white hover:bg-[#991B1B]"><Plus className="size-4" />Create New Request</Link>
        </div>
        <section className="min-w-0 rounded-[9px] border border-[#EADAD7] bg-white p-4 sm:p-6">
          <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div><h2 className="text-lg font-bold text-[#1F2937]">Donation Requests</h2><p className="mt-1 text-sm text-[#64748B]">{isLoading || error ? "Your donation request history" : `${total} ${filter === "all" ? "total" : "matching"} ${total === 1 ? "request" : "requests"}`}</p></div>
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="request-status" className="text-sm font-semibold text-[#1F2937]">Status</label>
              <select id="request-status" value={filter} disabled={busy} onChange={(event) => { setIsLoading(true); setFilter(event.target.value as Filter); setPage(1); setSuccessMessage(""); }} className="min-h-10 rounded-[5px] border border-[#EADAD7] bg-white px-3 text-sm text-[#1F2937] disabled:opacity-50">
                {FILTERS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              <button type="button" className={buttonClass} disabled={isLoading || busy} onClick={() => { setSuccessMessage(""); void loadRequests(); }}><RefreshCw className="size-4" />Refresh</button>
            </div>
          </div>
          {successMessage && <div role="status" className="mb-5 rounded-[6px] border border-[#D4E9DD] bg-[#EFF8F2] px-4 py-3 text-sm font-semibold text-[#237347]">{successMessage}</div>}
          {error && <div role="alert" className="mb-5 rounded-[6px] border border-[#F1CBC7] bg-[#FFF7F5] px-4 py-3 text-sm text-[#B91C1C]">{error}</div>}
          {isLoading ? <div className="py-16 text-center" role="status"><LoaderCircle className="mx-auto size-9 animate-spin text-[#B91C1C]" /><p className="mt-4 text-sm text-[#64748B]">Loading your donation requests...</p></div> : error ? <div className="py-12 text-center"><h3 className="font-bold text-[#1F2937]">Unable to Load Requests</h3><button type="button" onClick={() => void loadRequests()} className={`${buttonClass} mt-5`}>Try Again</button></div> : requests.length === 0 ? (
            <div className="py-14 text-center"><Droplets className="mx-auto size-11 text-[#B91C1C]" /><h3 className="mt-4 text-lg font-bold text-[#1F2937]">{filter === "all" ? "No Donation Requests Yet" : "No Matching Requests"}</h3><p className="mt-3 text-sm text-[#64748B]">{filter === "all" ? "Create a request when someone needs blood donation support." : "Try selecting a different status."}</p>
              {filter === "all" ? <Link href="/dashboard/create-donation-request" className={`${buttonClass} mt-5`}><Plus className="size-4" />Create First Request</Link> : <button type="button" className={`${buttonClass} mt-5`} onClick={() => { setIsLoading(true); setFilter("all"); setPage(1); }}>Clear Filter</button>}
            </div>
          ) : <>
            <DonationRequestsTable requests={requests} busyRequestId={busyRequestId} onDelete={(request) => openAction(request, "delete")} onStatusChange={(request, status) => openAction(request, status)} allowEdit allowDelete allowStatusChange />
            <nav aria-label="My donation requests pagination" className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E5E2] pt-5">
              <p className="text-sm text-[#64748B]">Showing {(page - 1) * PAGE_LIMIT + 1}–{Math.min((page - 1) * PAGE_LIMIT + requests.length, total)} of {total} requests</p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={buttonClass} disabled={page <= 1 || busy} onClick={() => { setIsLoading(true); setPage(p => p - 1); }}><ArrowLeft className="size-4" />Previous</button>
                <span className="px-2 text-sm text-[#64748B]">Page {page} of {Math.max(1, totalPages)}</span>
                <button type="button" className={buttonClass} disabled={page >= totalPages || busy} onClick={() => { setIsLoading(true); setPage(p => p + 1); }}>Next<ArrowRight className="size-4" /></button>
              </div>
            </nav>
          </>}
        </section>
      </div>
      <ConfirmationModal isOpen={action !== null} title={kind === "delete" ? "Delete Donation Request?" : kind === "done" ? "Complete Donation?" : "Cancel Donation?"} description={kind === "delete" ? `Are you sure you want to delete the donation request for ${action?.request.recipientName ?? ""}?` : kind === "done" ? `Confirm that the donation for ${action?.request.recipientName ?? ""} has been completed.` : `Are you sure you want to cancel the donation for ${action?.request.recipientName ?? ""}?`} warningMessage="This action cannot be undone." confirmLabel={kind === "delete" ? "Delete Request" : kind === "done" ? "Mark as Done" : "Cancel Donation"} cancelLabel="Go Back" loadingLabel="Please wait..." variant={kind === "delete" ? "danger" : kind === "done" ? "success" : "warning"} action={kind === "delete" ? "delete" : kind === "done" ? "done" : "cancel"} isLoading={busy} errorMessage={modalError} onConfirm={confirmAction} onCancel={() => { if (!mutationLock.current) { setAction(null); setModalError(""); } }} />
    </main>
  );
}