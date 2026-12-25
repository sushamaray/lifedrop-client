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

import {
  ArrowLeft,
  ArrowRight,
  Droplets,
  LoaderCircle,
  MapPin,
  Search,
  RotateCcw,
  UserRound,
  Users,
  AlertCircle,
  Download,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_AUTH_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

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

const PAGE_LIMIT = 12;

interface SearchFilters {
  bloodGroup: string;
  district: string;
  upazila: string;
}

interface Donor {
  id: string;
  name: string;
  image: string | null;
  bloodGroup: string;
  district: string;
  upazila: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface SearchResponse {
  success: boolean;
  message?: string;
  data?: Donor[];
  pagination?: Pagination;
}

const EMPTY_FILTERS: SearchFilters = {
  bloodGroup: "",
  district: "",
  upazila: "",
};

const EMPTY_PAGINATION: Pagination = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 0,
};

const inputClassName =
  "min-h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 font-sans text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10 disabled:cursor-not-allowed disabled:bg-[#F8FAFC]";

function DonorAvatar({ donor }: { donor: Donor }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F1CBC7] bg-[#FFF0EE]">
      {donor.image && !imageFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={donor.image}
          alt={`${donor.name}'s profile`}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <UserRound className="size-8 text-[#B91C1C]" />
      )}
    </div>
  );
}

function DonorCard({ donor }: { donor: Donor }) {
  return (
    <article className="flex h-full flex-col rounded-[8px] border border-[#EADAD7] bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <DonorAvatar donor={donor} />

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[5px] border border-[#F1CBC7] bg-[#FFF0EE] px-3 py-2 font-sans text-sm font-bold text-[#B91C1C]">
          <Droplets className="size-4" />
          {donor.bloodGroup}
        </span>
      </div>

      <div className="mt-5 flex-1">
        <h3 className="break-words font-sans text-lg font-bold text-[#1F2937]">
          {donor.name}
        </h3>

        <p className="mt-2 font-sans text-xs font-semibold text-[#64748B]">
          LifeDrop Donor
        </p>

        <div className="mt-5 flex items-start gap-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />

          <p className="break-words font-sans text-sm leading-6 text-[#606875]">
            {donor.upazila}, {donor.district}
          </p>
        </div>
      </div>

      <div className="mt-6 border-t border-[#EADAD7] pt-4">
        <span className="inline-flex items-center gap-2 font-sans text-xs font-semibold text-[#64748B]">
          <Users className="size-4 text-[#B91C1C]" />
          LifeDrop Community Member
        </span>
      </div>
    </article>
  );
}

export default function SearchDonorsPage() {
  const [filters, setFilters] =
    useState<SearchFilters>(EMPTY_FILTERS);

  const [submittedFilters, setSubmittedFilters] =
    useState<SearchFilters | null>(null);

  const [donors, setDonors] = useState<Donor[]>([]);

  const [pagination, setPagination] =
    useState<Pagination>(EMPTY_PAGINATION);

  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const downloadLock = useRef(false);

  const controllerRef = useRef<AbortController | null>(
    null
  );

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  function updateFilter(
    field: keyof SearchFilters,
    value: string
  ) {
    setFilters((previous) => ({
      ...previous,
      [field]: value,
      ...(field === "district"
        ? { upazila: "" }
        : {}),
    }));
  }

  async function searchDonors(
    searchFilters: SearchFilters,
    page = 1
  ) {
    controllerRef.current?.abort();

    const controller = new AbortController();

    controllerRef.current = controller;

    setIsLoading(true);
    setError("");
    setDownloadError("");
    setHasSearched(true);
    setSubmittedFilters(searchFilters);
    setDonors([]);
    setPagination({
      ...EMPTY_PAGINATION,
      page,
    });

    try {
      const query = new URLSearchParams({
        bloodGroup: searchFilters.bloodGroup,
        district: searchFilters.district,
        upazila: searchFilters.upazila,
        page: String(page),
        limit: String(PAGE_LIMIT),
      });

      const response = await fetch(
        `${API_URL}/api/users/search?${query.toString()}`,
        {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        }
      );

      const result =
        (await response.json()) as SearchResponse;

      if (controller.signal.aborted) {
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Unable to search donors."
        );
      }

      if (
        !Array.isArray(result.data) ||
        !result.pagination ||
        !Number.isInteger(result.pagination.page) ||
        !Number.isInteger(result.pagination.limit) ||
        !Number.isInteger(result.pagination.total) ||
        !Number.isInteger(
          result.pagination.totalPages
        ) ||
        result.pagination.page < 1 ||
        result.pagination.limit < 1 ||
        result.pagination.total < 0 ||
        result.pagination.totalPages < 0
      ) {
        throw new Error(
          "Invalid donor search response."
        );
      }

      setDonors(result.data);
      setPagination(result.pagination);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      setDonors([]);

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isLoading) {
      return;
    }

    const cleanFilters: SearchFilters = {
      bloodGroup: filters.bloodGroup,
      district: filters.district.trim(),
      upazila: filters.upazila.trim(),
    };

    if (
      !BLOOD_GROUPS.some(
        (group) => group === cleanFilters.bloodGroup
      ) ||
      !cleanFilters.district ||
      !cleanFilters.upazila
    ) {
      setError(
        "Please select a blood group, district and upazila."
      );
      return;
    }

    setFilters(cleanFilters);

    void searchDonors(cleanFilters, 1);
  }

  function handleReset() {
    controllerRef.current?.abort();

    setFilters({ ...EMPTY_FILTERS });
    setSubmittedFilters(null);
    setDonors([]);
    setPagination({ ...EMPTY_PAGINATION });
    setHasSearched(false);
    setIsLoading(false);
    setError("");
    setDownloadError("");
  }

  async function handleDownloadPDF() {
    if (
      downloadLock.current ||
      isLoading ||
      !submittedFilters ||
      donors.length === 0
    ) {
      return;
    }

    downloadLock.current = true;
    setIsDownloading(true);
    setDownloadError("");

    try {
      const [{ jsPDF }, { default: autoTable }] =
        await Promise.all([
          import("jspdf"),
          import("jspdf-autotable"),
        ]);

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = doc.internal.pageSize.getWidth();

      // LifeDrop branded header
      doc.setProperties({
        title: "LifeDrop - Blood Donor Search Results",
        subject: "Blood Donor Directory",
        author: "LifeDrop",
        creator: "LifeDrop",
      });

      doc.setFillColor(185, 28, 28);
      doc.rect(0, 0, pageWidth, 3, "F");

      const logo = new Image();
      logo.src = "/lifedrop-logo.png";

      await logo.decode();

      const logoSize = 20;
      const logoScale =
        logoSize / Math.max(logo.naturalWidth, logo.naturalHeight);

      doc.addImage(
        logo,
        "PNG",
        14,
        12,
        logo.naturalWidth * logoScale,
        logo.naturalHeight * logoScale
      );

      doc.setTextColor(185, 28, 28);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(25);
      doc.text("LifeDrop", 39, 21);

      doc.setTextColor(96, 104, 117);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("Share Blood, Save Life", 39, 28);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("DONOR DIRECTORY", pageWidth - 14, 19, {
        align: "right",
      });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text("SEARCH REPORT", pageWidth - 14, 25, {
        align: "right",
      });

      doc.setDrawColor(234, 218, 215);
      doc.setLineWidth(0.4);
      doc.line(14, 38, pageWidth - 14, 38);

      // Report heading
      doc.setTextColor(31, 41, 55);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("Blood Donor Search Results", 14, 49);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(96, 104, 117);

      const generatedAt = new Intl.DateTimeFormat(
        "en-GB",
        {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Dhaka",
        }
      ).format(new Date());

      doc.text(`Generated: ${generatedAt} (BD Time)`, 14, 56);

      // Compact search summary
      autoTable(doc, {
        startY: 62,
        margin: { left: 14, right: 14 },
        head: [
          ["BLOOD GROUP", "DISTRICT", "UPAZILA"],
        ],
        body: [
          [
            submittedFilters.bloodGroup,
            submittedFilters.district,
            submittedFilters.upazila,
          ],
        ],
        theme: "plain",
        styles: {
          cellPadding: 4,
          overflow: "linebreak",
          fillColor: [255, 247, 245],
          lineColor: [234, 218, 215],
          lineWidth: 0.2,
        },
        headStyles: {
          fontSize: 8,
          fontStyle: "bold",
          textColor: [100, 116, 139],
        },
        bodyStyles: {
          fontSize: 12,
          fontStyle: "bold",
          textColor: [185, 28, 28],
        },
        columnStyles: {
          0: { cellWidth: 60 },
          1: { cellWidth: 61 },
          2: { cellWidth: 61 },
        },
      });

      autoTable(doc, {
        margin: { left: 14, right: 14 },
        theme: "plain",
        body: [
          [
            `Total matching: ${pagination.total}`,
            `Exported: ${donors.length}`,
            `Results page: ${pagination.page} of ${pagination.totalPages}`,
          ],
        ],
        styles: {
          fontSize: 9,
          cellPadding: 3,
          textColor: [100, 116, 139],
        },
      });

      // Donor results
      autoTable(doc, {
        margin: {
          top: 14,
          left: 14,
          right: 14,
          bottom: 28,
        },
        head: [
          ["No.", "Donor Name", "Blood Group", "District", "Upazila"],
        ],
        body: donors.map((donor, index) => [
          String(
            (pagination.page - 1) * pagination.limit +
              index +
              1
          ),
          donor.name,
          donor.bloodGroup,
          donor.district,
          donor.upazila,
        ]),
        theme: "grid",
        styles: {
          fontSize: 9,
          cellPadding: 3,
          overflow: "linebreak",
          valign: "middle",
          textColor: [31, 41, 55],
          lineColor: [234, 218, 215],
          lineWidth: 0.2,
        },
        headStyles: {
          fillColor: [185, 28, 28],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [255, 247, 245],
        },
        columnStyles: {
          0: { cellWidth: 12, halign: "center" },
          1: { cellWidth: 60 },
          2: { cellWidth: 30, halign: "center" },
          3: { cellWidth: 40 },
          4: { cellWidth: 40 },
        },
      });

      // Branded footer on every page
      const totalPages = doc.getNumberOfPages();

      for (let page = 1; page <= totalPages; page++) {
        doc.setPage(page);

        const pageHeight = doc.internal.pageSize.getHeight();

        doc.setDrawColor(234, 218, 215);
        doc.setLineWidth(0.3);
        doc.line(
          14,
          pageHeight - 25,
          pageWidth - 14,
          pageHeight - 25
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(185, 28, 28);

        doc.text(
          "LifeDrop - Every Drop Gives Hope.",
          14,
          pageHeight - 19
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);

        doc.text(
          "lifedrop-shareblood-savelife.vercel.app",
          14,
          pageHeight - 14
        );

        doc.text(
          "Donor availability and eligibility must be confirmed.",
          14,
          pageHeight - 9
        );

        doc.text(
          `Page ${page} of ${totalPages}`,
          pageWidth - 14,
          pageHeight - 19,
          { align: "right" }
        );

        doc.setFillColor(185, 28, 28);
        doc.rect(
          0,
          pageHeight - 3,
          pageWidth,
          3,
          "F"
        );
      }

      const safeGroup = submittedFilters.bloodGroup
        .replace(/\+$/, "-positive")
        .replace(/-$/, "-negative");

      const safeLocation = submittedFilters.upazila
        .replace(/[^a-zA-Z0-9-]/g, "-");

      doc.save(
        `LifeDrop-Donors-${safeGroup}-${safeLocation}-Page-${pagination.page}.pdf`
      );
    } catch {
      setDownloadError(
        "Unable to download the PDF. Please try again."
      );
    } finally {
      downloadLock.current = false;
      setIsDownloading(false);
    }
  }

  function changePage(page: number) {
    if (
      isLoading ||
      !submittedFilters ||
      page < 1 ||
      page > pagination.totalPages ||
      page === pagination.page
    ) {
      return;
    }

    void searchDonors(submittedFilters, page);
  }

  return (
    <main className="flex flex-1 flex-col bg-[#FFF7F5]">
      {/* Page Header */}
      <section className="border-b border-[#EADAD7] bg-white">
        <div className="lifedrop-container py-10 md:py-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-[#64748B] transition-colors hover:text-[#B91C1C]"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>

          <div className="mt-7 inline-flex items-center gap-2 rounded-[5px] border border-[#F1CBC7] bg-[#FFF0EE] px-3 py-2 font-sans text-xs font-bold tracking-wide text-[#B91C1C]">
            <Droplets className="size-4" />
            FIND BLOOD DONORS
          </div>

          <h1 className="mt-5 font-sans text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
            Find a Blood Donor
          </h1>

          <p className="mt-4 max-w-2xl font-sans text-sm leading-7 text-[#606875] sm:text-base">
            Search for blood donors by blood group,
            district and upazila. Connect with the
            LifeDrop community when every drop matters.
          </p>
        </div>
      </section>

      {/* Search Content */}
      <section className="lifedrop-container flex-1 py-10 md:py-14">
        <div className="rounded-[8px] border border-[#EADAD7] bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
              <Search className="size-5 text-[#B91C1C]" />
            </span>

            <div>
              <h2 className="font-sans text-lg font-bold text-[#1F2937]">
                Search Filters
              </h2>

              <p className="mt-1 font-sans text-xs leading-5 text-[#64748B]">
                Complete all three fields to find
                matching donors.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-7"
          >
            <div className="grid gap-5 md:grid-cols-3">
              {/* Blood Group */}
              <div>
                <label
                  htmlFor="search-blood-group"
                  className="mb-2 block font-sans text-sm font-semibold text-[#1F2937]"
                >
                  Blood Group
                  <span className="ml-1 text-[#B91C1C]">
                    *
                  </span>
                </label>

                <select
                  id="search-blood-group"
                  value={filters.bloodGroup}
                  onChange={(event) =>
                    updateFilter(
                      "bloodGroup",
                      event.target.value
                    )
                  }
                  required
                  disabled={isLoading}
                  className={inputClassName}
                >
                  <option value="">
                    Select blood group
                  </option>

                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              {/* District */}
              <div>
                <label
                  htmlFor="search-district"
                  className="mb-2 block font-sans text-sm font-semibold text-[#1F2937]"
                >
                  District
                  <span className="ml-1 text-[#B91C1C]">
                    *
                  </span>
                </label>

                <DistrictSelect
                  id="search-district"
                  value={filters.district}
                  onChange={(value) => updateFilter("district", value)}
                  required
                  disabled={isLoading}
                  className={inputClassName}
                />
              </div>

              {/* Upazila */}
              <div>
                <label
                  htmlFor="search-upazila"
                  className="mb-2 block font-sans text-sm font-semibold text-[#1F2937]"
                >
                  Upazila
                  <span className="ml-1 text-[#B91C1C]">
                    *
                  </span>
                </label>

                <UpazilaSelect
                  id="search-upazila"
                  value={filters.upazila}
                  onChange={(value) => updateFilter("upazila", value)}
                  district={filters.district}
                  required
                  disabled={isLoading}
                  className={inputClassName}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] bg-[#B91C1C] px-7 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Search className="size-4" />
                )}

                {isLoading
                  ? "Searching..."
                  : "Search Donors"}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] border border-[#EADAD7] bg-white px-6 font-sans text-sm font-semibold text-[#1F2937] transition-colors hover:border-[#D8A5A0] hover:bg-[#FFF0EE]"
              >
                <RotateCcw className="size-4" />
                Reset Filters
              </button>
            </div>
          </form>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-[6px] border border-[#F1CBC7] bg-[#FFF0EE] p-4"
          >
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#B91C1C]" />

            <p className="font-sans text-sm leading-6 text-[#B91C1C]">
              {error}
            </p>
          </div>
        )}

        {/* Search Results */}
        <div
          className="mt-9"
          aria-live="polite"
          aria-busy={isLoading}
        >
          {/* Initial State */}
          {!hasSearched && !isLoading && (
            <div className="rounded-[8px] border border-dashed border-[#D8A5A0] bg-white/70 px-6 py-14 text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#FFF0EE]">
                <Search className="size-7 text-[#B91C1C]" />
              </div>

              <h2 className="mt-5 font-sans text-xl font-bold text-[#1F2937]">
                Start Your Donor Search
              </h2>

              <p className="mx-auto mt-3 max-w-md font-sans text-sm leading-7 text-[#64748B]">
                Select a blood group, choose your
                district and upazila, and click Search
                Donors to see matching community
                members.
              </p>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center rounded-[8px] border border-[#EADAD7] bg-white py-16">
              <LoaderCircle className="size-8 animate-spin text-[#B91C1C]" />

              <p className="mt-4 font-sans text-sm font-semibold text-[#64748B]">
                Searching for matching donors...
              </p>
            </div>
          )}

          {/* Empty Results */}
          {hasSearched &&
            !isLoading &&
            !error &&
            donors.length === 0 && (
              <div className="rounded-[8px] border border-[#EADAD7] bg-white px-6 py-14 text-center">
                <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#FFF0EE]">
                  <Users className="size-7 text-[#B91C1C]" />
                </div>

                <h2 className="mt-5 font-sans text-xl font-bold text-[#1F2937]">
                  No Matching Donors Found
                </h2>

                <p className="mx-auto mt-3 max-w-md font-sans text-sm leading-7 text-[#64748B]">
                  We could not find any donors matching
                  your selected blood group and
                  location. Check your filters and try
                  again.
                </p>

                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-6 inline-flex items-center gap-2 font-sans text-sm font-bold text-[#B91C1C] hover:underline"
                >
                  <RotateCcw className="size-4" />
                  Reset Search
                </button>
              </div>
            )}

          {/* Donor Cards */}
          {hasSearched &&
            !isLoading &&
            !error &&
            donors.length > 0 && (
              <>
                <div className="mb-6 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-sans text-2xl font-bold text-[#1F2937]">
                        Search Results
                      </h2>

                      <p className="mt-2 font-sans text-sm text-[#64748B]">
                        {pagination.total} matching{" "}
                        {pagination.total === 1
                          ? "donor"
                          : "donors"}{" "}
                        found.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadPDF}
                      disabled={isDownloading}
                      className="ml-auto inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[6px] bg-[#B91C1C] px-5 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isDownloading ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <Download className="size-4" />
                      )}

                      {isDownloading
                        ? "Generating PDF..."
                        : "Download PDF"}
                    </button>
                  </div>

                  {submittedFilters && (
                    <div>
                      <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-[#FFF0EE] px-3 py-2 font-sans text-xs font-semibold text-[#B91C1C]">
                        {submittedFilters.bloodGroup}
                        {" | "}
                        {submittedFilters.upazila}
                        {", "}
                        {submittedFilters.district}
                      </span>
                    </div>
                  )}
                </div>

                {downloadError && (
                  <p
                    role="alert"
                    className="mb-4 font-sans text-sm text-[#B91C1C]"
                  >
                    {downloadError}
                  </p>
                )}

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {donors.map((donor) => (
                    <DonorCard
                      key={donor.id}
                      donor={donor}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        changePage(
                          pagination.page - 1
                        )
                      }
                      disabled={pagination.page <= 1}
                      className="inline-flex min-h-10 items-center gap-2 rounded-[6px] border border-[#EADAD7] bg-white px-4 font-sans text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowLeft className="size-4" />
                      Previous
                    </button>

                    <span className="font-sans text-sm font-semibold text-[#64748B]">
                      Page {pagination.page} of{" "}
                      {pagination.totalPages}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        changePage(
                          pagination.page + 1
                        )
                      }
                      disabled={
                        pagination.page >=
                        pagination.totalPages
                      }
                      className="inline-flex min-h-10 items-center gap-2 rounded-[6px] border border-[#EADAD7] bg-white px-4 font-sans text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                )}
              </>
            )}
        </div>
      </section>
    </main>
  );
}
