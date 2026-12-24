// Letter case the way Windows and so Excel maps it: character by character, without a change of the length. The ß has no
// upper case and a final sigma is like any other one.

function mapCharacters(text, map) {
  let result = ''

  for (const char of text) {
    const mapped = map(char)

    result += mapped.length === char.length ? mapped : char
  }

  return result
}

const isAscii = (text) => /^[\x00-\x7f]*$/.test(text)

export function upperCase(text) {
  return isAscii(text) ? text.toUpperCase() : mapCharacters(text, (char) => char.toUpperCase())
}

export function lowerCase(text) {
  // the İ becomes an i without the dot that JavaScript adds to it
  return isAscii(text) ? text.toLowerCase() : mapCharacters(text, (char) => (char === 'İ' ? 'i' : char.toLowerCase()))
}

/** The text for a comparison that ignores case, every character in its place. */
export function foldCase(text) {
  // no letter folds into ASCII (long s, dotless i), except for the İ
  return isAscii(text)
    ? text.toUpperCase()
    : mapCharacters(text, (char) => {
        if (char === 'İ') {
          return 'I'
        }

        const upper = char.toUpperCase()

        return char > '\x7f' && upper <= '\x7f' ? char : upper
      })
}
