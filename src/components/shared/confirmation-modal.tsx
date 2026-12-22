"use client";

import {
  useEffect,
  useId,
  useRef,
} from "react";

import {
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRoundCheck,
  X,
  XCircle,
} from "lucide-react";

export type ConfirmationVariant =
  | "danger"
  | "success"
  | "warning"
  | "primary";

export type ConfirmationAction =
  | "delete"
  | "done"
  | "cancel"
  | "block"
  | "unblock"
  | "promote"
  | "default";

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  warningMessage?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loadingLabel?: string;
  variant?: ConfirmationVariant;
  action?: ConfirmationAction;
  isLoading?: boolean;
  errorMessage?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

const variantStyles: Record<
  ConfirmationVariant,
  {
    icon: string;
    button: string;
    warning: string;
  }
> = {
  danger: {
    icon: "bg-[#FEE2E2] text-[#B91C1C]",
    button:
      "bg-[#B91C1C] hover:bg-[#991B1B] focus-visible:ring-[#B91C1C]",
    warning:
      "border-[#F1CBC7] bg-[#FFF7F5] text-[#B91C1C]",
  },

  success: {
    icon: "bg-[#DCFCE7] text-[#15803D]",
    button:
      "bg-[#15803D] hover:bg-[#166534] focus-visible:ring-[#15803D]",
    warning:
      "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]",
  },

  warning: {
    icon: "bg-[#FEF3C7] text-[#B45309]",
    button:
      "bg-[#B45309] hover:bg-[#92400E] focus-visible:ring-[#B45309]",
    warning:
      "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  },

  primary: {
    icon: "bg-[#FFF0EE] text-[#B91C1C]",
    button:
      "bg-[#B91C1C] hover:bg-[#991B1B] focus-visible:ring-[#B91C1C]",
    warning:
      "border-[#F1CBC7] bg-[#FFF7F5] text-[#B91C1C]",
  },
};

const actionIcons = {
  delete: Trash2,
  done: CheckCircle2,
  cancel: XCircle,
  block: ShieldAlert,
  unblock: ShieldCheck,
  promote: UserRoundCheck,
  default: AlertTriangle,
};

export default function ConfirmationModal({
  isOpen,
  title,
  description,
  warningMessage,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loadingLabel = "Processing...",
  variant = "danger",
  action = "default",
  isLoading = false,
  errorMessage,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement | null>(null);

  const cancelButtonRef =
    useRef<HTMLButtonElement | null>(null);

  const previousFocusRef =
    useRef<HTMLElement | null>(null);

  const titleId = useId();
  const descriptionId = useId();

  const styles = variantStyles[variant];
  const ActionIcon = actionIcons[action];

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      dialog.showModal();

      cancelButtonRef.current?.focus();
    }

    if (!isOpen && dialog.open) {
      dialog.close();

      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }

      previousFocusRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  function handleCancel() {
    if (isLoading) {
      return;
    }

    onCancel();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={isLoading}
      onCancel={(event) => {
        event.preventDefault();

        handleCancel();
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh]
        w-[calc(100%-2rem)]
        max-w-[440px]
        overflow-y-auto
        rounded-[12px]
        border border-[#EADAD7]
        bg-white p-0
        shadow-[0_24px_80px_rgba(0,0,0,0.18)]
        backdrop:bg-black/50
        backdrop:backdrop-blur-[2px]
      "
    >
      <div className="p-6 sm:p-8">

        {/* Action Icon and Close Button */}
        <div className="flex items-start justify-between gap-4">
          <div
            className={`
              flex size-14 shrink-0
              items-center justify-center
              rounded-[10px]
              ${styles.icon}
            `}
          >
            <ActionIcon
              className="size-7"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            aria-label="Close confirmation"
            disabled={isLoading}
            onClick={handleCancel}
            className="
              flex size-9 items-center
              justify-center rounded-[6px]
              text-[#64748B]
              transition-colors
              hover:bg-[#FFF0EE]
              hover:text-[#B91C1C]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-[#B91C1C]
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Modal Title */}
        <h2
          id={titleId}
          className="
            mt-5 text-xl font-extrabold
            leading-8 tracking-tight
            text-[#1F2937]
            sm:text-2xl
          "
        >
          {title}
        </h2>

        {/* Description */}
        <p
          id={descriptionId}
          className="
            mt-3 break-words
            text-sm leading-7
            text-[#64748B]
          "
        >
          {description}
        </p>

        {/* Optional Warning */}
        {warningMessage && (
          <div
            className={`
              mt-5 flex items-start gap-3
              rounded-[7px] border p-4
              ${styles.warning}
            `}
          >
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />

            <p className="text-xs font-medium leading-6">
              {warningMessage}
            </p>
          </div>
        )}

        {/* API Error Message */}
        {errorMessage && (
          <div
            role="alert"
            className="
              mt-5 rounded-[7px]
              border border-red-200
              bg-red-50 p-4
              text-sm leading-6
              text-[#B91C1C]
            "
          >
            {errorMessage}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-7 grid grid-cols-2 gap-3">

          <button
            ref={cancelButtonRef}
            type="button"
            disabled={isLoading}
            onClick={handleCancel}
            className="
              inline-flex min-h-12
              items-center justify-center
              rounded-[6px]
              border border-[#EADAD7]
              bg-white px-4 py-3
              text-sm font-bold
              text-[#1F2937]
              transition-colors
              hover:bg-[#FFF7F5]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-[#B91C1C]
              focus-visible:ring-offset-2
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void onConfirm()}
            className={`
              inline-flex min-h-12
              items-center justify-center gap-2
              rounded-[6px]
              px-4 py-3
              text-sm font-bold text-white
              transition-colors
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-offset-2
              disabled:cursor-not-allowed
              disabled:opacity-60
              ${styles.button}
            `}
          >
            {isLoading ? (
              <>
                <LoaderCircle
                  className="size-4 shrink-0 animate-spin"
                  aria-hidden="true"
                />

                {loadingLabel}
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}