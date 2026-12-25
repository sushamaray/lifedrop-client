"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  Camera,
  ImagePlus,
  X,
} from "lucide-react";

import {
  AVATAR_ACCEPT,
  validateAvatar,
} from "@/lib/avatar-upload";

import {
  UserAvatar,
} from "@/components/shared/user-avatar";

interface AvatarPickerProps {
  name?: string;
  currentImage?: string | null;
  file: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  required?: boolean;
}

export function AvatarPicker({
  name,
  currentImage,
  file,
  onChange,
  disabled = false,
  required = false,
}: AvatarPickerProps) {
  const id = useId();

  const inputRef =
    useRef<HTMLInputElement>(null);

  const [preview, setPreview] =
    useState<string | null>(null);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  function handleFile(
    selectedFile: File | null
  ) {
    if (!selectedFile) return;

    const validationError =
      validateAvatar(selectedFile);

    if (validationError) {
      setError(validationError);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    setError("");
    onChange(selectedFile);
  }

  function clearFile() {
    onChange(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <label
        htmlFor={id}
        className="block text-sm font-semibold"
      >
        Profile photo
        {required && (
          <span className="ml-1 text-red-600">
            *
          </span>
        )}
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative">
          <UserAvatar
            name={name}
            image={preview || currentImage}
            className="h-24 w-24 border-2 border-red-100 text-2xl"
          />

          <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-red-600 text-white">
            <Camera size={15} />
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={AVATAR_ACCEPT}
            disabled={disabled}
            aria-required={required}
            aria-describedby={`${id}-help`}
            className="sr-only"
            onChange={(event) =>
              handleFile(
                event.target.files?.[0] || null
              )
            }
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                inputRef.current?.click()
              }
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ImagePlus size={16} />

              {file || currentImage
                ? "Change photo"
                : "Choose photo"}
            </button>

            {file && (
              <button
                type="button"
                disabled={disabled}
                onClick={clearFile}
                aria-label="Remove selected photo"
                className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 disabled:opacity-60"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <p
            id={`${id}-help`}
            className="text-xs text-gray-500"
          >
            JPG, PNG or WebP. Maximum 5 MB.
          </p>

          {file && (
            <p className="break-all text-xs font-medium text-gray-600">
              {file.name}
            </p>
          )}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}