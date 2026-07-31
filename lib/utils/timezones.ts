/**
 * Utilities for Timezone and Language resolution and selection.
 */

// Comprehensive list of standard IANA Timezones fallback if Intl.supportedValuesOf is not supported
const FALLBACK_TIMEZONES = [
  'Africa/Abidjan',
  'Africa/Accra',
  'Africa/Addis_Ababa',
  'Africa/Algiers',
  'Africa/Cairo',
  'Africa/Casablanca',
  'Africa/Johannesburg',
  'Africa/Lagos',
  'Africa/Nairobi',
  'America/Anchorage',
  'America/Argentina/Buenos_Aires',
  'America/Bogota',
  'America/Chicago',
  'America/Denver',
  'America/Halifax',
  'America/Los_Angeles',
  'America/Mexico_City',
  'America/New_York',
  'America/Phoenix',
  'America/Santiago',
  'America/Sao_Paulo',
  'America/Toronto',
  'America/Vancouver',
  'Asia/Bangkok',
  'Asia/Dubai',
  'Asia/Hong_Kong',
  'Asia/Istanbul',
  'Asia/Jakarta',
  'Asia/Jerusalem',
  'Asia/Kolkata',
  'Asia/Riyadh',
  'Asia/Seoul',
  'Asia/Shanghai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Atlantic/Azores',
  'Atlantic/Reykjavik',
  'Australia/Adelaide',
  'Australia/Brisbane',
  'Australia/Melbourne',
  'Australia/Perth',
  'Australia/Sydney',
  'Europe/Amsterdam',
  'Europe/Athens',
  'Europe/Berlin',
  'Europe/Brussels',
  'Europe/Dublin',
  'Europe/Helsinki',
  'Europe/Lisbon',
  'Europe/London',
  'Europe/Madrid',
  'Europe/Moscow',
  'Europe/Paris',
  'Europe/Rome',
  'Europe/Stockholm',
  'Europe/Vienna',
  'Europe/Warsaw',
  'Europe/Zurich',
  'Pacific/Auckland',
  'Pacific/Fiji',
  'Pacific/Honolulu',
  'UTC',
];

/**
 * Returns a sorted array of available IANA timezone strings.
 */
export function getAvailableTimezones(): string[] {
  try {
    if (typeof Intl !== 'undefined' && typeof (Intl as any).supportedValuesOf === 'function') {
      const tzs = (Intl as any).supportedValuesOf('timeZone') as string[];
      if (tzs && tzs.length > 0) return tzs;
    }
  } catch (e) {
    console.warn('Intl.supportedValuesOf not supported, using fallback timezone list.', e);
  }
  return FALLBACK_TIMEZONES;
}

/**
 * Auto-detect user timezone using Intl browser API.
 */
export function detectUserTimezone(): string {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected) return detected;
  } catch (e) {
    console.warn('Failed to detect browser timezone:', e);
  }
  return 'UTC';
}

/**
 * Auto-detect browser language (ISO 639-1 code).
 */
export function detectUserLanguage(): string {
  try {
    if (typeof navigator !== 'undefined' && navigator.language) {
      const lang = navigator.language.split('-')[0].toLowerCase();
      if (SUPPORTED_LANGUAGES.some((l) => l.code === lang)) {
        return lang;
      }
    }
  } catch (e) {
    console.warn('Failed to detect browser language:', e);
  }
  return 'en';
}

/**
 * Supported Language options for ALIM (v1).
 * Note: Only 'en' is currently active in the UI strings.
 * Additional language strings can be added in future i18n passes.
 */
export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English (US/UK)' },
  { code: 'es', label: 'Spanish (Español)' },
  { code: 'fr', label: 'French (Français)' },
  { code: 'de', label: 'German (Deutsch)' },
  { code: 'zh', label: 'Chinese (中文)' },
  { code: 'ja', label: 'Japanese (日本語)' },
  { code: 'ar', label: 'Arabic (العربية)' },
];
