/**
 * Regular expressions for the REGEX* functions and the match mode of XLOOKUP and XMATCH: the syntax and behaviour of
 * PCRE2 10.46 with the options Excel gives it, which are Unicode-aware classes, set operations in classes, and CR,
 * LF or CR LF as line ends.
 */

import { RegexError } from './regex-chars.js'
import { Matcher } from './regex-matcher.js'
import { parsePattern } from './regex-parser.js'
import { compileProgram } from './regex-program.js'

export { RegexError }

const CACHE_SIZE = 100
const cache = new Map()

/**
 * Compile a pattern. A syntax error, and a search that exceeds the match limit, throw a RegexError.
 *
 * A match is an array like RegExp.prototype.exec returns, with `index`, `end` and `names`, a list of { name, group }.
 *
 * @param {String} source
 * @param {Boolean} ignoreCase
 * @returns {{exec: function(String): Array|null, matchAll: function(String): Array[]}}
 */
export function compilePattern(source, ignoreCase) {
  const key = (ignoreCase ? 'i' : '-') + source
  let regex = cache.get(key)

  if (regex) {
    return regex
  }

  const program = compileProgram(parsePattern(source, ignoreCase))

  regex = {
    exec: (text) => new Matcher(program, text).exec(0),
    matchAll: (text) => new Matcher(program, text).matchAll()
  }

  if (cache.size >= CACHE_SIZE) {
    cache.delete(cache.keys().next().value)
  }

  cache.set(key, regex)

  return regex
}
