import * as error from './error.js'
import { toNumber, toStrictNumber } from './convert.js'

// Readers of single arguments. They throw the error objects of a formula; catchError at the entry points returns them.

function valid(value) {
  if (value instanceof Error) {
    throw value
  }

  return value
}

export function readNumber(value) {
  return valid(toNumber(value))
}

/** A number for the functions that came with the Analysis ToolPak: neither omitted nor a logical value. */
export function readStrictNumber(value) {
  return valid(toStrictNumber(value))
}

/** Value of a function that has to be a number: beyond the range of numbers it is #NUM!. */
export function finite(number) {
  if (!Number.isFinite(number)) {
    throw error.num
  }

  return number
}
