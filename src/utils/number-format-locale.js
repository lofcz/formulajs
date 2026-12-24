/**
 * Names and date patterns of a locale as Excel for Windows shows them. They come from Intl; where Windows has other names
 * than CLDR, the ones of Windows are listed here (compared with the locale data of numfmt, which are read from Excel).
 */

/** Languages by the lower ten bits of a Windows language number, from 1 up. */
const LANGUAGES = (
  'ar bg ca zh cs da de el en es fi fr he hu is it ja ko nl nb pl pt rm ro ru hr sk sq sv th tr ur id uk be sl et lv lt ' +
  'tg fa vi hy az eu hsb mk st ts tn ve xh zu af ka fo hi mt se ga yi ms kk ky sw tk uz tt bn pa gu or ta te kn ml as mr ' +
  'sa mn bo cy km lo my gl kok mni sd syr si chr iu am tzm ks ne fy ps fil dv bin ff ha ibb yo quz nso ba lb kl ig kr om ' +
  'ti gn haw la so ii pap arn - moh - br - ug mi oc co gsw sah quc rw wo - - - prs'
).split(' ')

/** Windows language numbers whose names differ from those of the language, or that share the ten bits with another one. */
const REGIONS = {
  0x0404: 'zh-Hant',
  0x0c04: 'zh-Hant',
  0x1404: 'zh-Hant',
  0x7c04: 'zh-Hant',
  0x0816: 'pt-PT',
  0x0c07: 'de-AT',
  0x0801: 'ar-IQ',
  0x2801: 'ar-SY',
  0x2c01: 'ar-JO',
  0x3001: 'ar-LB',
  0x1401: 'ar-DZ',
  0x1801: 'ar-MA',
  0x1c01: 'ar-TN',
  0x0814: 'nn',
  0x141a: 'bs',
  0x201a: 'bs-Cyrl',
  0x081a: 'sr-Latn',
  0x181a: 'sr-Latn',
  0x241a: 'sr-Latn',
  0x2c1a: 'sr-Latn',
  0x0c1a: 'sr',
  0x1c1a: 'sr',
  0x281a: 'sr',
  0x301a: 'sr',
  0x082e: 'dsb',
  0x0843: 'uz-Cyrl',
  0x042c: 'az',
  0x082c: 'az-Cyrl',
  0x043c: 'gd'
}

/** The locale of a Windows language number, null when there is none. */
export function localeOfWindowsId(id) {
  const language = LANGUAGES[(id & 0x3ff) - 1]
  return REGIONS[id] ?? (language && language !== '-' ? language : null)
}

/** The locale of a tag as in [$-cs-CZ], null when it is not one. */
export function localeOfTag(tag) {
  let locale
  try {
    locale = new Intl.Locale(tag.replaceAll('_', '-'))
  } catch {
    return null
  }
  if (locale.language === 'zh') return locale.maximize().script === 'Hant' ? 'zh-Hant' : 'zh'
  const regional = Object.values(REGIONS)
  const { baseName, language, script } = locale
  return [baseName, script && `${language}-${script}`].find((x) => regional.includes(x)) ?? language
}

const count = (n, name) => Array.from({ length: n }, (_, i) => name(i))
const list = (text) => text.split(' ')
const DIGITS = count(12, (i) => String(i + 1))
const LATIN_HALVES = ['AM', 'PM']

/** Short months, long months, short days and halves of the day of Windows that CLDR has otherwise. */
const WINDOWS = {
  bg: {
    short: list('яну фев мар апр май юни юли авг сеп окт ное дек'),
    days: list('нед пон вт ср четв пет съб'),
    ampm: LATIN_HALVES
  },
  cs: { short: list('I II III IV V VI VII VIII IX X XI XII') },
  da: { days: list('sø ma ti on to fr lø') },
  de: { short: list('Jan Feb Mrz Apr Mai Jun Jul Aug Sep Okt Nov Dez') },
  es: {
    short: list('ene feb mar abr may jun jul ago sep oct nov dic'),
    days: list('do lu ma mi ju vi sá'),
    ampm: LATIN_HALVES
  },
  he: { ampm: ['לפנה"צ', 'אחה"צ'] },
  hr: { short: list('sij vlj ožu tra svi lip srp kol ruj lis stu pro') },
  ja: { short: DIGITS },
  ko: { short: DIGITS },
  lt: { short: list('saus vas kov bal geg birž liep rugp rugs spal lapkr gruod') },
  nl: { ampm: LATIN_HALVES },
  ru: { short: list('янв фев мар апр май июн июл авг сен окт ноя дек'), capitals: true },
  sk: { short: DIGITS },
  sv: { short: list('jan feb mar apr maj jun jul aug sep okt nov dec'), days: list('sön mån tis ons tor fre lör') },
  uk: { short: list('Січ Лют Бер Кві Тра Чер Лип Сер Вер Жов Лис Гру'), days: list('Нд Пн Вт Ср Чт Пт Сб') },
  'zh-Hant': {
    short: list('一月 二月 三月 四月 五月 六月 七月 八月 九月 十月 十一月 十二月'),
    long: list('一月 二月 三月 四月 五月 六月 七月 八月 九月 十月 十一月 十二月')
  }
}

const withoutPoint = (name) => name.replace(/\.$/, '')
const cache = new Map()

/** { tag, months [initial, short, long][], days [short, long][], ampm, hijriMonths() } of a locale. */
export function localeNames(tag) {
  const asked = tag ?? 'en'
  let names = cache.get(asked)
  if (names) return names
  const known = localeOfTag(asked) ?? 'en'
  names = cache.get(known) ?? readNames(known)
  // tags come from files: only so many of them are kept
  if (cache.size > 200) cache.clear()
  cache.set(known, names)
  cache.set(asked, names)
  return names
}

function readNames(tag) {
  const own = WINDOWS[tag] ?? {}
  let hijri = null
  const format = (options, calendar = 'gregory') =>
    new Intl.DateTimeFormat(`${tag}-u-nu-latn`, { ...options, calendar, timeZone: 'UTC' })
  const capital = (name) => (own.capitals ? name[0].toUpperCase() + name.slice(1) : name)
  const months = (width) => {
    const names = format({ month: width })
    return count(12, (i) => names.format(Date.UTC(2023, i, 15)))
  }
  const days = (width) => {
    const names = format({ weekday: width })
    // 1 January 2023 is a Sunday
    return count(7, (i) => names.format(Date.UTC(2023, 0, 1 + i)))
  }
  const long = own.long ?? months('long').map(capital)
  const short = own.short ?? months('short').map(withoutPoint)
  const longDays = days('long')
  const shortDays = own.days ?? days('short').map(withoutPoint).map(capital)
  return {
    tag,
    months: long.map((name, i) => [[...name][0], short[i], name]),
    days: longDays.map((name, i) => [shortDays[i], name]),
    ampm: own.ampm ?? [3, 15].map((hour) => halfOfDay(format({ hour: 'numeric', hour12: true }), hour)),
    hijriMonths: () => (hijri ??= hijriMonths(format))
  }
}

function halfOfDay(format, hour) {
  const part = format.formatToParts(Date.UTC(2023, 0, 1, hour)).find((x) => x.type === 'dayPeriod')
  return part?.value ?? LATIN_HALVES[hour < 12 ? 0 : 1]
}

function hijriMonths(format) {
  const names = (width) => {
    const month = format({ month: width }, 'islamic-civil')
    // the 15th day of the months of the year 1444
    return count(12, (i) => month.format(Date.UTC(2022, 7, 12) + Math.round(i * 29.53) * 86400000))
  }
  const long = names('long')
  const short = names('short')
  return long.map((name, i) => [[...name][0], withoutPoint(short[i]), name])
}

/** A format code for the pattern of a locale: dateStyle or timeStyle of Intl. */
function patternCode(tag, options, read) {
  const known = localeOfTag(tag ?? 'en') ?? 'en'
  const region = (() => {
    try {
      return new Intl.Locale(tag).baseName
    } catch {
      return known
    }
  })()
  const parts = new Intl.DateTimeFormat(`${region}-u-nu-latn-ca-gregory`, {
    ...options,
    timeZone: 'UTC'
  }).formatToParts(Date.UTC(2023, 0, 5, 3, 4, 5))
  const quoted = (text) => `"${text.replaceAll('"', '')}"`
  return parts.map((x) => read[x.type]?.(x.value) ?? quoted(x.value)).join('')
}

/** The code behind [$-F800], the long date of the system. */
export function systemDateFormat(tag) {
  return patternCode(
    tag,
    { dateStyle: 'full' },
    {
      weekday: () => 'dddd',
      day: (value) => 'd'.repeat(value.length),
      month: (value) => (/^\d/.test(value) && value.length <= 2 ? 'm'.repeat(value.length) : 'mmmm'),
      year: () => 'yyyy'
    }
  )
}

/** The code behind [$-F400], the time of the system. */
export function systemTimeFormat(tag) {
  return patternCode(
    tag,
    { timeStyle: 'medium' },
    {
      hour: (value) => 'h'.repeat(value.length),
      minute: () => 'mm',
      second: () => 'ss',
      dayPeriod: () => 'AM/PM'
    }
  )
}
