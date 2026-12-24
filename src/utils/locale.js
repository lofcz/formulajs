/**
 * The regional settings the functions work with, like those of Windows that Excel takes over: how numbers are written
 * and read, and the names in dates. Without them everything is as in English (United States).
 */

const ENGLISH = { separators: { decimal: '.', group: ',' }, locale: 'en-US' }

let settings = ENGLISH

/**
 * Sets the regional settings, or takes them back when called without any.
 *
 * - separators { decimal, group } of numbers in texts, also in number formats.
 * - locale, a BCP 47 tag: names of months and days, system formats, numerals.
 * - months [initial, short, long][] and days [short, long][] in place of the names of the locale.
 * - readText(text) reads a number, a date or a time written in the locale: { type: 'number' | 'date', value } with the
 *   serial number of a date, or undefined. VALUE, DATEVALUE and every conversion of a text to a number ask it.
 */
export function setLocale(options) {
  settings = { ...ENGLISH, ...Object.fromEntries(Object.entries(options ?? {}).filter(([, value]) => value != null)) }
}

export function getLocale() {
  return settings
}
