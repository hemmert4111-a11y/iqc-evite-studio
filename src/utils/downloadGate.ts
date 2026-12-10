import { EVITE_PRICE_DISPLAY } from '../services/checkoutService';

export interface DownloadAccessState {
  /** Verified paid order from Supabase `public.evites.is_paid === true` */
  isPaidUnlocked: boolean;
  /** Authenticated Supabase Admin with Admin Sandbox Mode toggled ON */
  isAdminSandboxActive: boolean;
}

export const LOCKED_DOWNLOAD_LABEL = `Unlock & Download (${EVITE_PRICE_DISPLAY})`;

/**
 * Single centralized paywall rule for the entire application.
 * A visitor can download files to their device ONLY if they have a verified
 * Stripe payment in Supabase OR are an authenticated Admin with Sandbox Mode ON.
 */
export function canDownloadFiles(access: DownloadAccessState): boolean {
  return Boolean(access.isPaidUnlocked || access.isAdminSandboxActive);
}

/**
 * Hard-guarded browser download for data URLs or asset URLs.
 * Refuses to execute any download while locked.
 */
export function guardedDownloadUrl(
  url: string,
  filename: string,
  access: DownloadAccessState
): boolean {
  if (!canDownloadFiles(access) || !url) {
    return false;
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  return true;
}

/**
 * Hard-guarded browser download for Blobs (e.g. animated MP4 / WebM exports).
 * Refuses to allocate an object URL or trigger a download while locked.
 */
export function guardedDownloadBlob(
  blob: Blob,
  filename: string,
  access: DownloadAccessState
): boolean {
  if (!canDownloadFiles(access)) {
    return false;
  }
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
  return true;
}
