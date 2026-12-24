import axios from 'axios';
import type { BadgeColor } from '@/components/ui/Badge';
import { isRemoteUnconfiguredApi } from '@/constants';
import { AssetStatus } from '@/types';

const TECHNICAL_ERROR_PATTERNS: RegExp[] = [
  /timeout\s+of\s+\d+\s*ms\s+exceeded/i,
  /^network error$/i,
  /^failed to fetch$/i,
  /^load failed$/i,
  /^request failed with status code \d+$/i,
  /\b(ECONNABORTED|ETIMEDOUT|ERR_NETWORK|ECONNREFUSED|ENOTFOUND|ECONNRESET)\b/i,
  /\b(Npgsql|PostgresException|SqlException|DbUpdateException|MailKit|SmtpException|SocketException|System\.[A-Za-z.]+Exception)\b/i,
  /\b(42703|23505|23503|23502|22001):|POSITION:\s*\d+/i,
];

function isRawTechnicalMessage(msg: string): boolean {
  const trimmed = msg.trim();
  if (!trimmed) return true;
  return TECHNICAL_ERROR_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function mapHttpStatusMessage(status?: number, requestUrl?: string, fallback = 'Something went wrong. Please try again.'): string {
  const isOtpFlow = Boolean(
    requestUrl &&
      (/tenant-registration/i.test(requestUrl) ||
        /resend-otp/i.test(requestUrl) ||
        /forgot-password/i.test(requestUrl) ||
        /verify-otp/i.test(requestUrl))
  );

  switch (status) {
    case 400:
      return 'Some submitted details appear invalid. Please review your entries and try again.';
    case 401:
      return 'Your session is invalid or has expired. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return isRemoteUnconfiguredApi()
        ? 'API backend is not connected for this deployment. Set VITE_API_BASE_URL to your deployed TRAMSAPI /api URL (or configure a /api rewrite) in Vercel and redeploy.'
        : 'The requested record or endpoint could not be found.';
    case 405:
      return isRemoteUnconfiguredApi()
        ? 'API backend is not connected for this deployment (request hit static hosting on /api). Set VITE_API_BASE_URL to your deployed TRAMSAPI /api URL (or configure a /api rewrite) in Vercel and redeploy.'
        : 'This action method is not supported for the requested endpoint.';
    case 408:
      return isOtpFlow
        ? 'The verification request took too long. If your organization was created, switch to "Verify pending email" to enter or resend your OTP.'
        : 'The request took too long to complete. Please try again.';
    case 409:
      return 'This record conflicts with existing data. Please check for duplicate values.';
    case 415:
      return 'Unsupported request data format. Please refresh and try again.';
    case 422:
      return 'Validation failed for the submitted form. Please verify all required fields.';
    case 429:
      return 'Too many attempts in a short time. Please wait a minute before trying again.';
    case 502:
    case 503:
    case 504:
      return isOtpFlow
        ? 'The email delivery or verification service is temporarily busy. Please try again in a moment.'
        : 'The service is temporarily unavailable. Please try again shortly.';
    default:
      if (status && status >= 500) {
        return 'An unexpected server error occurred. The issue has been logged—please try again later.';
      }
      return fallback;
  }
}

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    if (err.code === 'ERR_CANCELED') {
      return 'The request was cancelled.';
    }

    const requestUrl = err.config?.url;
    const rawMsg = err.message || '';
    const isTimeout =
      err.code === 'ECONNABORTED' ||
      err.code === 'ETIMEDOUT' ||
      /timeout\s+of\s+\d+\s*ms\s+exceeded/i.test(rawMsg);

    if (isTimeout) {
      return mapHttpStatusMessage(408, requestUrl, fallback);
    }

    if (!err.response || err.code === 'ERR_NETWORK' || /^network error$/i.test(rawMsg.trim())) {
      return 'Unable to connect to the server. Please check your internet connection or verify the API service is running.';
    }

    const status = err.response.status;
    const data = err.response.data as
      | { message?: string; errors?: string[]; title?: string }
      | undefined;

    if (data?.errors && data.errors.length > 0) {
      const cleanErrors = data.errors.filter((e) => Boolean(e) && !isRawTechnicalMessage(e));
      if (cleanErrors.length > 0) {
        return cleanErrors.join(' ');
      }
    }

    if (data?.message && !isRawTechnicalMessage(data.message)) {
      return data.message;
    }

    if (data?.title && !isRawTechnicalMessage(data.title)) {
      return data.title;
    }

    return mapHttpStatusMessage(status, requestUrl, fallback);
  }

  if (err instanceof Error) {
    if (err.message && !isRawTechnicalMessage(err.message)) {
      return err.message;
    }
    return fallback;
  }

  if (typeof err === 'string' && err.trim() && !isRawTechnicalMessage(err)) {
    return err.trim();
  }

  return fallback;
}

export function formatCurrency(value?: number | null): string {
  const num = typeof value === 'number' ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
}

function getActiveLocale(): string {
  const lang =
    (typeof document !== 'undefined' && document.documentElement.lang) ||
    (typeof localStorage !== 'undefined' && localStorage.getItem('trams_language')) ||
    'en';
  if (lang.startsWith('ta')) return 'ta-IN';
  if (lang.startsWith('hi')) return 'hi-IN';
  return 'en-IN';
}

/** Parses API dd-MM-yyyy[ HH:mm[:ss]] or ISO date strings into epoch milliseconds (0 if invalid/empty). */
export function parseApiDateMs(value?: string | null): number {
  if (!value) return 0;
  const trimmed = value.trim();
  if (!trimmed) return 0;
  const dmyTime = /^(\d{2})-(\d{2})-(\d{4})(?:[\sT]+(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(trimmed);
  const parsed = dmyTime
    ? new Date(
        `${dmyTime[3]}-${dmyTime[2]}-${dmyTime[1]}T${dmyTime[4] ?? '00'}:${dmyTime[5] ?? '00'}:${dmyTime[6] ?? '00'}Z`
      )
    : new Date(trimmed);
  const ms = parsed.getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '-';
  // Handle dd-MM-yyyy HH:mm:ss from DateTimeJsonConverter as well as ISO strings
  const dmyTime = /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}):(\d{2}))?$/.exec(value.trim());
  const d = dmyTime
    ? new Date(
        `${dmyTime[3]}-${dmyTime[2]}-${dmyTime[1]}T${dmyTime[4] ?? '00'}:${dmyTime[5] ?? '00'}:${dmyTime[6] ?? '00'}Z`
      )
    : new Date(value);

  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(getActiveLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Converts HTML <input type="date"> yyyy-MM-dd to API dd-MM-yyyy */
export function toApiDateOnly(isoDate?: string | null): string | undefined {
  if (!isoDate) return undefined;
  const trimmed = isoDate.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }
  return trimmed;
}

/** Converts API dd-MM-yyyy (or ISO) to HTML <input type="date"> yyyy-MM-dd */
export function toInputDateOnly(apiDate?: string | null): string {
  if (!apiDate) return '';
  const trimmed = apiDate.trim();
  const dmy = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
  if (dmy) {
    return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (iso) {
    return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }
  return '';
}

/** Converts API UTC/ISO datetime (or dd-MM-yyyy HH:mm:ss) to local <input type="datetime-local"> yyyy-MM-ddTHH:mm */
export function toInputDateTimeLocal(apiDateTime?: string | null): string {
  if (!apiDateTime) return '';
  const trimmed = apiDateTime.trim();
  const dmyTime = /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(trimmed);
  const parsed = dmyTime
    ? new Date(
        `${dmyTime[3]}-${dmyTime[2]}-${dmyTime[1]}T${dmyTime[4] ?? '00'}:${dmyTime[5] ?? '00'}:${dmyTime[6] ?? '00'}Z`
      )
    : new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) {
    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed) ? trimmed.slice(0, 16) : '';
  }

  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

/** Converts <DatePicker> yyyy-MM-dd into a UTC ISO boundary timestamp for DateTime query filters */
export function toIsoDateBoundary(isoDate?: string | null, endOfDay = false): string | undefined {
  if (!isoDate) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = endOfDay
    ? new Date(year, month, day, 23, 59, 59, 999)
    : new Date(year, month, day, 0, 0, 0, 0);
  return dt.toISOString();
}

export function todayInputDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildQueryParams(params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      search.append(key, String(val));
    }
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

export function formatVehicleOptionLabel(v: {
  brandName?: string | null;
  modelName?: string | null;
  vehicleNumber?: string | null;
  vehicleId?: number;
}): string {
  const parts = [v.brandName, v.modelName, v.vehicleNumber]
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(' - ') : `#${v.vehicleId ?? ''}`;
}

export function formatIndianMobileInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function validateIndianMobile(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const digits = String(value).replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return 'Enter a valid 10-digit Indian mobile number.';
  }
  return null;
}

export function formatUpperCodeInput(raw: string, allowSpaces = true): string {
  const upper = raw.toUpperCase();
  return allowSpaces ? upper.replace(/[^A-Z0-9\s-]/g, '') : upper.replace(/[^A-Z0-9_-]/g, '');
}

export function formatVehicleNumberInput(raw: string): string {
  return formatUpperCodeInput(raw, true);
}

const STANDARD_INDIAN_RC_REGEX = /^[A-Z]{2}[\s-]?\d{1,2}(?:[\s-]?[A-Z]{1,3})?[\s-]?\d{1,4}$/;
const BHARAT_BH_RC_REGEX = /^\d{2}[\s-]?BH[\s-]?\d{4}[\s-]?[A-HJ-NP-Z]{1,2}$/;

export function validateIndianVehicleNumber(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const normalized = String(value).trim().toUpperCase();
  if (!STANDARD_INDIAN_RC_REGEX.test(normalized) && !BHARAT_BH_RC_REGEX.test(normalized)) {
    return 'Enter a valid Indian RC number (e.g. TN01AB1234, TN-01-AB-1234, or 22BH1234AA).';
  }
  return null;
}

export function formatDigitsInput(raw: string, maxDigits?: number): string {
  const digits = raw.replace(/\D/g, '');
  return maxDigits ? digits.slice(0, maxDigits) : digits;
}

export function validateIfscCode(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const normalized = String(value).trim().toUpperCase();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(normalized)) {
    return 'Enter a valid 11-character IFSC code (e.g. SBIN0001234).';
  }
  return null;
}

export function validateBankAccountNo(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const digits = String(value).trim();
  if (!/^\d{6,20}$/.test(digits)) {
    return 'Enter a valid account number (6–20 digits).';
  }
  return null;
}

export function validateHttpUrl(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  try {
    const parsed = new URL(String(value).trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Enter a valid http:// or https:// URL.';
    }
    return null;
  } catch {
    return 'Enter a valid http:// or https:// URL.';
  }
}

export function validateWholeNumber(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const num = Number(value);
  if (!Number.isInteger(num)) {
    return 'Enter a whole number.';
  }
  return null;
}

export function validateLicenseNo(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const normalized = String(value).trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9\s-]{4,48}[A-Z0-9]$/.test(normalized)) {
    return 'Enter a valid license number (e.g. TN01 20200012345).';
  }
  return null;
}

export function validateKeyIdentifier(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  if (!/^[A-Za-z0-9_.:-]+$/.test(String(value).trim())) {
    return 'Use letters, numbers, or _ . : - without spaces.';
  }
  return null;
}

export function validateCurrencyAmount(value: unknown): string | null {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const str = String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(str) || !Number.isFinite(Number(str))) {
    return 'Enter a valid amount with up to 2 decimal places.';
  }
  return null;
}

export function getAssetStatusBadgeColor(status: AssetStatus): BadgeColor {
  switch (status) {
    case AssetStatus.Active:
    case AssetStatus.Available:
      return 'green';
    case AssetStatus.Assigned:
      return 'info';
    case AssetStatus.Maintenance:
      return 'amber';
    case AssetStatus.Inactive:
      return 'red';
    default:
      return 'slate';
  }
}

export * from './translateNode';
export * from './draftStorage';
export * from './exportCsv';
