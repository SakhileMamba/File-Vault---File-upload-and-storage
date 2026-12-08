export const MAX_FILE_SIZE = 25 * 1024 * 1024;

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;

  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

export function formatUploadDate(timestamp) {
  if (!timestamp) return "Just now";
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "Just now";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function getFriendlyError(error) {
  const messages = {
    invalid_credentials: "The email or password is incorrect.",
    user_already_exists: "An account with this email already exists.",
    weak_password: "Choose a password with at least 6 characters.",
    over_request_rate_limit: "Too many requests. Wait a moment and try again.",
    23505: "An entry for this file already exists.",
  };

  if (error?.message?.toLowerCase().includes("row-level security")) {
    return "Access was denied. Check the local Supabase policies and sign-in status.";
  }

  return messages[error?.code] ?? error?.message ?? "Something went wrong. Please try again.";
}
