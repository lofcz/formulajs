/**
 * Arrays that do not change. A sheet reads one range for formula after formula (a COUNTIF or a VLOOKUP per row); with
 * shareRange the host promises that the array keeps its elements, and what a function derives from it - an index of its
 * values, its numbers in order - is kept with it for the next call. A changed cell is a new array.
 */

/** array -> what was derived from it, by key */
const shared = new WeakMap()

export function shareRange(array) {
  if (!shared.has(array)) {
    shared.set(array, new Map())
  }

  return array
}

export function isShared(array) {
  return shared.has(array)
}

/** compute(array), once per key for a shared array. The result must not be changed. */
export function derive(array, key, compute) {
  const derived = shared.get(array)

  if (!derived) {
    return compute(array)
  }

  let value = derived.get(key)

  if (value === undefined) {
    value = compute(array)
    derived.set(key, value)
  }

  return value
}
