import { getLocale } from './locale.js'

/** The regions a currency is used in, which Intl does not tell. */
const CURRENCIES = {
  USD: 'US AS EC FM GU MH MP PR PW SV TC TL VG VI',
  EUR: 'AD AT AX BE BG CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC ME MQ MT NL PT RE SI SK SM VA XK YT',
  GBP: 'GB GG IM JE',
  AUD: 'AU KI NR TV',
  CHF: 'CH LI',
  DKK: 'DK FO GL',
  NOK: 'NO SJ',
  NZD: 'NZ CK NU TK',
  XAF: 'CM CF CG GA GQ TD',
  XOF: 'BF BJ CI GW ML NE SN TG',
  AED: 'AE',
  ALL: 'AL',
  AMD: 'AM',
  ARS: 'AR',
  AZN: 'AZ',
  BAM: 'BA',
  BDT: 'BD',
  BHD: 'BH',
  BOB: 'BO',
  BRL: 'BR',
  BYN: 'BY',
  CAD: 'CA',
  CLP: 'CL',
  CNY: 'CN',
  COP: 'CO',
  CRC: 'CR',
  CZK: 'CZ',
  DOP: 'DO',
  DZD: 'DZ',
  EGP: 'EG',
  ETB: 'ET',
  GEL: 'GE',
  GTQ: 'GT',
  HKD: 'HK',
  HNL: 'HN',
  HUF: 'HU',
  IDR: 'ID',
  ILS: 'IL',
  INR: 'IN',
  IQD: 'IQ',
  IRR: 'IR',
  ISK: 'IS',
  JMD: 'JM',
  JOD: 'JO',
  JPY: 'JP',
  KES: 'KE',
  KGS: 'KG',
  KHR: 'KH',
  KRW: 'KR',
  KWD: 'KW',
  KZT: 'KZ',
  LAK: 'LA',
  LBP: 'LB',
  LKR: 'LK',
  LYD: 'LY',
  MAD: 'MA',
  MDL: 'MD',
  MKD: 'MK',
  MMK: 'MM',
  MNT: 'MN',
  MOP: 'MO',
  MXN: 'MX',
  MYR: 'MY',
  NGN: 'NG',
  NIO: 'NI',
  NPR: 'NP',
  OMR: 'OM',
  PAB: 'PA',
  PEN: 'PE',
  PHP: 'PH',
  PKR: 'PK',
  PLN: 'PL',
  PYG: 'PY',
  QAR: 'QA',
  RON: 'RO',
  RSD: 'RS',
  RUB: 'RU',
  SAR: 'SA',
  SEK: 'SE',
  SGD: 'SG',
  SYP: 'SY',
  THB: 'TH',
  TND: 'TN',
  TRY: 'TR',
  TWD: 'TW',
  UAH: 'UA',
  UYU: 'UY',
  UZS: 'UZ',
  VND: 'VN',
  YER: 'YE',
  ZAR: 'ZA'
}

const currencyFormats = new Map()

/** What stands before and after an amount in the currency of the locale: ['$', ''] or ['', ' Kč']. */
export function currencyAround() {
  const tag = getLocale().locale
  let around = currencyFormats.get(tag)

  if (!around) {
    around = ['$', '']

    try {
      const { region } = new Intl.Locale(tag).maximize()
      const currency = Object.keys(CURRENCIES).find((code) => CURRENCIES[code].split(' ').includes(region))

      if (currency) {
        const parts = new Intl.NumberFormat(tag, {
          style: 'currency',
          currency,
          maximumFractionDigits: 0
        }).formatToParts(1)
        const at = parts.findIndex(({ type }) => type === 'integer')
        const textOf = (list) =>
          list
            .map(({ value }) => value)
            .join('')
            .replace(/[\u200e\u200f\u061c]/g, '')
            .replace(/\s/g, ' ')

        around = [textOf(parts.slice(0, at)), textOf(parts.slice(at + 1))]
      }
    } catch {
      // not a language tag
    }

    currencyFormats.set(tag, around)
  }

  return around
}
