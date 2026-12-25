"use client";

import { useState } from "react";

interface UserAvatarProps {
  name?: string | null;
  image?: string | null;
  className?: string;
}

export function UserAvatar({
  name,
  image,
  className = "h-10 w-10",
}: UserAvatarProps) {
  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  const initials =
    name
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join("") || "U";

  const showImage =
    Boolean(image) && failedImage !== image;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-red-50 font-semibold text-red-600 ${className}`}
      role="img"
      aria-label={`${name || "User"} avatar`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image!}
          alt=""
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
          onError={() =>
            setFailedImage(image || null)
          }
        />
      ) : (
        <span aria-hidden="true">
          {initials}
        </span>
      )}
    </div>
  );
}