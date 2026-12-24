import * as error from './error.js'

// Two arrays of data that belong together, as CORREL, SLOPE and SUMXMY2 take them: a pair with anything but two
// numbers in it is left out. The functions throw the error objects of a formula.
//
// An element that is undefined is not an empty cell but a missing value, which only a calculated array can have. Excel
// answers it with #NUM! instead of leaving the pair out.

function flatten(values) {
  if (values === null) {
    throw error.value
  }

  return [values].flat(Infinity)
}

function pairsOf(first, second) {
  const list1 = flatten(first)
  const list2 = flatten(second)

  if (first instanceof Error || second instanceof Error) {
    throw first instanceof Error ? first : second
  }

  if (list1.length !== list2.length) {
    throw error.na
  }

  return list1.map((value, i) => [value, list2[i]])
}

function checked(value) {
  if (value instanceof Error) {
    throw value
  }

  if (value === undefined) {
    throw error.num
  }

  return value
}

function numbersOnly(pairs) {
  return pairs.filter(([first, second]) => typeof first === 'number' && typeof second === 'number')
}

/** Pairs for the statistical functions. A value missing in the second array leaves the pair out. */
export function numberPairs(first, second) {
  return numbersOnly(
    pairsOf(first, second).map(([a, b]) => {
      checked(a)

      return [a, b === undefined ? null : checked(b)]
    })
  )
}

/** Pairs for the sums of squares, which read the first array as a whole before the second one. */
export function squarePairs(first, second) {
  const pairs = pairsOf(first, second)

  pairs.forEach(([a]) => checked(a))
  pairs.forEach(([, b]) => checked(b))

  return numbersOnly(pairs)
}

/** Sums of the squares and products of the deviations from the means. */
export function deviations(pairs) {
  const n = pairs.length
  let mean1 = 0
  let mean2 = 0

  for (const [a, b] of pairs) {
    mean1 += a / n
    mean2 += b / n
  }

  let squares1 = 0
  let squares2 = 0
  let products = 0

  for (const [a, b] of pairs) {
    squares1 += (a - mean1) ** 2
    squares2 += (b - mean2) ** 2
    products += (a - mean1) * (b - mean2)
  }

  return { n, mean1, mean2, squares1, squares2, products }
}
