import axios from 'axios';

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
      return 'The requested record or endpoint could not be found.';
    case 405:
      return 'This action method is not supported for the requested endpoint.';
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
  return d.toLocaleString('en-IN', {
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

export * from './translateNode';
