const API_URL = (
  process.env.NEXT_PUBLIC_AUTH_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

export const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

export const AVATAR_ACCEPT =
  "image/jpeg,image/png,image/webp";

const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function validateAvatar(
  file: File
): string | null {
  if (!allowedTypes.has(file.type)) {
    return "Please select a JPG, PNG or WebP image.";
  }

  if (file.size === 0) {
    return "The selected image is empty.";
  }

  if (file.size > MAX_AVATAR_SIZE) {
    return "Image size must not exceed 5 MB.";
  }

  return null;
}

export async function uploadAvatar(
  file: File
): Promise<string> {
  const validationError = validateAvatar(file);

  if (validationError) {
    throw new Error(validationError);
  }

  const formData = new FormData();
  formData.append("image", file);

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    30000
  );

  try {
    const response = await fetch(
      `${API_URL}/api/uploads/avatar`,
      {
        method: "POST",
        body: formData,
        signal: controller.signal,
      }
    );

    const result = await response
      .json()
      .catch(() => null);

    if (
      !response.ok ||
      result?.success !== true ||
      typeof result?.data?.image !== "string"
    ) {
      throw new Error(
        typeof result?.message === "string"
          ? result.message
          : "Image upload failed. Please try again."
      );
    }

    const url = new URL(result.data.image);

    if (
      url.protocol !== "https:" ||
      url.hostname !== "i.ibb.co" ||
      url.username ||
      url.password ||
      url.port
    ) {
      throw new Error(
        "Invalid image URL received."
      );
    }

    return url.toString();
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {
      throw new Error(
        "Image upload timed out. Please try again."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}