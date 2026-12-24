/**
 * The regional settings the functions work with, like those of Windows that Excel takes over: how numbers are written
 * and read, and the names in dates. Without them everything is as in English (United States).
 */

const ENGLISH = { separators: { decimal: '.', group: ',' }, locale: 'en-US' }

let settings = ENGLISH

/** What a host passes, completed; it passes the same object for one formula after the other. */
const completed = new WeakMap()

function complete(options) {
  if (!options) {
    return ENGLISH
  }

  let result = completed.get(options)

  if (!result) {
    const given = Object.entries(options).filter(([, value]) => value !== undefined && value !== null)

    result = { ...ENGLISH, ...Object.fromEntries(given) }
    completed.set(options, result)
  }

  return result
}

/**
 * Runs fn with regional settings and returns its result. They hold until fn returns or throws, so fn has to be
 * synchronous; calls can be nested. Without options the settings are those of the United States. An object of options
 * must not change after its first use.
 *
 * - separators { decimal, group } of numbers in texts, also in number formats.
 * - locale, a BCP 47 tag: names of months and days, system formats, numerals.
 * - months [initial, short, long][] and days [short, long][] in place of the names of the locale.
 * - readText(text) reads a number, a date or a time written in the locale: { type: 'number' | 'date', value } with the
 *   serial number of a date, or undefined. VALUE, DATEVALUE and every conversion of a text to a number ask it.
 */
export function withLocale(options, fn) {
  const previous = settings

  settings = complete(options)

  try {
    return fn()
  } finally {
    settings = previous
  }
}

export function getLocale() {
  return settings
}
