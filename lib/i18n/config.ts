import en from '../../messages/en.json';
import es from '../../messages/es.json';
import fr from '../../messages/fr.json';
import de from '../../messages/de.json';

export const LOCALES = ['en', 'es', 'fr', 'de'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const MESSAGES: Record<Locale, typeof en> = {
  en,
  es: es as typeof en,
  fr: fr as typeof en,
  de: de as typeof en,
};

export function getMessagesForLocale(locale?: string): typeof en {
  if (!locale) return MESSAGES.en;
  const normalized = locale.slice(0, 2).toLowerCase() as Locale;
  return MESSAGES[normalized] || MESSAGES.en;
}
