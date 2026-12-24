import * as error from './utils/error.js'
import { parseBool } from './utils/common.js'
import { compareValues } from './utils/compare.js'

/**
 * Conditions of AND, OR and XOR. An argument written empty is FALSE and the texts "TRUE" and "FALSE" count, but only when
 * given directly; other texts and empty cells are left out. Returns an error where there is one or no condition at all.
 */
function conditionsOf(args) {
  const conditions = []

  for (const arg of args) {
    for (const value of Array.isArray(arg) ? arg.flat(Infinity) : [arg]) {
      if (value instanceof Error) {
        return value
      }

      if (value === null || (Array.isArray(arg) && (value === undefined || typeof value === 'string'))) {
        continue
      }

      const condition = parseBool(value)

      if (!(condition instanceof Error)) {
        conditions.push(condition)
      }
    }
  }

  return conditions.length === 0 ? error.value : conditions
}

/** The value a branch gives: one that is empty or missing is 0. */
function branchValue(value) {
  return value ?? 0
}

/**
 * Returns TRUE if all of its arguments are TRUE.
 *
 * Category: Logical
 *
 * @returns
 */
export function AND(...args) {
  const conditions = conditionsOf(args)

  return conditions instanceof Error ? conditions : conditions.every(Boolean)
}

/**
 * Returns the logical value FALSE.
 *
 * Category: Logical
 *
 * @returns
 */
export function FALSE() {
  return false
}

/**
 * Specifies a logical test to perform.
 *
 * Category: Logical
 *
 * @param {*} logical_test
 * @param {*} value_if_true
 * @param {*} value_if_false
 *
 * @returns
 */
export function IF(logical_test, value_if_true = 0, value_if_false = 0) {
  const condition = parseBool(logical_test)

  if (condition instanceof Error) {
    return condition
  }

  // a branch that is left out gives the condition, one that is written empty 0
  if (arguments.length < (condition ? 2 : 3)) {
    return condition
  }

  return branchValue(condition ? value_if_true : value_if_false)
}

/**
 * Checks whether one or more conditions are met and returns a value that corresponds to the first TRUE condition.
 *
 * Category: Logical
 *
 * @returns
 */
export function IFS(...args) {
  for (let i = 0; i + 1 < args.length; i += 2) {
    const condition = parseBool(args[i])

    if (condition instanceof Error) {
      return condition
    }

    if (condition) {
      return branchValue(args[i + 1])
    }
  }

  return error.na
}

/**
 * Returns a value you specify if a formula evaluates to an error; otherwise, returns the result of the formula.
 *
 * Category: Logical
 *
 * @param {*} value The argument that is checked for an error.
 * @param {*} value_if_error The value to return if the formula evaluates to an error. The following error types are evaluated: #N/A, #VALUE!, #REF!, #DIV/0!, #NUM!, #NAME?, or #NULL!.
 * @returns
 */
export function IFERROR(value, value_if_error) {
  return branchValue(value instanceof Error ? value_if_error : value)
}

/**
 * Returns the value you specify if the expression resolves to #N/A, otherwise returns the result of the expression.
 *
 * Category: Logical
 *
 * @returns
 */
export function IFNA(value, value_if_na) {
  return branchValue(value === error.na ? value_if_na : value)
}

/**
 * Reverses the logic of its argument.
 *
 * Category: Logical
 *
 * @returns
 */
export function NOT(logical) {
  const condition = parseBool(logical)

  return condition instanceof Error ? condition : !condition
}

/**
 * Returns TRUE if any argument is TRUE.
 *
 * Category: Logical
 *
 * @returns
 */
export function OR(...args) {
  const conditions = conditionsOf(args)

  return conditions instanceof Error ? conditions : conditions.some(Boolean)
}

/**
 * Returns the logical value TRUE.
 *
 * Category: Logical
 *
 * @returns
 */
export function TRUE() {
  return true
}

/**
 * Returns a logical exclusive OR of all arguments.
 *
 * Category: Logical
 *
 * @param {*} args logical1, logical2,… Logical 1 is required, subsequent logical values are optional. 1 to 254 conditions you want to test that can be either TRUE or FALSE, and can be logical values, arrays, or references.
 * @returns
 */
export function XOR(...args) {
  const conditions = conditionsOf(args)

  return conditions instanceof Error ? conditions : conditions.filter(Boolean).length % 2 === 1
}

/**
 * Evaluates an expression against a list of values and returns the result corresponding to the first matching value. If there is no match, an optional default value may be returned.
 *
 * Category: Logical
 *
 * @returns
 */
export function SWITCH(expression, ...args) {
  if (arguments.length === 0) {
    return error.value
  }

  if (expression instanceof Error) {
    return expression
  }

  for (let i = 0; i + 1 < args.length; i += 2) {
    if (args[i] instanceof Error) {
      return args[i]
    }

    if (compareValues(expression, args[i]) === 0) {
      return branchValue(args[i + 1])
    }
  }

  // the last argument without a partner is the default
  return args.length % 2 === 1 ? branchValue(args[args.length - 1]) : error.na
}
