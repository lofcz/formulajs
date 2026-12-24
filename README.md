# Formula.js

[![Tests](https://github.com/lofcz/formulajs/actions/workflows/unit-tests.yaml/badge.svg)](https://github.com/lofcz/formulajs/actions/workflows/unit-tests.yaml)

A fork of [formulajs/formulajs](https://github.com/formulajs/formulajs), published as `@lofcz/formulajs`.

[Official website and documentation is here](https://formulajs.info)

## Use it

### In browser

[![](https://data.jsdelivr.com/v1/package/npm/@lofcz/formulajs/badge)](https://www.jsdelivr.com/package/npm/@lofcz/formulajs)

Powered by [jsDelivr](https://www.jsdelivr.com/), you can use the latest version of Formula.js:

```html
<script src="https://cdn.jsdelivr.net/npm/@lofcz/formulajs/lib/browser/formula.min.js"></script>
```

Then the functions can be accessed as

```javascript
formulajs.DATE(2008, 7, 8)
formulajs.SUM([1, 2, 3])
...
```

### In node

[![npm](https://img.shields.io/npm/v/@lofcz/formulajs?style=flat-square)](https://www.npmjs.com/package/@lofcz/formulajs) [![npm](https://img.shields.io/npm/dm/@lofcz/formulajs?style=flat-square)](https://www.npmjs.com/package/@lofcz/formulajs)

Install the package:

```
npm i @lofcz/formulajs
```

#### import

```javascript
import * as formulajs from '@lofcz/formulajs' // import entire package

formulajs.SUM([1, 2, 3]) // 6
```

```javascript
import { SUM } from '@lofcz/formulajs' // import individual components

SUM([1, 2, 3]) // 6
```

#### require

```javascript
const formulajs = require('@lofcz/formulajs') // require entire package

formulajs.SUM([1, 2, 3]) // 6
```

```javascript
const { SUM } = require('@lofcz/formulajs') // require individual components

SUM([1, 2, 3]) // 6
```

### Command Line Interface (CLI)

When Formula.js is installed globally using npm, it can be used from the command line. To install Formula.js globally:

```
npm i -g @lofcz/formulajs
```

After installation, Formula.js is available via the command line:

```sh
$ formulajs
> SUM(1,2,3)
6
```

### Many formulas over the same range

A sheet often reads one range for thousands of formulas: a `VLOOKUP` or a `COUNTIF` in every row. An array given to
`utils.shareRange` must not change afterwards. In return the lookup functions, the functions with criteria and `RANK`
keep an index with it instead of reading the array in every call.

```js
import { COUNTIF, utils } from '@lofcz/formulajs'

const range = utils.shareRange([[1], [2], [2]])

COUNTIF(range, 2) // 2
```

## Differences between Excel functions and Formula.js

### Date

Dates are serial numbers, as in Excel: 1 is 1 January 1900. The date functions also take JS Dates and texts such as
`2020-05-09`, `5/9/2020` or `9 May 2020`, in the English (United States) formats.

```
= DATE(2020,5,9) - DATE(2020,5,8) // 1
```

## Migration guide

### From Formula.js

If you were previously using [formulajs from Sutoiku](https://www.npmjs.com/package/formulajs), some functions have been
removed, due to dependency simplification.

Text functions:

`FIXED, TEXT, DOLLAR, VALUE`

Math functions:

`MDETERM, MINVERSE, MMULT, MUNIT`

Otherwise, the 2 packages are fully compatible. You can swap them.

### From @handsontable/formulajs

The code of this package is originally forked from @handsontable/formulajs version 2.0.2 (released in January 2020). The
two packages were identical at the time. There is no regression, only fixes and new functions since the fork.

## Historic

Original Formula.js project was developed and maintained by Ismael Chang Ghalimi, with support from Sutoiku and help from
the following contributors: Ilmari Karonen, Sébastien Loisel, Trevor Norris, Roönaän, Hannes Stiebitzhofer.

It was then forked and extended by the [handsontable/formula.js](https://github.com/handsontable/formula.js) mainly
contributed by [@budnix](https://github.com/budnix).

As of September 2023, the repo is officially detached from its Handsontable and Sutoiku origins.
