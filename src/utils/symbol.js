import * as error from './error.js'
import { anyError } from './common.js'
import { compareValues } from './compare.js'
import { toNumber } from './convert.js'

import { POWER } from './../math-trig.js'

// The operators of Excel as functions of two operands. There are no functions of these names in Excel.

function calculate(operands, operation) {
  if (operands.length !== 2) {
    return error.na
  }

  const [first, second] = operands.map(toNumber)
  const result = anyError(first, second) || operation(first, second)

  return typeof result === 'number' && !Number.isFinite(result) ? error.num : result
}

function compare(operands, isTrue) {
  const someError = anyError(...operands)

  if (someError) {
    return someError
  }

  if (operands.length !== 2) {
    return error.na
  }

  return operands.some(Array.isArray) ? error.value : isTrue(compareValues(operands[0], operands[1]))
}

export function ADD(...operands) {
  return calculate(operands, (a, b) => a + b)
}

export function DIVIDE(...operands) {
  return calculate(operands, (dividend, divisor) => (divisor === 0 ? error.div0 : dividend / divisor))
}

export function EQ(...operands) {
  return compare(operands, (order) => order === 0)
}

export function GT(...operands) {
  return compare(operands, (order) => order > 0)
}

export function GTE(...operands) {
  return compare(operands, (order) => order >= 0)
}

export function LT(...operands) {
  return compare(operands, (order) => order < 0)
}

export function LTE(...operands) {
  return compare(operands, (order) => order <= 0)
}

export function MINUS(...operands) {
  return calculate(operands, (a, b) => a - b)
}

export function MULTIPLY(...operands) {
  return calculate(operands, (a, b) => a * b)
}

export function NE(...operands) {
  return compare(operands, (order) => order !== 0)
}

export function POW(...operands) {
  return operands.length === 2 ? POWER(...operands) : error.na
}
