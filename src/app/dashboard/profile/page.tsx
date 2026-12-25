
"use client";

import { AvatarPicker } from "@/components/shared/avatar-picker";
import { UserAvatar } from "@/components/shared/user-avatar";
import { uploadAvatar } from "@/lib/avatar-upload";

import {
  DistrictSelect,
  UpazilaSelect,
} from "@/components/shared/location-select";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient, useSession } from "@/lib/auth-client";

import {
  ArrowLeft,
  Droplets,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_AUTH_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

const BLOOD_GROUPS = [
  "A+", "A-", "B+", "B-",
  "AB+", "AB-", "O+", "O-",
] as const;

interface UserProfile {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
  status: string;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
}

interface ProfileResponse {
  success: boolean;
  data?: UserProfile;
}

interface EditProfileForm {
  name: string;
  bloodGroup: string;
  district: string;
  upazila: string;
}

const inputStyles =
  "h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 text-sm text-[#1F2937] outline-none focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10";

function ProfileField({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value?: string | null;
  icon: typeof UserRound;
}) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center gap-2">
        <Icon className="size-4 text-[#B91C1C]" />
        <span className="text-sm font-semibold text-[#1F2937]">
          {label}
        </span>
      </div>

      <div className="flex min-h-12 items-center rounded-[6px] border border-[#EADAD7] bg-[#FFFDFC] px-4 py-3">
        <p className="break-words text-sm font-medium text-[#1F2937]">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();

  const {
    data: session,
    isPending,
    refetch,
  } = useSession();

  const isAuthenticated = Boolean(
    session?.session && session.user
  );

  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [form, setForm] =
    useState<EditProfileForm>({
      name: "",
      bloodGroup: "",
      district: "",
      upazila: "",
    });

  const [avatarFile, setAvatarFile] =
    useState<File | null>(null);

  const [isUploadingAvatar, setIsUploadingAvatar] =
    useState(false);

  const saveLock = useRef(false);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] =
    useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isPending, isAuthenticated, router]);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!isAuthenticated) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/users/me`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Your session has expired. Please sign in again."
              : "Unable to load your profile."
          );
        }

        const result: ProfileResponse =
          await response.json();

        if (!result.success || !result.data) {
          throw new Error("Invalid profile response.");
        }

        if (!cancelled) {
          const nextProfile = result.data;

          setProfile(nextProfile);

          setForm({
            name: nextProfile.name,
            bloodGroup: nextProfile.bloodGroup || "",
            district: nextProfile.district || "",
            upazila: nextProfile.upazila || "",
          });
        }
      } catch (caughtError) {
        if (!cancelled) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Unable to load your profile."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [isPending, isAuthenticated, refreshCount]);

  function cancelEditing() {
    if (!profile || isSaving) {
      return;
    }

    setForm({
      name: profile.name,
      bloodGroup: profile.bloodGroup || "",
      district: profile.district || "",
      upazila: profile.upazila || "",
    });

    setAvatarFile(null);
    setError("");
    setIsEditing(false);
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!profile || !isEditing || isSaving || saveLock.current) {
      return;
    }

    const name = form.name.trim();
    const district = form.district.trim();
    const upazila = form.upazila.trim();

    if (
      !name ||
      !district ||
      !upazila ||
      !BLOOD_GROUPS.some(
        (group) => group === form.bloodGroup
      )
    ) {
      setError("Please enter valid profile information.");
      return;
    }

    if (
      name.length > 100 ||
      district.length > 100 ||
      upazila.length > 100
    ) {
      setError("Each text field must be at most 100 characters.");
      return;
    }

    saveLock.current = true;
    setIsSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      let image: string | undefined;

      if (avatarFile) {
        setIsUploadingAvatar(true);
        image = await uploadAvatar(avatarFile);
        setIsUploadingAvatar(false);
      }

      const result = await authClient.updateUser({
        ...(image ? { image } : {}),
        name,
        bloodGroup: form.bloodGroup,
        district,
        upazila,
      });

      if (result.error) {
        throw new Error(
          result.error.message ||
          "Unable to update your profile."
        );
      }

      // Refresh the Better Auth session so the Navbar
      // and Dashboard can display the updated name.
      setAvatarFile(null);
      await refetch();

      setIsEditing(false);
      setSuccessMessage(
        "Your profile has been updated successfully."
      );

      // Reload authoritative profile data from backend.
      setRefreshCount((count) => count + 1);
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to update your profile."
      );
    } finally {
      saveLock.current = false;
      setIsUploadingAvatar(false);
      setIsSaving(false);
    }
  }

  if (isPending || !isAuthenticated) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />
      </main>
    );
  }

  return (
    <main className="flex flex-1 bg-[#FFF7F5] py-14 md:py-20">
      <div className="lifedrop-container">
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] hover:bg-[#FFF0EE]"
        >
          <ArrowLeft className="size-4" />
          Back to Dashboard
        </Link>

        <div className="mx-auto mt-10 max-w-4xl">
          <div className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#B91C1C]">
                MY ACCOUNT
              </span>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
                My{" "}
                <span className="text-[#B91C1C]">
                  Profile.
                </span>
              </h1>

              <p className="mt-4 text-sm leading-7 text-[#64748B]">
                View and manage your LifeDrop account
                information.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {!isEditing && profile && (
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setSuccessMessage("");
                    setIsEditing(true);
                  }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[5px] bg-[#B91C1C] px-5 text-sm font-bold text-white hover:bg-[#991B1B]"
                >
                  <Pencil className="size-4" />
                  Edit Profile
                </button>
              )}

              <button
                type="button"
                disabled={isLoading || isEditing}
                onClick={() => {
                  setSuccessMessage("");
                  setRefreshCount((count) => count + 1);
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] disabled:opacity-50"
              >
                <RefreshCw className="size-4" />
                Refresh
              </button>
            </div>
          </div>

          {successMessage && !error && (
            <div
              role="status"
              className="mb-6 rounded-[6px] border border-[#D4E9DD] bg-[#EFF8F2] px-5 py-4 text-sm font-semibold text-[#237347]"
            >
              {successMessage}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-[6px] border border-[#F1CBC7] bg-white px-5 py-4 text-sm text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          {isLoading && !profile ? (
            <div className="rounded-[9px] border border-[#EADAD7] bg-white px-6 py-16 text-center">
              <LoaderCircle className="mx-auto size-9 animate-spin text-[#B91C1C]" />
              <p className="mt-4 text-sm text-[#64748B]">
                Loading your profile...
              </p>
            </div>
          ) : profile ? (
            <div className="overflow-hidden rounded-[10px] border border-[#EADAD7] bg-white shadow-[0_12px_40px_rgba(31,41,55,0.04)]">
              <div className="flex flex-col gap-4 border-b border-[#F0E5E2] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div className="flex items-center gap-4">
                  <UserAvatar
                    name={profile.name}
                    image={profile.image}
                    className="size-16 border-2 border-[#F1CBC7] text-xl"
                  />

                  <div className="min-w-0">
                    <h2 className="break-words text-xl font-bold text-[#1F2937]">
                      {profile.name}
                    </h2>
                    <p className="mt-1 break-all text-sm text-[#64748B]">
                      {profile.email}
                    </p>
                  </div>
                </div>

                <span className="inline-flex self-start rounded-[5px] border border-[#D4E9DD] bg-[#EFF8F2] px-4 py-2 text-xs font-bold capitalize text-[#237347]">
                  {profile.status}
                </span>
              </div>

              {isEditing ? (
                <form
                  onSubmit={handleSave}
                  className="space-y-6 p-6 sm:p-8"
                >
                  <div className="rounded-[8px] border border-[#EADAD7] bg-[#FFFDFC] p-4 sm:p-5">
                    <AvatarPicker
                      name={form.name}
                      currentImage={profile.image}
                      file={avatarFile}
                      onChange={(file) => {
                        setAvatarFile(file);
                        setError("");
                      }}
                      disabled={isSaving}
                    />
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-name"
                        className="mb-2 block text-sm font-semibold text-[#1F2937]"
                      >
                        Full Name
                      </label>
                      <input
                        id="profile-name"
                        required
                        maxLength={100}
                        value={form.name}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            name: event.target.value,
                          }))
                        }
                        className={inputStyles}
                      />
                    </div>

                    <ProfileField
                      label="Email Address"
                      value={profile.email}
                      icon={Mail}
                    />

                    <div>
                      <label
                        htmlFor="profile-blood-group"
                        className="mb-2 block text-sm font-semibold text-[#1F2937]"
                      >
                        Blood Group
                      </label>
                      <select
                        id="profile-blood-group"
                        required
                        value={form.bloodGroup}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            bloodGroup: event.target.value,
                          }))
                        }
                        className={inputStyles}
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

                    <div>
                      <label
                        htmlFor="profile-district"
                        className="mb-2 block text-sm font-semibold text-[#1F2937]"
                      >
                        District
                      </label>
                      <DistrictSelect
                        id="profile-district"
                        value={form.district}
                        onChange={(value) => setForm((previous) => ({ ...previous, district: value, upazila: "" }))}
                        required
                        disabled={isSaving}
                        preserveExistingValue
                        className={inputStyles}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-upazila"
                        className="mb-2 block text-sm font-semibold text-[#1F2937]"
                      >
                        Upazila
                      </label>
                      <UpazilaSelect
                        id="profile-upazila"
                        value={form.upazila}
                        onChange={(value) => setForm((previous) => ({ ...previous, upazila: value }))}
                        district={form.district}
                        required
                        disabled={isSaving}
                        preserveExistingValue
                        className={inputStyles}
                      />
                    </div>

                    <ProfileField
                      label="Account Role"
                      value={profile.role}
                      icon={ShieldCheck}
                    />
                  </div>

                  <div className="flex flex-wrap justify-end gap-3 border-t border-[#F0E5E2] pt-6">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={cancelEditing}
                      className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-5 text-sm font-semibold text-[#1F2937] disabled:opacity-50"
                    >
                      <X className="size-4" />
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex min-h-11 items-center gap-2 rounded-[5px] bg-[#B91C1C] px-6 text-sm font-bold text-white hover:bg-[#991B1B] disabled:opacity-50"
                    >
                      {isSaving ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <Save className="size-4" />
                      )}
                      {isUploadingAvatar
                        ? "Uploading Photo..."
                        : isSaving
                          ? "Saving..."
                          : "Save Changes"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
                  <ProfileField
                    label="Full Name"
                    value={profile.name}
                    icon={UserRound}
                  />
                  <ProfileField
                    label="Email Address"
                    value={profile.email}
                    icon={Mail}
                  />
                  <ProfileField
                    label="Blood Group"
                    value={profile.bloodGroup}
                    icon={Droplets}
                  />
                  <ProfileField
                    label="District"
                    value={profile.district}
                    icon={MapPin}
                  />
                  <ProfileField
                    label="Upazila"
                    value={profile.upazila}
                    icon={MapPin}
                  />
                  <ProfileField
                    label="Account Role"
                    value={profile.role}
                    icon={ShieldCheck}
                  />
                </div>
              )}

              <div className="border-t border-[#F0E5E2] bg-[#FFFDFC] px-6 py-4 sm:px-8">
                <p className="text-xs leading-6 text-[#64748B]">
                  Your email, account role and account
                  status cannot be changed using this form.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-[9px] border border-[#EADAD7] bg-white p-8 text-center">
              <p className="text-sm text-[#64748B]">
                Your profile could not be loaded.
              </p>
              <button
                type="button"
                onClick={() =>
                  setRefreshCount((count) => count + 1)
                }
                className="mt-5 rounded-[5px] bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}