/**
 * Shared utility function for categorizing plan items into Morning, Afternoon, and Night sections,
 * and calculating section slack space in user's timezone.
 */

export type SectionType = 'morning' | 'afternoon' | 'night';

export interface TimeSectionMeta {
  key: SectionType;
  titleKey: string;
  sublabelKey: string;
  icon: string;
  colorClass: {
    bg: string;
    border: string;
    text: string;
    accent: string;
  };
  emptyTextKey: string;
}

export const SECTION_METADATA: Record<SectionType, TimeSectionMeta> = {
  morning: {
    key: 'morning',
    titleKey: 'morning',
    sublabelKey: 'morningSub',
    icon: 'sunrise',
    colorClass: {
      bg: 'bg-moss/10',
      border: 'border-moss/25',
      text: 'text-moss',
      accent: 'border-moss',
    },
    emptyTextKey: 'morningEmpty',
  },
  afternoon: {
    key: 'afternoon',
    titleKey: 'afternoon',
    sublabelKey: 'afternoonSub',
    icon: 'sun',
    colorClass: {
      bg: 'bg-brass/10',
      border: 'border-brass/25',
      text: 'text-brass',
      accent: 'border-brass',
    },
    emptyTextKey: 'afternoonEmpty',
  },
  night: {
    key: 'night',
    titleKey: 'night',
    sublabelKey: 'nightSub',
    icon: 'moon',
    colorClass: {
      bg: 'bg-sienna/10',
      border: 'border-sienna/25',
      text: 'text-sienna',
      accent: 'border-sienna',
    },
    emptyTextKey: 'nightEmpty',
  },
};

/**
 * Extracts local hour and minute from an ISO timestamp in user timezone.
 */
export function getLocalHourAndMinute(
  isoString: string,
  timezone: string = 'UTC'
): { hour: number; minute: number } {
  try {
    const date = new Date(isoString);
    const options: Intl.DateTimeFormatOptions = {
      timeZone: timezone || 'UTC',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    };
    const formatter = new Intl.DateTimeFormat('en-US', options);
    const parts = formatter.formatToParts(date);
    let hour = 0;
    let minute = 0;
    for (const part of parts) {
      if (part.type === 'hour') hour = parseInt(part.value, 10);
      if (part.type === 'minute') minute = parseInt(part.value, 10);
    }
    if (hour === 24) hour = 0;
    return { hour, minute };
  } catch {
    const d = new Date(isoString);
    return { hour: d.getUTCHours(), minute: d.getUTCMinutes() };
  }
}

/**
 * Categorizes a plan item's scheduled start time into morning, afternoon, or night section
 * based on user's timezone and wake/sleep preferences.
 */
export function getTimeBlockSection(
  scheduledStartIso: string,
  wakeTimeStr: string = '07:00',
  sleepTimeStr: string = '23:00',
  timezoneStr: string = 'UTC'
): SectionType {
  const { hour } = getLocalHourAndMinute(scheduledStartIso, timezoneStr);

  const wakeHour = parseInt(wakeTimeStr.split(':')[0], 10) || 7;
  const sleepHour = parseInt(sleepTimeStr.split(':')[0], 10) || 23;
  const middayHour = 12;
  const eveningHour = 17;

  if (hour < middayHour) {
    return 'morning';
  } else if (hour >= middayHour && hour < eveningHour) {
    return 'afternoon';
  } else {
    return 'night';
  }
}

/**
 * Calculates subtle flat slack indicator per section in monospace utility font.
 * Format: "3h 40m open" or "45m open".
 */
export function calculateSectionSlack(
  items: { duration_minutes: number; scheduled_start: string }[],
  section: SectionType,
  wakeTimeStr: string = '07:00',
  sleepTimeStr: string = '23:00',
  tSec?: (key: string, params?: any) => string
): string {
  const wakeHour = parseInt(wakeTimeStr.split(':')[0], 10) || 7;
  const sleepHour = parseInt(sleepTimeStr.split(':')[0], 10) || 23;
  const middayHour = 12;
  const eveningHour = 17;

  let totalWindowMinutes = 300;
  if (section === 'morning') {
    totalWindowMinutes = Math.max(60, (middayHour - wakeHour) * 60);
  } else if (section === 'afternoon') {
    totalWindowMinutes = Math.max(60, (eveningHour - middayHour) * 60);
  } else if (section === 'night') {
    totalWindowMinutes = Math.max(60, (sleepHour - eveningHour) * 60);
  }

  const plannedMinutes = items.reduce((acc, item) => acc + (item.duration_minutes || 0), 0);
  const openMinutes = Math.max(0, totalWindowMinutes - plannedMinutes);

  const hours = Math.floor(openMinutes / 60);
  const mins = openMinutes % 60;

  if (tSec) {
    if (hours > 0 && mins > 0) {
      return tSec('slackOpen', { hours, mins });
    } else if (hours > 0) {
      return tSec('slackOpenHoursOnly', { hours });
    } else {
      return tSec('slackOpenMinsOnly', { mins });
    }
  }

  if (hours > 0 && mins > 0) {
    return `${hours}h ${mins}m open`;
  } else if (hours > 0) {
    return `${hours}h open`;
  } else {
    return `${mins}m open`;
  }
}
