export type Region = 'IN' | 'US' | 'GB' | 'OTHER'

export interface Line {
  name: string
  detail: string
  action: string
  href: string
}

export const REGIONS: Record<Region, string> = {
  IN: 'India',
  US: 'United States',
  GB: 'United Kingdom',
  OTHER: 'Somewhere else',
}

/** Checked December 2026. Re-check against each service's own site before every release. */
export const LINES: Record<Region, readonly Line[]> = {
  IN: [
    { name: 'Tele-MANAS', detail: 'Free government helpline, 24 hours, 20 languages', action: 'Call 14416', href: 'tel:14416' },
    { name: 'iCall', detail: 'Trained counsellors, Monday to Saturday, 10 am to 8 pm', action: 'Call 9152987821', href: 'tel:+919152987821' },
    { name: 'Emergency', detail: 'If you are in immediate danger', action: 'Call 112', href: 'tel:112' },
  ],
  US: [
    { name: '988 Suicide & Crisis Lifeline', detail: 'Free and confidential, 24 hours, call or text', action: 'Call 988', href: 'tel:988' },
    { name: 'Emergency', detail: 'If you are in immediate danger', action: 'Call 911', href: 'tel:911' },
  ],
  GB: [
    { name: 'Samaritans', detail: 'Free, 24 hours, every day of the year', action: 'Call 116 123', href: 'tel:116123' },
    { name: 'Shout', detail: 'Free, 24 hours. Text SHOUT to 85258', action: 'Text 85258', href: 'sms:85258' },
    { name: 'Emergency', detail: 'If you are in immediate danger', action: 'Call 999', href: 'tel:999' },
  ],
  OTHER: [
    { name: 'Find A Helpline', detail: 'Free, local helplines listed by country', action: 'Open findahelpline.com', href: 'https://findahelpline.com' },
    { name: 'Emergency', detail: 'If you are in immediate danger, call your local emergency number. 112 works in many countries', action: 'Call 112', href: 'tel:112' },
  ],
}

const US_ZONES = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana\/.+|Kentucky\/.+)|Pacific\/Honolulu)$/

export function regionFor(timeZone: string): Region {
  if (timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta') return 'IN'
  if (timeZone === 'Europe/London') return 'GB'
  return US_ZONES.test(timeZone) ? 'US' : 'OTHER'
}
