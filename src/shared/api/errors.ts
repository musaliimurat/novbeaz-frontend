import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { ProblemDetails } from '@/shared/types/api';

/** Business error codes (ProblemDetails.code) -> Azerbaijani messages. Kept in sync with docs/api-contract.md. */
const messagesByCode: Record<string, string> = {
  INVALID_CREDENTIALS: 'E-poçt və ya şifrə yanlışdır.',
  EMAIL_TAKEN: 'Bu e-poçt ilə artıq qeydiyyatdan keçilib.',
  VALIDATION_FAILED: 'Daxil edilən məlumatlarda səhv var.',
  SLOT_UNAVAILABLE: 'Bu vaxt artıq tutulub və ya iş saatlarından kənardır. Başqa vaxt seçin.',
  CUSTOMER_OVERLAP: 'Bu vaxtda artıq başqa növbəniz var.',
  MASTER_DOES_NOT_PROVIDE_SERVICE: 'Seçilmiş mütəxəssis bu xidməti göstərmir.',
  CANCELLATION_WINDOW_PASSED: 'Növbəyə 2 saatdan az qaldığı üçün onu ləğv etmək mümkün deyil.',
  INVALID_STATUS_TRANSITION: 'Bu növbənin statusunu dəyişmək mümkün deyil.',
  APPOINTMENT_NOT_STARTED: 'Növbə hələ başlamayıb.',
  NOT_FOUND: 'Axtarılan məlumat tapılmadı.',
  NAME_TAKEN: 'Bu adla artıq qeyd var. Başqa ad seçin.',
  HAS_FUTURE_APPOINTMENTS: 'Gələcək növbələr var. Əvvəlcə onları tamamlayın və ya ləğv edin.',
};

const messagesByStatus: Record<number, string> = {
  400: 'Sorğu düzgün deyil.',
  401: 'Sessiyanın vaxtı bitib. Yenidən daxil olun.',
  403: 'Bu əməliyyat üçün icazəniz yoxdur.',
  404: 'Axtarılan məlumat tapılmadı.',
  409: 'Əməliyyat mövcud vəziyyətlə ziddiyyət təşkil edir.',
  429: 'Çox sayda sorğu göndərildi. Bir az sonra yenidən cəhd edin.',
};

const DEFAULT_MESSAGE = 'Gözlənilməz xəta baş verdi. Yenidən cəhd edin.';

export function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  return typeof error === 'object' && error !== null && 'status' in error;
}

export function getProblem(error: unknown): ProblemDetails | null {
  if (!isFetchBaseQueryError(error) || typeof error.data !== 'object' || error.data === null) return null;
  return error.data as ProblemDetails;
}

export function getHttpStatus(error: unknown): number | null {
  return isFetchBaseQueryError(error) && typeof error.status === 'number' ? error.status : null;
}

/**
 * Turns any RTK Query error into a short Azerbaijani message.
 * Server `detail` text is not shown, so backend wording (often English) never leaks into the UI.
 */
export function getErrorMessage(error: unknown, fallback = DEFAULT_MESSAGE): string {
  if (!isFetchBaseQueryError(error)) return fallback;

  if (error.status === 'FETCH_ERROR') return 'Serverə qoşulmaq mümkün olmadı. İnternet bağlantınızı yoxlayın.';
  if (error.status === 'TIMEOUT_ERROR') return 'Server vaxtında cavab vermədi.';
  if (error.status === 'PARSING_ERROR') return 'Serverdən gözlənilməz cavab gəldi.';

  const code = getProblem(error)?.code;
  const byCode = code ? messagesByCode[code] : undefined;
  if (byCode) return byCode;

  if (typeof error.status === 'number') {
    if (error.status >= 500) return 'Serverdə xəta baş verdi. Bir az sonra yenidən cəhd edin.';
    return messagesByStatus[error.status] ?? fallback;
  }
  return fallback;
}
