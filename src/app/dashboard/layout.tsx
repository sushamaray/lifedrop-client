
"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useSession } from "@/lib/auth-client";

import DashboardSidebar from "@/components/dashboard/dashboard-sidebar";

import { LoaderCircle } from "lucide-react";

type UserRole = "donor" | "admin" | "volunteer";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const router = useRouter();

  const {
    data: session,
    isPending,
  } = useSession();

  const user = session?.user;

  const isAuthenticated = Boolean(
    session?.session && user
  );

  const canRenderDashboard =
    !isPending && isAuthenticated && Boolean(user);

  const role: UserRole =
    user?.role === "admin"
      ? "admin"
      : user?.role === "volunteer"
        ? "volunteer"
        : "donor";

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isPending, isAuthenticated, router]);

  return (
    <>
      {!canRenderDashboard && (
        <div className="flex min-h-screen items-center justify-center bg-[#FFF7F5]">
          <div className="flex flex-col items-center gap-4">
            <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />

            <p className="text-sm text-[#64748B]">
              {isPending
                ? "Verifying your account..."
                : "Redirecting to login..."}
            </p>
          </div>
        </div>
      )}

      <div
        hidden={!canRenderDashboard}
        className={
          canRenderDashboard
            ? "flex min-h-screen flex-1 flex-col bg-[#FFF7F5] lg:flex-row"
            : "hidden"
        }
      >
        {canRenderDashboard && user && (
          <DashboardSidebar
            role={role}
            name={user.name}
            email={user.email}
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {children}
        </div>
      </div>
    </>
  );
}