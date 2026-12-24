import { describe, expect, it } from '@rstest/core'

import * as error from '../src/utils/error.js'
import * as lookup from '../src/lookup-reference.js'

describe('Lookup Reference', () => {
  it('CHOOSE', () => {
    expect(lookup.CHOOSE()).to.equal(error.na)
    expect(lookup.CHOOSE(1)).to.equal(error.na)
    expect(lookup.CHOOSE(1, 'jima')).to.equal('jima')
    expect(lookup.CHOOSE(3, 'jima', 'jimb', 'jimc')).to.equal('jimc')
    expect(lookup.CHOOSE(2, 'jima')).to.equal(error.value)
    expect(lookup.CHOOSE(255, 'jima')).to.equal(error.value)
    expect(lookup.CHOOSE('2.9', 'jima', 'jimb')).to.equal('jimb')
    expect(lookup.CHOOSE('x', 'jima')).to.equal(error.value)
    expect(lookup.CHOOSE(error.na, 'jima')).to.equal(error.na)
    expect(lookup.CHOOSE(1, undefined)).to.equal(0)
  })

  describe('CHOOSECOLS', () => {
    describe('args: (array, col_num1, ...col_nums)', () => {
      describe('Should select column(s) from array by index(es) (1-based)', () => {
        it('single col_num provided', () => {
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
              ],
              2
            )
          ).to.eql([['ITEM_2'], ['ITEM_6'], ['ITEM_10']])
        })
        it('many col_nums provided => selection should follow col_nums provided order', () => {
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
              ],
              2,
              4,
              1
            )
          ).to.eql([
            ['ITEM_2', 'ITEM_4', 'ITEM_1'],
            ['ITEM_6', 'ITEM_8', 'ITEM_5'],
            ['ITEM_10', 'ITEM_12', 'ITEM_9']
          ])
        })
        it('many col_nums provided at least twice', () => {
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4', 'ITEM_5'],
                ['ITEM_6', 'ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'],
                ['ITEM_11', 'ITEM_12', 'ITEM_13', 'ITEM_14', 'ITEM_15'],
                ['ITEM_16', 'ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
              ],
              3,
              5,
              2,
              5,
              3
            )
          ).to.eql([
            ['ITEM_3', 'ITEM_5', 'ITEM_2', 'ITEM_5', 'ITEM_3'],
            ['ITEM_8', 'ITEM_10', 'ITEM_7', 'ITEM_10', 'ITEM_8'],
            ['ITEM_13', 'ITEM_15', 'ITEM_12', 'ITEM_15', 'ITEM_13'],
            ['ITEM_18', 'ITEM_20', 'ITEM_17', 'ITEM_20', 'ITEM_18']
          ])
        })
        it('empty cells stay empty', () => {
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4', 'ITEM_5'],
                ['ITEM_6', 'ITEM_7', null, 'ITEM_9', 'ITEM_10'],
                ['ITEM_11', null, 'ITEM_13', 'ITEM_14', null],
                [null, 'ITEM_17', 'ITEM_18', null, 'ITEM_20']
              ],
              4,
              1,
              2,
              5
            )
          ).to.eql([
            ['ITEM_4', 'ITEM_1', 'ITEM_2', 'ITEM_5'],
            ['ITEM_9', 'ITEM_6', 'ITEM_7', 'ITEM_10'],
            ['ITEM_14', 'ITEM_11', null, null],
            [null, null, 'ITEM_17', 'ITEM_20']
          ])
        })
        it('can provide col_num(s) as array', () => {
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4', 'ITEM_5'],
                ['ITEM_6', 'ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'],
                ['ITEM_11', 'ITEM_12', 'ITEM_13', 'ITEM_14', 'ITEM_15'],
                ['ITEM_16', 'ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
              ],
              [2]
            )
          ).to.eql([['ITEM_2'], ['ITEM_7'], ['ITEM_12'], ['ITEM_17']])
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4', 'ITEM_5'],
                ['ITEM_6', 'ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'],
                ['ITEM_11', 'ITEM_12', 'ITEM_13', 'ITEM_14', 'ITEM_15'],
                ['ITEM_16', 'ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
              ],
              3,
              [2, 5],
              [3, 4, 1]
            )
          ).to.eql([
            ['ITEM_3', 'ITEM_2', 'ITEM_5', 'ITEM_3', 'ITEM_4', 'ITEM_1'],
            ['ITEM_8', 'ITEM_7', 'ITEM_10', 'ITEM_8', 'ITEM_9', 'ITEM_6'],
            ['ITEM_13', 'ITEM_12', 'ITEM_15', 'ITEM_13', 'ITEM_14', 'ITEM_11'],
            ['ITEM_18', 'ITEM_17', 'ITEM_20', 'ITEM_18', 'ITEM_19', 'ITEM_16']
          ])
        })
        it('when negative col_num(s) provided => select back from the end of array column', () => {
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4', 'ITEM_5'],
                ['ITEM_6', 'ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'],
                ['ITEM_11', 'ITEM_12', 'ITEM_13', 'ITEM_14', 'ITEM_15'],
                ['ITEM_16', 'ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
              ],
              -2
            )
          ).to.eql([['ITEM_4'], ['ITEM_9'], ['ITEM_14'], ['ITEM_19']])
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4', 'ITEM_5'],
                ['ITEM_6', 'ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'],
                ['ITEM_11', 'ITEM_12', 'ITEM_13', 'ITEM_14', 'ITEM_15'],
                ['ITEM_16', 'ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
              ],
              -2,
              4
            )
          ).to.eql([
            ['ITEM_4', 'ITEM_4'],
            ['ITEM_9', 'ITEM_9'],
            ['ITEM_14', 'ITEM_14'],
            ['ITEM_19', 'ITEM_19']
          ])
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', null, 'ITEM_3', 'ITEM_4', null],
                [null, 'ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'],
                ['ITEM_11', 'ITEM_12', 'ITEM_13', null, 'ITEM_15'],
                ['ITEM_16', 'ITEM_17', 'ITEM_18', null, 'ITEM_20']
              ],
              [-1, -2],
              [-3],
              [-4, -5, 1, 2],
              3,
              4,
              5
            )
          ).to.eql([
            [null, 'ITEM_4', 'ITEM_3', null, 'ITEM_1', 'ITEM_1', null, 'ITEM_3', 'ITEM_4', null],
            ['ITEM_10', 'ITEM_9', 'ITEM_8', 'ITEM_7', null, null, 'ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'],
            ['ITEM_15', null, 'ITEM_13', 'ITEM_12', 'ITEM_11', 'ITEM_11', 'ITEM_12', 'ITEM_13', null, 'ITEM_15'],
            ['ITEM_20', null, 'ITEM_18', 'ITEM_17', 'ITEM_16', 'ITEM_16', 'ITEM_17', 'ITEM_18', null, 'ITEM_20']
          ])
        })
      })

      describe('Error cases', () => {
        it('when no args provided', () => expect(lookup.CHOOSECOLS()).to.equal(error.value))
        it('when array provided without any col_nums', () =>
          expect(lookup.CHOOSECOLS([['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4']])).to.equal(error.value))
        it('when 0s provided on any col_nums args', () => {
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
              ],
              0
            )
          ).to.equal(error.value)
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
              ],
              1,
              [0, 2]
            )
          ).to.equal(error.value)
        })
        it('when any col_nums args exceed col length', () => {
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
              ],
              5
            )
          ).to.equal(error.value)
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
              ],
              -5
            )
          ).to.equal(error.value)
          expect(
            lookup.CHOOSECOLS(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
              ],
              -3,
              [3, 10]
            )
          ).to.equal(error.value)
        })
      })
    })
  })

  describe('CHOOSEROWS', () => {
    describe('Error cases', () => {
      it('when no args provided', () => expect(lookup.CHOOSEROWS()).to.equal(error.value))
      it('when array provided without any row_nums', () =>
        expect(lookup.CHOOSEROWS([['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4']])).to.equal(error.value))
      it('when 0 provided on any row_nums args', () => {
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
            ],
            0
          )
        ).to.equal(error.value)
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
            ],
            1,
            [0, 2]
          )
        ).to.equal(error.value)
      })
      it('when any row_nums args exceed row length', () => {
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
            ],
            3
          )
        ).to.equal(error.value)
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
            ],
            -3
          )
        ).to.equal(error.value)
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
            ],
            [2, -3]
          )
        ).to.equal(error.value)
      })
    })

    describe('Should select row(s) by index(es) (1-based)', () => {
      it('single row_num provided', () => {
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
            ],
            2
          )
        ).to.eql([['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']])
      })
      it('many row_nums provided => selection should follow row_nums provided order', () => {
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
            ],
            2,
            1
          )
        ).to.eql([
          ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
          ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4']
        ])
      })
      it('many row_nums provided at least twice', () => {
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
            ],
            2,
            1,
            2,
            3
          )
        ).to.eql([
          ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
          ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
          ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
          ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
        ])
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12'],
              ['ITEM_13', 'ITEM_14', 'ITEM_15', 'ITEM_16'],
              ['ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
            ],
            4,
            2,
            4,
            3,
            1
          )
        ).to.eql([
          ['ITEM_13', 'ITEM_14', 'ITEM_15', 'ITEM_16'],
          ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
          ['ITEM_13', 'ITEM_14', 'ITEM_15', 'ITEM_16'],
          ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12'],
          ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4']
        ])
      })
      it('empty cells stay empty', () => {
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              [null, 'ITEM_6', 'ITEM_7', null]
            ],
            2
          )
        ).to.eql([[null, 'ITEM_6', 'ITEM_7', null]])
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', null, 'ITEM_12'],
              [null, 'ITEM_14', 'ITEM_15', 'ITEM_16'],
              ['ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
            ],
            4,
            2,
            4,
            3,
            1
          )
        ).to.eql([
          [null, 'ITEM_14', 'ITEM_15', 'ITEM_16'],
          ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
          [null, 'ITEM_14', 'ITEM_15', 'ITEM_16'],
          ['ITEM_9', 'ITEM_10', null, 'ITEM_12'],
          ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4']
        ])
      })
      it('can provide num_row(s) as array', () => {
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              [null, 'ITEM_6', 'ITEM_7', null]
            ],
            [2]
          )
        ).to.eql([[null, 'ITEM_6', 'ITEM_7', null]])
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', null, 'ITEM_12'],
              [null, 'ITEM_14', 'ITEM_15', 'ITEM_16'],
              ['ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
            ],
            [4, 2],
            4,
            [3, 1]
          )
        ).to.eql([
          [null, 'ITEM_14', 'ITEM_15', 'ITEM_16'],
          ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
          [null, 'ITEM_14', 'ITEM_15', 'ITEM_16'],
          ['ITEM_9', 'ITEM_10', null, 'ITEM_12'],
          ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4']
        ])
      })

      it('when negative num_row(s) provided => select back from the end of array', () => {
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
            ],
            -2
          )
        ).to.eql([['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']])
        expect(
          lookup.CHOOSEROWS(
            [
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12'],
              ['ITEM_13', 'ITEM_14', 'ITEM_15', 'ITEM_16'],
              ['ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
            ],
            -3,
            [2, -4],
            -1
          )
        ).to.eql([
          ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12'],
          ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
          ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
          ['ITEM_17', 'ITEM_18', 'ITEM_19', 'ITEM_20']
        ])
      })
    })
  })

  it('COLUMN', () => {
    expect(lookup.COLUMN()).to.equal(error.na)
    expect(
      lookup.COLUMN([
        [1, 2],
        [2, 3],
        [2, 4]
      ])
    ).to.equal(error.na)
    expect(
      lookup.COLUMN(
        [
          [1, 2],
          [2, 3],
          [2, 4]
        ],
        -1
      )
    ).to.equal(error.num)
    expect(lookup.COLUMN('hello', 1)).to.equal(error.value)
    expect(
      lookup.COLUMN(
        [
          [1, 2],
          [2, 3],
          [2, 4]
        ],
        0
      )
    ).to.eql([[1], [2], [2]])
    expect(
      lookup.COLUMN(
        [
          [1, 2],
          [2, 3],
          [2, 4]
        ],
        1
      )
    ).to.eql([[2], [3], [4]])
    expect(lookup.COLUMN([], 0)).to.equal(error.ref)
  })

  it('COLUMNS', () => {
    expect(lookup.COLUMNS()).to.equal(error.na)
    expect(lookup.COLUMNS(1)).to.equal(error.value)
    expect(lookup.COLUMNS([])).to.eql(0)
    expect(
      lookup.COLUMNS([
        [1, 2],
        [2, 3],
        [2, 4]
      ])
    ).to.equal(2)
    expect(lookup.COLUMNS([[1, 2]])).to.equal(2)
    expect(lookup.COLUMNS([1, 2])).to.equal(1)
  })

  describe('DROP', () => {
    describe('args: (array, rows, [columns])', () => {
      describe('should drop rows / columns from array', () => {
        describe('Only rows provided', () => {
          it('when rows args = 0 explicitely => equals to provided array', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                0
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6'],
              ['ITEM_7', 'ITEM_8', 'ITEM_9']
            ])
          })

          it('when positive rows arg (1 <= rows <= length), drops from start of array', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                2
              )
            ).to.eql([['ITEM_7', 'ITEM_8', 'ITEM_9']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                1
              )
            ).to.eql([
              ['ITEM_4', 'ITEM_5', 'ITEM_6'],
              ['ITEM_7', 'ITEM_8', 'ITEM_9']
            ])
          })

          it('when negative rows arg (-length <= rows <= -1), drops from end of array', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -2
              )
            ).to.eql([['ITEM_1', 'ITEM_2', 'ITEM_3']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -1
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6']
            ])
          })
        })

        describe('Only columns provided', () => {
          it('when columns args = 0 explicitely => equals to provided array', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                0
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6'],
              ['ITEM_7', 'ITEM_8', 'ITEM_9']
            ])
          })

          it('when positive columns arg (1 <= columns <= length), drops from start of row array', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                undefined,
                2
              )
            ).to.eql([['ITEM_3'], ['ITEM_6'], ['ITEM_9']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                null,
                1
              )
            ).to.eql([
              ['ITEM_2', 'ITEM_3'],
              ['ITEM_5', 'ITEM_6'],
              ['ITEM_8', 'ITEM_9']
            ])
          })

          it('when negative columns arg (-length <= columns <= -1), drops from end of row array', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                undefined,
                -2
              )
            ).to.eql([['ITEM_1'], ['ITEM_4'], ['ITEM_7']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                null,
                -1
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2'],
              ['ITEM_4', 'ITEM_5'],
              ['ITEM_7', 'ITEM_8']
            ])
          })
        })

        describe('Rows and columns provided', () => {
          it('when args = 0 explicitely => equals to provided array', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                0,
                0
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6'],
              ['ITEM_7', 'ITEM_8', 'ITEM_9']
            ])
          })

          it('with positive args, drops from start of rows, then start of columns', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                1,
                2
              )
            ).to.eql([['ITEM_6'], ['ITEM_9']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                2,
                1
              )
            ).to.eql([['ITEM_8', 'ITEM_9']])
          })

          it('with negative args, drops from end of rows, then end of columns', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -1,
                -2
              )
            ).to.eql([['ITEM_1'], ['ITEM_4']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -2,
                -1
              )
            ).to.eql([['ITEM_1', 'ITEM_2']])
          })

          it('can mix positive and negative args', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                1,
                -2
              )
            ).to.eql([['ITEM_4'], ['ITEM_7']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -2,
                1
              )
            ).to.eql([['ITEM_2', 'ITEM_3']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                2,
                2
              )
            ).to.eql([['ITEM_9']])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -2,
                -2
              )
            ).to.eql([['ITEM_1']])
          })
        })

        describe('Empty cells on array', () => {
          it('stay empty on drop', () => {
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', null],
                  ['ITEM_7', null, 'ITEM_9']
                ],
                1,
                1
              )
            ).to.eql([
              ['ITEM_5', null],
              [null, 'ITEM_9']
            ])
            expect(
              lookup.DROP(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', null],
                  ['ITEM_7', null, 'ITEM_9']
                ],
                -1,
                2
              )
            ).to.eql([['ITEM_3'], [null]])
          })
        })
      })

      describe('throw error #CALC!', () => {
        it('when rows (positive or negative) arg exceed rows length', () => {
          expect(
            lookup.DROP(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                ['ITEM_7', 'ITEM_8', 'ITEM_9']
              ],
              4
            )
          ).to.equal(error.calc)
          expect(
            lookup.DROP(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                ['ITEM_7', 'ITEM_8', 'ITEM_9']
              ],
              -4
            )
          ).to.equal(error.calc)
        })

        it('when columns (positive or negative) arg exceed columns length', () => {
          expect(
            lookup.DROP(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                ['ITEM_7', 'ITEM_8', 'ITEM_9']
              ],
              0,
              4
            )
          ).to.equal(error.calc)
          expect(
            lookup.DROP(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                ['ITEM_7', 'ITEM_8', 'ITEM_9']
              ],
              0,
              -4
            )
          ).to.equal(error.calc)
        })

        it('when at least rows / columns args exceed array rows / columns size', () => {
          expect(
            lookup.DROP(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                ['ITEM_7', 'ITEM_8', 'ITEM_9']
              ],
              -5,
              2
            )
          ).to.equal(error.calc)
          expect(
            lookup.DROP(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                ['ITEM_7', 'ITEM_8', 'ITEM_9']
              ],
              5,
              -2
            )
          ).to.equal(error.calc)
          expect(
            lookup.DROP(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                ['ITEM_7', 'ITEM_8', 'ITEM_9']
              ],
              2,
              -5
            )
          ).to.equal(error.calc)
          expect(
            lookup.DROP(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                ['ITEM_7', 'ITEM_8', 'ITEM_9']
              ],
              -2,
              5
            )
          ).to.equal(error.calc)
        })
      })
    })
  })

  describe('EXPAND', () => {
    describe('args: (array, [rows], [columns], [pad_with])', () => {
      describe('should expands given array to specified row and column dimensions', () => {
        it('examples from Microsoft docs', () => {
          expect(
            lookup.EXPAND(
              [
                [1, 2],
                [3, 4]
              ],
              3,
              3
            )
          ).to.eql([
            [1, 2, error.na],
            [3, 4, error.na],
            [error.na, error.na, error.na]
          ])
          expect(
            lookup.EXPAND(
              [
                [1, 2],
                [3, 4]
              ],
              3,
              3,
              '-'
            )
          ).to.eql([
            [1, 2, '-'],
            [3, 4, '-'],
            ['-', '-', '-']
          ])
        })

        it('when neither rows nor columns provided => returns input array (shallow) copy', () => {
          expect(
            lookup.EXPAND([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6']
            ])
          ).to.eql([
            ['ITEM_1', 'ITEM_2', 'ITEM_3'],
            ['ITEM_4', 'ITEM_5', 'ITEM_6']
          ])
        })

        it('when rows and / or columns provided (with pad_with) => init new matrix and fill cells from top-left from given array', () => {
          expect(
            lookup.EXPAND(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              3,
              undefined,
              'PAD_WITH_VALUE'
            )
          ).to.eql([
            ['ITEM_1', 'ITEM_2', 'ITEM_3'],
            ['ITEM_4', 'ITEM_5', 'ITEM_6'],
            ['PAD_WITH_VALUE', 'PAD_WITH_VALUE', 'PAD_WITH_VALUE']
          ])
          expect(
            lookup.EXPAND(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              undefined,
              5,
              'PAD_WITH_VALUE'
            )
          ).to.eql([
            ['ITEM_1', 'ITEM_2', 'ITEM_3', 'PAD_WITH_VALUE', 'PAD_WITH_VALUE'],
            ['ITEM_4', 'ITEM_5', 'ITEM_6', 'PAD_WITH_VALUE', 'PAD_WITH_VALUE']
          ])
          expect(
            lookup.EXPAND(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              3,
              4,
              'PAD_WITH_VALUE'
            )
          ).to.eql([
            ['ITEM_1', 'ITEM_2', 'ITEM_3', 'PAD_WITH_VALUE'],
            ['ITEM_4', 'ITEM_5', 'ITEM_6', 'PAD_WITH_VALUE'],
            ['PAD_WITH_VALUE', 'PAD_WITH_VALUE', 'PAD_WITH_VALUE', 'PAD_WITH_VALUE']
          ])
        })

        it('empty cells stay empty', () => {
          expect(
            lookup.EXPAND(
              [
                ['ITEM_1', null, 'ITEM_3'],
                [null, 'ITEM_5', null]
              ],
              3,
              4,
              'PAD_WITH_VALUE'
            )
          ).to.eql([
            ['ITEM_1', null, 'ITEM_3', 'PAD_WITH_VALUE'],
            [null, 'ITEM_5', null, 'PAD_WITH_VALUE'],
            ['PAD_WITH_VALUE', 'PAD_WITH_VALUE', 'PAD_WITH_VALUE', 'PAD_WITH_VALUE']
          ])
        })
      })

      describe('throws error', () => {
        it('when defined rows and / or columns less than given array size => #VALUE!', () => {
          expect(
            lookup.EXPAND(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              1,
              2
            )
          ).to.equal(error.value)
          expect(
            lookup.EXPAND(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              3,
              1
            )
          ).to.equal(error.value)
          expect(
            lookup.EXPAND(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              1,
              4
            )
          ).to.equal(error.value)
        })

        it('when no pad_with provided => #N/A will replace empty cell after expand', () => {
          expect(
            lookup.EXPAND(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              3,
              4
            )
          ).to.eql([
            ['ITEM_1', 'ITEM_2', 'ITEM_3', error.na],
            ['ITEM_4', 'ITEM_5', 'ITEM_6', error.na],
            [error.na, error.na, error.na, error.na]
          ])
        })
      })
    })
  })

  describe('MATCH', () => {
    it('should throw an error in case of missing arguments', () => {
      expect(lookup.MATCH()).to.equal(error.na)
      expect(lookup.MATCH(1)).to.equal(error.na)
      expect(lookup.MATCH(null, 1)).to.equal(error.na)
    })

    it('should return the following values', () => {
      expect(lookup.MATCH(0, [7, 1, 0, 3, 4, 100, 7], 0)).to.equal(3)
      expect(lookup.MATCH(1, [0, 1, 2, 3, 4, 100, 7])).to.equal(2)
      expect(lookup.MATCH(1, [[0], [1], [2], [3], [4]])).to.equal(2)
      expect(lookup.MATCH(4, [0, 1, 2, 3, 4, 100, 7], 1)).to.equal(5)
      expect(lookup.MATCH(4, [0, 1, 2, 3, 4, 100, 7], 0)).to.equal(5)
      expect(lookup.MATCH(4, [100, 7, 4, 3, 2, 1, 0], -1)).to.equal(3)
      expect(lookup.MATCH(5, [0, 1, 2, 3, 4, 100, 7], 1)).to.equal(5)
      expect(lookup.MATCH(5, [0, 1, 2, 3, 4, 100, 7], 0)).to.equal(error.na)
      expect(lookup.MATCH(5, [100, 7, 4, 3, 2, 1, 0], -1)).to.equal(2)
      expect(lookup.MATCH(4, [0, 1, 2, 3, 4, 100, 7], 2)).to.equal(5)
      expect(lookup.MATCH(4, [0, 1, 2, 3, 4, 100, 7], -2)).to.equal(error.na)
      expect(lookup.MATCH('j*b', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(2)
      expect(lookup.MATCH('j?b', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(error.na)
      expect(lookup.MATCH('j??b', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(2)
      expect(lookup.MATCH('j???b', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(error.na)
      expect(lookup.MATCH('j???', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(1)
      expect(lookup.MATCH('jimc', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(3)
      expect(lookup.MATCH('jimc', ['jimd', 'jimb', 'jima', 'bernie'], -1)).to.equal(1)
      expect(lookup.MATCH('jimc', ['jima', 'jimb', 'jimd', 'bernie'], 1)).to.equal(2)
      expect(lookup.MATCH('ji**', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(1)
      expect(lookup.MATCH('*mc', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(3)
      expect(lookup.MATCH('*er*', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(4)
      expect(lookup.MATCH('jima~.', ['jima.', 'jimb', 'jimc', 'bernie'], 0)).to.equal(1)
      expect(lookup.MATCH('j~$ma', ['j$ma', 'jimb', 'jimc', 'bernie'], 0)).to.equal(1)
      expect(lookup.MATCH('*?c', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(3)
      expect(lookup.MATCH('*$c', ['jima', 'jimb', 'jimc', 'bernie'], 0)).to.equal(error.na)
      expect(lookup.MATCH('selected', ['not_selected', 'not_selected', 'selected', 'not_selected'], 0)).to.equal(3)
    })

    it('should match with string containing ignored regex symbols', () => {
      expect(lookup.MATCH('Under (200)', [['Under (200)'], ['200-350']], 0)).to.equal(1)
      expect(lookup.MATCH('Under [200]', [['Under [200]'], ['200-350']], 0)).to.equal(1)
      expect(lookup.MATCH('500+', [['Under 200'], ['200-349'], ['350-500'], ['500+']], 0)).to.equal(4)
      expect(lookup.MATCH('5*3', [['Under 200'], ['200-349'], ['5*3'], ['500+']], 0)).to.equal(3)
    })

    it('should work with mixed type elements in the lookup_array', () => {
      expect(lookup.MATCH('jimc', ['jima', 4, null, undefined, 'jimc', 'bernie'], 0)).to.equal(5)
    })

    // recorded in Excel
    it('should refuse a text as lookup_array, but search in a single number or cell', () => {
      expect(lookup.MATCH('x', 'x', 0)).to.equal(error.value)
      expect(lookup.MATCH(5, 'x', 0)).to.equal(error.value)
      expect(lookup.MATCH(5, 5, 0)).to.equal(error.na)
      expect(lookup.VLOOKUP(5, 5, 1)).to.equal(error.na)
      expect(lookup.HLOOKUP(5, true, 1)).to.equal(error.na)
      expect(lookup.MATCH('x', [['x']], 0)).to.equal(1)
    })
  })

  it('ROW', () => {
    expect(lookup.ROW()).to.equal(error.na)
    expect(
      lookup.ROW([
        [1, 2],
        [2, 3],
        [2, 4]
      ])
    ).to.equal(error.na)
    expect(
      lookup.ROW(
        [
          [1, 2],
          [2, 3],
          [2, 4]
        ],
        -1
      )
    ).to.equal(error.num)
    expect(lookup.ROW('hello', 1)).to.equal(error.value)
    expect(
      lookup.ROW(
        [
          [1, 2],
          [2, 3],
          [2, 4]
        ],
        0
      )
    ).to.eql([1, 2])
    expect(
      lookup.ROW(
        [
          [1, 2],
          [2, 3],
          [2, 4]
        ],
        2
      )
    ).to.eql([2, 4])
    expect(
      lookup.ROW(
        [
          [1, 2],
          [2, 3],
          [2, 4]
        ],
        3
      )
    ).to.equal(error.ref)
    expect(lookup.ROW([], 3)).to.equal(error.ref)
  })

  it('ROWS', () => {
    expect(lookup.ROWS()).to.equal(error.na)
    expect(lookup.ROWS(1)).to.equal(error.value)
    expect(lookup.ROWS([])).to.eql(0)
    expect(
      lookup.ROWS([
        [1, 2],
        [2, 3],
        [2, 4]
      ])
    ).to.equal(3)
    expect(lookup.ROWS([[1, 2]])).to.equal(1)
    expect(lookup.ROWS([1, 2])).to.equal(2)
  })

  describe('SORT', () => {
    it('should sort array containing numbers by column in ascending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9]
          ],
          1,
          1,
          true
        )
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ])
      expect(
        lookup.SORT(
          [
            [3, 2, 1],
            [6, 5, 4],
            [9, 8, 7]
          ],
          1,
          1,
          true
        )
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ])
      expect(
        lookup.SORT(
          [
            [2, 3, 1],
            [5, 6, 4],
            [8, 9, 7]
          ],
          1,
          1,
          true
        )
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ])
      expect(lookup.SORT([[1, 2, 3]], 1, 1, true)).to.eql([[1, 2, 3]])
      expect(lookup.SORT([[3, 2, 1]], 1, 1, true)).to.eql([[1, 2, 3]])
      expect(lookup.SORT([[2, 3, 1]], 1, 1, true)).to.eql([[1, 2, 3]])
      expect(lookup.SORT([[1], [2], [3]], 1, 1, true)).to.eql([[1], [2], [3]])
      expect(lookup.SORT([[3], [2], [1]], 1, 1, true)).to.eql([[3], [2], [1]])
      expect(lookup.SORT([[2], [3], [1]], 1, 1, true)).to.eql([[2], [3], [1]])
      expect(lookup.SORT([[1]], 1, 1, true)).to.eql([[1]])
    })

    it('should sort array containing strings by column in ascending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'h', 'i']
          ],
          1,
          1,
          true
        )
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(
        lookup.SORT(
          [
            ['c', 'b', 'a'],
            ['f', 'e', 'd'],
            ['i', 'h', 'g']
          ],
          1,
          1,
          true
        )
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(
        lookup.SORT(
          [
            ['b', 'c', 'a'],
            ['e', 'f', 'd'],
            ['h', 'i', 'g']
          ],
          1,
          1,
          true
        )
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(lookup.SORT([['a', 'b', 'c']], 1, 1, true)).to.eql([['a', 'b', 'c']])
      expect(lookup.SORT([['c', 'b', 'a']], 1, 1, true)).to.eql([['a', 'b', 'c']])
      expect(lookup.SORT([['b', 'c', 'a']], 1, 1, true)).to.eql([['a', 'b', 'c']])
      expect(lookup.SORT([['a'], ['b'], ['c']], 1, 1, true)).to.eql([['a'], ['b'], ['c']])
      expect(lookup.SORT([['c'], ['b'], ['a']], 1, 1, true)).to.eql([['c'], ['b'], ['a']])
      expect(lookup.SORT([['b'], ['c'], ['a']], 1, 1, true)).to.eql([['b'], ['c'], ['a']])
      expect(lookup.SORT([['a']], 1, 1, true)).to.eql([['a']])
    })

    it('should sort array containing numbers and strings by column in ascending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            ['d', 'e', 'f'],
            [7, 8, 9]
          ],
          1,
          1,
          true
        )
      ).to.eql([
        [1, 2, 3],
        ['d', 'e', 'f'],
        [7, 8, 9]
      ])
      expect(
        lookup.SORT(
          [
            ['a', 2, 3],
            [6, 'e', 'f'],
            [7, 8, 9]
          ],
          1,
          1,
          true
        )
      ).to.eql([
        [2, 3, 'a'],
        ['e', 'f', 6],
        [8, 9, 7]
      ])
      expect(
        lookup.SORT(
          [
            ['a', 2, 3],
            ['d', 5, 6],
            ['g', 8, 9]
          ],
          1,
          1,
          true
        )
      ).to.eql([
        [2, 3, 'a'],
        [5, 6, 'd'],
        [8, 9, 'g']
      ])
      expect(
        lookup.SORT(
          [
            [2, 3, 'a'],
            [5, 6, 'd'],
            [8, 9, 'g']
          ],
          1,
          1,
          true
        )
      ).to.eql([
        [2, 3, 'a'],
        [5, 6, 'd'],
        [8, 9, 'g']
      ])
      expect(lookup.SORT([[2, 3, 'a']], 1, 1, true)).to.eql([[2, 3, 'a']])
      expect(lookup.SORT([['a', 2, 3]], 1, 1, true)).to.eql([[2, 3, 'a']])
      expect(lookup.SORT([['a'], [2], [3]], 1, 1, true)).to.eql([['a'], [2], [3]])
    })

    it('should sort array containing numbers by column in descending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9]
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        [3, 2, 1],
        [6, 5, 4],
        [9, 8, 7]
      ])
      expect(
        lookup.SORT(
          [
            [3, 2, 1],
            [6, 5, 4],
            [9, 8, 7]
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        [3, 2, 1],
        [6, 5, 4],
        [9, 8, 7]
      ])
      expect(
        lookup.SORT(
          [
            [2, 3, 1],
            [5, 6, 4],
            [8, 9, 7]
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        [3, 2, 1],
        [6, 5, 4],
        [9, 8, 7]
      ])
      expect(lookup.SORT([[1, 2, 3]], 1, -1, true)).to.eql([[3, 2, 1]])
      expect(lookup.SORT([[3, 2, 1]], 1, -1, true)).to.eql([[3, 2, 1]])
      expect(lookup.SORT([[2, 3, 1]], 1, -1, true)).to.eql([[3, 2, 1]])
      expect(lookup.SORT([[1], [2], [3]], 1, -1, true)).to.eql([[1], [2], [3]])
      expect(lookup.SORT([[3], [2], [1]], 1, -1, true)).to.eql([[3], [2], [1]])
      expect(lookup.SORT([[2], [3], [1]], 1, -1, true)).to.eql([[2], [3], [1]])
      expect(lookup.SORT([[1]], 1, -1, true)).to.eql([[1]])
    })

    it('should sort array containing strings by column in descending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'h', 'i']
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        ['c', 'b', 'a'],
        ['f', 'e', 'd'],
        ['i', 'h', 'g']
      ])
      expect(
        lookup.SORT(
          [
            ['c', 'b', 'a'],
            ['f', 'e', 'd'],
            ['i', 'h', 'g']
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        ['c', 'b', 'a'],
        ['f', 'e', 'd'],
        ['i', 'h', 'g']
      ])
      expect(lookup.SORT([['a', 'b', 'c']], 1, -1, true)).to.eql([['c', 'b', 'a']])
      expect(lookup.SORT([['c', 'b', 'a']], 1, -1, true)).to.eql([['c', 'b', 'a']])
      expect(lookup.SORT([['b', 'c', 'a']], 1, -1, true)).to.eql([['c', 'b', 'a']])
      expect(lookup.SORT([['a'], ['b'], ['c']], 1, -1, true)).to.eql([['a'], ['b'], ['c']])
      expect(lookup.SORT([['c'], ['b'], ['a']], 1, -1, true)).to.eql([['c'], ['b'], ['a']])
      expect(lookup.SORT([['b'], ['c'], ['a']], 1, -1, true)).to.eql([['b'], ['c'], ['a']])
      expect(lookup.SORT([['a']], 1, -1, true)).to.eql([['a']])
    })

    it('should sort array containing numbers and strings by column in descending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            ['d', 'e', 'f'],
            [7, 8, 9]
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        [3, 2, 1],
        ['f', 'e', 'd'],
        [9, 8, 7]
      ])
      expect(
        lookup.SORT(
          [
            ['a', 2, 3],
            [6, 'e', 'f'],
            [7, 8, 9]
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        ['a', 3, 2],
        [6, 'f', 'e'],
        [7, 9, 8]
      ])
      expect(
        lookup.SORT(
          [
            ['a', 2, 3],
            ['d', 5, 6],
            ['g', 8, 9]
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        ['a', 3, 2],
        ['d', 6, 5],
        ['g', 9, 8]
      ])
      expect(
        lookup.SORT(
          [
            [2, 3, 'a'],
            [5, 6, 'd'],
            [8, 9, 'g']
          ],
          1,
          -1,
          true
        )
      ).to.eql([
        ['a', 3, 2],
        ['d', 6, 5],
        ['g', 9, 8]
      ])
      expect(lookup.SORT([[2, 3, 'a']], 1, -1, true)).to.eql([['a', 3, 2]])
      expect(lookup.SORT([['a', 2, 3]], 1, -1, true)).to.eql([['a', 3, 2]])
      expect(lookup.SORT([['a'], [2], [3]], 1, -1, true)).to.eql([['a'], [2], [3]])
    })

    it('should sort array by column with varying sort index', () => {
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9]
          ],
          2,
          1,
          true
        )
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ])
      expect(
        lookup.SORT(
          [
            [3, 2, 1],
            [6, 5, 4],
            [9, 8, 7]
          ],
          3,
          1,
          true
        )
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ])
      expect(
        lookup.SORT(
          [
            [2, 3, 1],
            [5, 6, 4],
            [8, 9, 7]
          ],
          3,
          -1,
          true
        )
      ).to.eql([
        [3, 2, 1],
        [6, 5, 4],
        [9, 8, 7]
      ])
      expect(
        lookup.SORT(
          [
            ['a', 2, 3],
            [6, 'e', 'f'],
            [7, 8, 9]
          ],
          3,
          -1,
          true
        )
      ).to.eql([
        [3, 2, 'a'],
        ['f', 'e', 6],
        [9, 8, 7]
      ])
      expect(
        lookup.SORT(
          [
            ['a', 2, 3],
            ['d', 5, 6],
            ['g', 8, 9]
          ],
          2,
          1,
          true
        )
      ).to.eql([
        [2, 3, 'a'],
        [5, 6, 'd'],
        [8, 9, 'g']
      ])
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'h', 'i']
          ],
          2,
          -1,
          true
        )
      ).to.eql([
        ['c', 'b', 'a'],
        ['f', 'e', 'd'],
        ['i', 'h', 'g']
      ])
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'h', 'i']
          ],
          3,
          1,
          true
        )
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(lookup.SORT([[1], [2], [3]], 2, -1, true)).to.eql([[1], [2], [3]])
      expect(lookup.SORT([[3], [2], [1]], 2, -1, true)).to.eql([[3], [2], [1]])
      expect(lookup.SORT([[2], [3], [1]], 3, -1, true)).to.eql([[2], [3], [1]])
      expect(lookup.SORT([['a'], [2], [3]], 2, -1, true)).to.eql([['a'], [2], [3]])
      expect(lookup.SORT([['a'], [2], [3]], 3, 1, true)).to.eql([['a'], [2], [3]])
      expect(lookup.SORT([['a'], ['b'], ['c']], 2, -1, true)).to.eql([['a'], ['b'], ['c']])
      expect(lookup.SORT([['a'], ['b'], ['c']], 3, 1, true)).to.eql([['a'], ['b'], ['c']])
    })

    it('should sort array containing numbers by row in ascending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9]
          ],
          1,
          1,
          false
        )
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ])
      expect(
        lookup.SORT([
          [7, 8, 9],
          [4, 5, 6],
          [1, 2, 3]
        ])
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ])
      expect(
        lookup.SORT([
          [4, 5, 6],
          [7, 8, 9],
          [1, 2, 3]
        ])
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ])
      expect(lookup.SORT([[1, 2, 3]])).to.eql([[1, 2, 3]])
      expect(lookup.SORT([[3, 2, 1]], 1, 1)).to.eql([[3, 2, 1]])
      expect(lookup.SORT([[2, 3, 1]], 1)).to.eql([[2, 3, 1]])
      expect(lookup.SORT([[1], [2], [3]], 1, 1, false)).to.eql([[1], [2], [3]])
      expect(lookup.SORT([[3], [2], [1]])).to.eql([[1], [2], [3]])
      expect(lookup.SORT([[2], [3], [1]], 1)).to.eql([[1], [2], [3]])
      expect(lookup.SORT([[1]], 1, 1, false)).to.eql([[1]])
    })

    it('should sort array containing strings by row in ascending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'h', 'i']
          ],
          1,
          1,
          false
        )
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(
        lookup.SORT([
          ['g', 'h', 'i'],
          ['d', 'e', 'f'],
          ['a', 'b', 'c']
        ])
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(
        lookup.SORT([
          ['d', 'e', 'f'],
          ['g', 'h', 'i'],
          ['a', 'b', 'c']
        ])
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(lookup.SORT([['a', 'b', 'c']])).to.eql([['a', 'b', 'c']])
      expect(lookup.SORT([['c', 'b', 'a']], 1, 1)).to.eql([['c', 'b', 'a']])
      expect(lookup.SORT([['b', 'c', 'a']], 1)).to.eql([['b', 'c', 'a']])
      expect(lookup.SORT([['a'], ['b'], ['c']], 1, 1, false)).to.eql([['a'], ['b'], ['c']])
      expect(lookup.SORT([['c'], ['b'], ['a']])).to.eql([['a'], ['b'], ['c']])
      expect(lookup.SORT([['b'], ['c'], ['a']], 1)).to.eql([['a'], ['b'], ['c']])
      expect(lookup.SORT([['a']], 1, 1, false)).to.eql([['a']])
    })

    it('should sort array containing numbers and strings by row in ascending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            ['a', 'b', 'c'],
            [4, 5, 6]
          ],
          1,
          1,
          false
        )
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        ['a', 'b', 'c']
      ])
      expect(
        lookup.SORT([
          ['a', 'b', 'c'],
          [4, 5, 6],
          [1, 2, 3]
        ])
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        ['a', 'b', 'c']
      ])
      expect(
        lookup.SORT([
          [4, 5, 6],
          ['a', 'b', 'c'],
          [1, 2, 3]
        ])
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        ['a', 'b', 'c']
      ])
      expect(lookup.SORT([[1, 'a', 2]])).to.eql([[1, 'a', 2]])
      expect(lookup.SORT([[2, 'a', 1]], 1, 1)).to.eql([[2, 'a', 1]])
      expect(lookup.SORT([['a', 2, 1]], 1)).to.eql([['a', 2, 1]])
      expect(
        lookup.SORT(
          [
            [1, 'a'],
            [2, 'b'],
            [3, 'c']
          ],
          1,
          1,
          false
        )
      ).to.eql([
        [1, 'a'],
        [2, 'b'],
        [3, 'c']
      ])
      expect(lookup.SORT([['a'], ['b'], [1]])).to.eql([[1], ['a'], ['b']])
      expect(lookup.SORT([[2], ['b'], ['a']], 1)).to.eql([[2], ['a'], ['b']])
    })

    it('should sort array containing numbers by row in descending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9]
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        [7, 8, 9],
        [4, 5, 6],
        [1, 2, 3]
      ])
      expect(
        lookup.SORT(
          [
            [7, 8, 9],
            [4, 5, 6],
            [1, 2, 3]
          ],
          1,
          -1
        )
      ).to.eql([
        [7, 8, 9],
        [4, 5, 6],
        [1, 2, 3]
      ])
      expect(
        lookup.SORT(
          [
            [4, 5, 6],
            [7, 8, 9],
            [1, 2, 3]
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        [7, 8, 9],
        [4, 5, 6],
        [1, 2, 3]
      ])
      expect(lookup.SORT([[1, 2, 3]], 1, -1)).to.eql([[1, 2, 3]])
      expect(lookup.SORT([[3, 2, 1]], 1, -1)).to.eql([[3, 2, 1]])
      expect(lookup.SORT([[2, 3, 1]], 1, -1)).to.eql([[2, 3, 1]])
      expect(lookup.SORT([[1], [2], [3]], 1, -1, false)).to.eql([[3], [2], [1]])
      expect(lookup.SORT([[3], [2], [1]], 1, -1)).to.eql([[3], [2], [1]])
      expect(lookup.SORT([[2], [3], [1]], 1, -1)).to.eql([[3], [2], [1]])
      expect(lookup.SORT([[1]], 1, -1)).to.eql([[1]])
    })

    it('should sort array containing strings by row in descending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'h', 'i']
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        ['g', 'h', 'i'],
        ['d', 'e', 'f'],
        ['a', 'b', 'c']
      ])
      expect(
        lookup.SORT(
          [
            ['g', 'h', 'i'],
            ['d', 'e', 'f'],
            ['a', 'b', 'c']
          ],
          1,
          -1
        )
      ).to.eql([
        ['g', 'h', 'i'],
        ['d', 'e', 'f'],
        ['a', 'b', 'c']
      ])
      expect(
        lookup.SORT(
          [
            ['d', 'e', 'f'],
            ['g', 'h', 'i'],
            ['a', 'b', 'c']
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        ['g', 'h', 'i'],
        ['d', 'e', 'f'],
        ['a', 'b', 'c']
      ])
      expect(lookup.SORT([['a', 'b', 'c']], 1, -1)).to.eql([['a', 'b', 'c']])
      expect(lookup.SORT([['c', 'b', 'a']], 1, -1)).to.eql([['c', 'b', 'a']])
      expect(lookup.SORT([['b', 'c', 'a']], 1, -1)).to.eql([['b', 'c', 'a']])
      expect(lookup.SORT([['a'], ['b'], ['c']], 1, -1, false)).to.eql([['c'], ['b'], ['a']])
      expect(lookup.SORT([['c'], ['b'], ['a']], 1, -1)).to.eql([['c'], ['b'], ['a']])
      expect(lookup.SORT([['b'], ['c'], ['a']], 1, -1)).to.eql([['c'], ['b'], ['a']])
      expect(lookup.SORT([['a']], 1, -1)).to.eql([['a']])
    })

    it('should sort array containing numbers and strings by row in descending order with sort index of 1', () => {
      expect(
        lookup.SORT(
          [
            [1, 'a', 3],
            [4, 'b', 6],
            [7, 'c', 9]
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        [7, 'c', 9],
        [4, 'b', 6],
        [1, 'a', 3]
      ])
      expect(
        lookup.SORT(
          [
            [7, 'c', 9],
            [4, 'b', 6],
            [1, 'a', 3]
          ],
          1,
          -1
        )
      ).to.eql([
        [7, 'c', 9],
        [4, 'b', 6],
        [1, 'a', 3]
      ])
      expect(
        lookup.SORT(
          [
            [4, 'b', 6],
            [7, 'c', 9],
            [1, 'a', 3]
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        [7, 'c', 9],
        [4, 'b', 6],
        [1, 'a', 3]
      ])
      expect(
        lookup.SORT(
          [
            ['a', 1, 'c'],
            ['a', 'b', 'c'],
            [1, 2, 3]
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        ['a', 1, 'c'],
        ['a', 'b', 'c'],
        [1, 2, 3]
      ])
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            ['a', 1, 'c'],
            ['a', 'b', 'c']
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        ['a', 1, 'c'],
        ['a', 'b', 'c'],
        [1, 2, 3]
      ])
      expect(lookup.SORT([['a', 'b', 1]], 1, -1)).to.eql([['a', 'b', 1]])
      expect(lookup.SORT([[1, 'b', 'a']], 1, -1)).to.eql([[1, 'b', 'a']])
      expect(lookup.SORT([['b', 1, 'a']], 1, -1)).to.eql([['b', 1, 'a']])
      expect(lookup.SORT([['a'], ['b'], [1]], 1, -1, false)).to.eql([['b'], ['a'], [1]])
      expect(lookup.SORT([[1], ['b'], ['a']], 1, -1)).to.eql([['b'], ['a'], [1]])
      expect(lookup.SORT([['b']], 1, -1)).to.eql([['b']])
    })

    it('should sort array by row with varying sort index', () => {
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'h', 'i']
          ],
          2,
          1
        )
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(
        lookup.SORT(
          [
            ['g', 'h', 'i'],
            ['d', 'e', 'f'],
            ['a', 'b', 'c']
          ],
          3,
          1
        )
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h', 'i']
      ])
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'h', 'i']
          ],
          3,
          -1
        )
      ).to.eql([
        ['g', 'h', 'i'],
        ['d', 'e', 'f'],
        ['a', 'b', 'c']
      ])
      expect(
        lookup.SORT(
          [
            [1, 'a', 3],
            [4, 'b', 6],
            [7, 'c', 9]
          ],
          2,
          1
        )
      ).to.eql([
        [1, 'a', 3],
        [4, 'b', 6],
        [7, 'c', 9]
      ])
      expect(
        lookup.SORT(
          [
            [7, 'c', 9],
            [4, 6, 'b'],
            [1, 'a', 3]
          ],
          3,
          -1
        )
      ).to.eql([
        [4, 6, 'b'],
        [7, 'c', 9],
        [1, 'a', 3]
      ])
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            [4, 5, 6]
          ],
          3,
          -1
        )
      ).to.eql([
        [4, 5, 6],
        [1, 2, 3]
      ])
      expect(lookup.SORT([[1, 2, 3]], 2, -1)).to.eql([[1, 2, 3]])
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            [4, 5, 6]
          ],
          2,
          1
        )
      ).to.eql([
        [1, 2, 3],
        [4, 5, 6]
      ])
      expect(lookup.SORT([[1, 2, 3]], 3, 1)).to.eql([[1, 2, 3]])
    })

    it('should sort array containing empty texts', () => {
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', '', 'f'],
            ['', '', '']
          ],
          1,
          -1
        )
      ).to.eql([
        ['d', '', 'f'],
        ['a', 'b', 'c'],
        ['', '', '']
      ])
      expect(
        lookup.SORT(
          [
            ['a', 'b', 'c'],
            ['d', '', 'f'],
            ['', '', '']
          ],
          1,
          1,
          true
        )
      ).to.eql([
        ['a', 'b', 'c'],
        ['d', '', 'f'],
        ['', '', '']
      ])
      expect(lookup.SORT([[''], ['a'], ['b'], [1]], 1, -1, false)).to.eql([['b'], ['a'], [''], [1]])
      expect(lookup.SORT([[1, 2, 3], [], [4, 5, 6]])).to.eql([
        [1, 2, 3],
        [4, 5, 6],
        [null, null, null]
      ])
      expect(lookup.SORT([[1, 2, 3], [], [4, 5, 6]], 1, 1, true)).to.eql([
        [1, 2, 3],
        [null, null, null],
        [4, 5, 6]
      ])
      expect(lookup.SORT([[1, 2, 3], [], [4, 5, 6]], 1, -1, true)).to.eql([
        [3, 2, 1],
        [null, null, null],
        [6, 5, 4]
      ])
      expect(lookup.SORT([[1, 2, 3], ['a']], 1, 1, true)).to.eql([
        [1, 2, 3],
        ['a', null, null]
      ])
      expect(
        lookup.SORT(
          [
            ['', '', ''],
            ['', '', ''],
            ['', '', '']
          ],
          1,
          -1,
          false
        )
      ).to.eql([
        ['', '', ''],
        ['', '', ''],
        ['', '', '']
      ])
      expect(
        lookup.SORT(
          [
            ['', '', ''],
            ['', '', ''],
            ['', '', '']
          ],
          3,
          1,
          true
        )
      ).to.eql([
        ['', '', ''],
        ['', '', ''],
        ['', '', '']
      ])
    })

    it('should sort one dimensional arrays', () => {
      expect(lookup.SORT([1, 2, 3])).to.eql([[1, 2, 3]])
      expect(lookup.SORT([3, 2, 1])).to.eql([[3, 2, 1]])
      expect(lookup.SORT([1, 2, 3], 1, 1, true)).to.eql([[1, 2, 3]])
      expect(lookup.SORT([3, 2, 1], 1, 1, true)).to.eql([[1, 2, 3]])
      expect(lookup.SORT([1, 2, 3], 1, -1)).to.eql([[1, 2, 3]])
      expect(lookup.SORT([1, 2, 3], 1, -1, true)).to.eql([[3, 2, 1]])
      expect(lookup.SORT([3, 2, 1]), 1, -1, false).to.eql([[3, 2, 1]])
      expect(lookup.SORT([3, 2, 1]), 1, -1, true).to.eql([[3, 2, 1]])
    })

    it('should return error with invalid inputs', () => {
      expect(lookup.SORT([[1, 2, 3]], 2, 1, true)).to.eql(error.value)
      expect(lookup.SORT([[1, 2, 3]], 0, 1, true)).to.eql(error.value)
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            ['a', 'b', 'c']
          ],
          1,
          100,
          true
        )
      ).to.eql(error.value)
      expect(
        lookup.SORT(
          [
            [1, 2, 3],
            ['a', 'b', 'c']
          ],
          1,
          1,
          'FALSEEE'
        )
      ).to.eql(error.value)
    })
  })

  describe('TAKE', () => {
    describe('args: (array, rows, [columns])', () => {
      describe('should take rows / columns from array', () => {
        describe('Only rows provided', () => {
          it('when positive rows arg, takes from start of array', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                2
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
            ])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                1
              )
            ).to.eql([['ITEM_1', 'ITEM_2', 'ITEM_3']])
          })

          it('when negative rows arg, takes from end of array', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                -2
              )
            ).to.eql([
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
            ])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -1
              )
            ).to.eql([['ITEM_7', 'ITEM_8', 'ITEM_9']])
          })

          it('when positive / negative rows arg exceed array row size, takes all rows', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                4
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
            ])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -5
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6'],
              ['ITEM_7', 'ITEM_8', 'ITEM_9']
            ])
          })
        })

        describe('Only columns provided', () => {
          it('when positive columns arg, takes from start of column array', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                undefined,
                2
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2'],
              ['ITEM_5', 'ITEM_6'],
              ['ITEM_9', 'ITEM_10']
            ])
          })

          it('when negative columns arg, takes from end of column array', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                undefined,
                -2
              )
            ).to.eql([
              ['ITEM_3', 'ITEM_4'],
              ['ITEM_7', 'ITEM_8'],
              ['ITEM_11', 'ITEM_12']
            ])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                undefined,
                -1
              )
            ).to.eql([['ITEM_3'], ['ITEM_6'], ['ITEM_9']])
          })

          it('when positive / negative columns arg exceed array col size, takes all columns', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                undefined,
                5
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
              ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
            ])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                undefined,
                -4
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6'],
              ['ITEM_7', 'ITEM_8', 'ITEM_9']
            ])
          })
        })

        describe('Rows and columns provided', () => {
          it('with positive args, takes from start of rows and columns', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                2,
                2
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2'],
              ['ITEM_5', 'ITEM_6']
            ])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                1,
                1
              )
            ).to.eql([['ITEM_1']])
          })

          it('with negative args, takes from end of rows and columns', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                -2,
                -2
              )
            ).to.eql([
              ['ITEM_7', 'ITEM_8'],
              ['ITEM_11', 'ITEM_12']
            ])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -1,
                -1
              )
            ).to.eql([['ITEM_9']])
          })

          it('can mix positive and negative args', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
                  ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8'],
                  ['ITEM_9', 'ITEM_10', 'ITEM_11', 'ITEM_12']
                ],
                2,
                -1
              )
            ).to.eql([['ITEM_4'], ['ITEM_8']])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                -1,
                2
              )
            ).to.eql([['ITEM_7', 'ITEM_8']])
          })

          it('with at least rows or columns exceeding array row / col size, takes all rows / columns', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                5,
                -1
              )
            ).to.eql([['ITEM_3'], ['ITEM_6'], ['ITEM_9']])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                2,
                -4
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6']
            ])
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', 'ITEM_5', 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                4,
                -10
              )
            ).to.eql([
              ['ITEM_1', 'ITEM_2', 'ITEM_3'],
              ['ITEM_4', 'ITEM_5', 'ITEM_6'],
              ['ITEM_7', 'ITEM_8', 'ITEM_9']
            ])
          })
        })

        describe('Empty cells on array', () => {
          it('stay empty on take', () => {
            expect(
              lookup.TAKE(
                [
                  ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', null, 'ITEM_6'],
                  [null, 'ITEM_8', 'ITEM_9']
                ],
                -2,
                -2
              )
            ).to.eql([
              [null, 'ITEM_6'],
              ['ITEM_8', 'ITEM_9']
            ])
            expect(
              lookup.TAKE(
                [
                  [null, 'ITEM_2', 'ITEM_3'],
                  ['ITEM_4', null, 'ITEM_6'],
                  ['ITEM_7', 'ITEM_8', 'ITEM_9']
                ],
                2,
                1
              )
            ).to.eql([[null], ['ITEM_4']])
          })
        })
      })

      describe('throw error #CALC!', () => {
        it('when at least rows / columns args is 0', () => {
          expect(
            lookup.TAKE(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              0
            )
          ).to.equal(error.calc)
          expect(
            lookup.TAKE(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              0,
              2
            )
          ).to.equal(error.calc)
          expect(
            lookup.TAKE(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              undefined,
              0
            )
          ).to.equal(error.calc)
          expect(
            lookup.TAKE(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              -2,
              0
            )
          ).to.equal(error.calc)
        })
      })
    })
  })

  it('TRANSPOSE', () => {
    expect(lookup.TRANSPOSE()).to.equal(error.na)
    expect(lookup.TRANSPOSE([])).to.eql([])
    expect(lookup.TRANSPOSE([1, 2, 3])).to.eql([[1], [2], [3]])
    expect(lookup.TRANSPOSE([[1, 2, 3]])).to.eql([[1], [2], [3]])
    expect(
      lookup.TRANSPOSE([
        [1, 2],
        [3, 4],
        [5, 6]
      ])
    ).to.eql([
      [1, 3, 5],
      [2, 4, 6]
    ])
    expect(
      lookup.TRANSPOSE([
        [1, 2, 3],
        [4, 5, 6]
      ])
    ).to.eql([
      [1, 4],
      [2, 5],
      [3, 6]
    ])
    expect(
      lookup.TRANSPOSE([
        [1, null, 3],
        [4, 5, undefined]
      ])
    ).to.eql([
      [1, 4],
      [null, 5],
      [3, undefined]
    ])
    // recorded in Excel: an empty cell on its own is 0, the elements of an array stay empty
    expect(lookup.TRANSPOSE(null)).to.eql([[0]])
    expect(lookup.TRANSPOSE([[null]])).to.eql([[0]])
    expect(lookup.TRANSPOSE('')).to.eql([['']])
    expect(lookup.TRANSPOSE(error.div0)).to.equal(error.div0)
  })

  // recorded in Excel
  describe('sizes, empty and missing arguments', () => {
    it('SEQUENCE and RANDARRAY read all arguments before the sizes', () => {
      expect(lookup.SEQUENCE(null)).to.equal(error.calc)
      expect(lookup.SEQUENCE(undefined, undefined)).to.eql([[1]])
      expect(lookup.SEQUENCE(-0.5)).to.equal(error.value)
      expect(lookup.SEQUENCE(0, -1)).to.equal(error.value)
      expect(lookup.SEQUENCE(1048577, 0)).to.equal(error.value)
      expect(lookup.SEQUENCE(0, 1, error.na)).to.equal(error.na)
      expect(lookup.SEQUENCE(1, 16385)[0].length).to.equal(16385)
    })

    it('EXPAND', () => {
      expect(lookup.EXPAND([[1], [2]], null)).to.equal(error.value)
      expect(lookup.EXPAND(1, 1, 1, [['p']])).to.equal(error.value)
      expect(lookup.EXPAND(1, 1, 2, undefined)).to.eql([[1, null]])
      expect(lookup.EXPAND(error.na, 0)).to.equal(error.na)
      expect(lookup.EXPAND(1, 1, 16385)[0].length).to.equal(16385)
      expect(lookup.EXPAND(1, 1, 1048577)).to.equal(error.num)
      expect(lookup.EXPAND(1, 1, 2147483648)).to.equal(error.value)
    })

    it('SORT and SORTBY round the order down', () => {
      expect(lookup.SORT([[1], [2]], 1, -0.5)).to.eql([[2], [1]])
      expect(lookup.SORT([[1], [2]], 1, -1.5)).to.equal(error.value)
      expect(lookup.SORT([[1], [2]], 1, 1.9)).to.eql([[1], [2]])
      expect(lookup.SORTBY([[1], [2]], [[1], [2]], -0.5)).to.eql([[2], [1]])
    })

    it('WRAPROWS and WRAPCOLS refuse one empty cell', () => {
      expect(lookup.WRAPROWS(null, 0)).to.equal(error.value)
      expect(lookup.WRAPCOLS([[null]], 1, 0)).to.equal(error.value)
      expect(lookup.WRAPROWS([[null], [null]], 1)).to.eql([[null], [null]])
      expect(lookup.WRAPROWS('', 1)).to.eql([['']])
    })

    it('stacked arrays have at most 1048576 rows or columns', () => {
      const long = lookup.SEQUENCE(1048576)

      expect(lookup.VSTACK(long, 1)).to.equal(error.num)
      expect(lookup.TOCOL([long.map(([value]) => value), long.map(([value]) => value)])).to.equal(error.num)
      expect(lookup.VSTACK(1, error.na)).to.equal(error.na)
      expect(lookup.TOCOL(error.na, 2)).to.equal(error.na)
    })

    it('TAKE reads an empty cell as 0', () => {
      expect(lookup.TAKE([[1], [2]], null)).to.equal(error.calc)
      expect(lookup.TAKE([[1], [2]], undefined, 1)).to.eql([[1], [2]])
    })

    it('a lookup keeps a missing element missing and reads an empty cell as 0', () => {
      expect(lookup.VLOOKUP(1, [[1, undefined]], 2, false)).to.equal(undefined)
      expect(lookup.VLOOKUP(1, [[1, null]], 2, false)).to.equal(0)
      expect(lookup.HLOOKUP(2, 'x', 2)).to.equal(error.value)
      expect(lookup.HLOOKUP(2, '5', 2)).to.equal(error.na)
      expect(lookup.LOOKUP('a', 'a')).to.equal('a')
    })

    it('XLOOKUP and XMATCH find an empty cell when the lookup value is written empty', () => {
      expect(lookup.XLOOKUP(undefined, [[1], [null], [3]], [[10], [20], [30]])).to.equal(20)
      expect(lookup.XMATCH(undefined, [[1], [null]])).to.equal(2)
      expect(lookup.XMATCH(null, [[1], [null]])).to.equal(error.na)
    })

    it('VLOOKUP and MATCH search for the exact value when the last argument is written empty', () => {
      expect(
        lookup.VLOOKUP(
          2,
          [
            [1, 'a'],
            [3, 'b']
          ],
          2,
          undefined
        )
      ).to.equal(error.na)
      expect(
        lookup.VLOOKUP(
          2,
          [
            [1, 'a'],
            [3, 'b']
          ],
          2
        )
      ).to.equal('a')
      expect(lookup.MATCH(2, [[1], [3]], undefined)).to.equal(error.na)
    })
  })

  it('UNIQUE', () => {
    expect(lookup.UNIQUE([[1], [2], [2], [3], [1]])).to.deep.equal([[1], [2], [3]])
    expect(lookup.UNIQUE([['jima'], ['jimb'], ['JIMA'], ['jimc']])).to.deep.equal([['jima'], ['jimb'], ['jimc']])
    expect(lookup.UNIQUE([[1, 2, 1]], true)).to.deep.equal([[1, 2]])
    expect(lookup.UNIQUE([[1], [2], [2], [3], [1]], false, true)).to.deep.equal([[3]])
    expect(lookup.UNIQUE([[1], [1]], false, true)).to.equal(error.calc)
    expect(lookup.UNIQUE([[1], ['1'], [true], [null]])).to.have.length(4)
    expect(lookup.UNIQUE()).to.equal(error.na)
  })

  it('VLOOKUP', () => {
    expect(lookup.VLOOKUP()).to.equal(error.na)
    expect(lookup.VLOOKUP(1)).to.equal(error.na)
    expect(lookup.VLOOKUP(1, [[1, 2]])).to.equal(error.na)
    expect(lookup.VLOOKUP(1, [[1, 2]], 2)).to.equal(2)
    expect(lookup.VLOOKUP(1, [[1, 2]], 2, false)).to.equal(2)
    expect(lookup.VLOOKUP(1, [[1, 2]], 2, true)).to.equal(2)
    expect(
      lookup.VLOOKUP(
        3,
        [
          [1, '1'],
          [2, '2']
        ],
        2,
        true
      )
    ).to.equal('2')
    expect(
      lookup.VLOOKUP(
        5,
        [
          [1, 2],
          [3, 4]
        ],
        2,
        false
      )
    ).to.equal(error.na)
    expect(
      lookup.VLOOKUP(
        5,
        [
          [1, 2],
          [3, 4]
        ],
        2
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        2,
        [
          [1, 'A'],
          [2, 'B'],
          [3, 'C'],
          [4, 'D'],
          [2, 'E']
        ],
        2
      )
    ).to.equal('B')
    expect(
      lookup.VLOOKUP(
        5,
        [
          [1, 2],
          [3, 4]
        ],
        2,
        true
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        1.1,
        [
          [1, 2],
          [3, 4]
        ],
        2,
        true
      )
    ).to.equal(2)
    expect(
      lookup.VLOOKUP(
        0,
        [
          [1, 2],
          [3, 4]
        ],
        2,
        true
      )
    ).to.equal(error.na)
    expect(
      lookup.VLOOKUP(
        'ji',
        [
          ['hector', 2],
          ['jam', 4]
        ],
        2
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        'Ji',
        [
          ['hector', 2],
          ['jam', 4]
        ],
        2
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        'ji',
        [
          ['hector', 2],
          ['jam', 4]
        ],
        2,
        false
      )
    ).to.equal(error.na)
    expect(
      lookup.VLOOKUP(
        'Ji',
        [
          ['hector', 2],
          ['jam', 4]
        ],
        2,
        false
      )
    ).to.equal(error.na)
    expect(
      lookup.VLOOKUP(
        'jam',
        [
          ['hector', 2],
          ['jam', 4]
        ],
        2,
        false
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        'JaM',
        [
          ['hector', 2],
          ['jam', 4]
        ],
        2,
        false
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        'jam',
        [
          ['hector', -1],
          ['jam', 0]
        ],
        2,
        false
      )
    ).to.equal(0)
    expect(
      lookup.VLOOKUP(
        'jAm',
        [
          ['hector', -1],
          ['jam', 0]
        ],
        2,
        false
      )
    ).to.equal(0)
    expect(
      lookup.VLOOKUP(
        'james',
        [
          ['jam', 2],
          ['jim', 4]
        ],
        2
      )
    ).to.equal(2)
    expect(
      lookup.VLOOKUP(
        'jAMes',
        [
          ['jam', 2],
          ['jim', 4]
        ],
        2
      )
    ).to.equal(2)
    expect(
      lookup.VLOOKUP(
        'jim',
        [
          ['jam', 2],
          ['jim', 4]
        ],
        2,
        false
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        'jIm',
        [
          ['jam', 2],
          ['jim', 4]
        ],
        2,
        false
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        'john',
        [
          ['jam', 2],
          ['john', 4]
        ],
        2
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        'JOHN',
        [
          ['jam', 2],
          ['john', 4]
        ],
        2
      )
    ).to.equal(4)
    expect(
      lookup.VLOOKUP(
        'ji',
        [
          ['jam', 4],
          ['jim', 2]
        ],
        3,
        true
      )
    ).to.equal(error.ref)
    expect(
      lookup.VLOOKUP(
        'JI',
        [
          ['jam', 4],
          ['jim', 2]
        ],
        3,
        true
      )
    ).to.equal(error.ref)
    expect(
      lookup.VLOOKUP(
        0,
        [
          [1, 'Jim'],
          [0, 'John']
        ],
        2,
        false
      )
    ).to.equal('John')
    expect(
      lookup.VLOOKUP(
        0,
        [
          [1, 'Jim'],
          [0, 'John'],
          [2, 'Jack']
        ],
        2,
        true
      )
    ).to.equal('John')
    expect(
      lookup.VLOOKUP(
        1.1,
        [
          [0, 'A'],
          [1, 'B'],
          [2, 'C'],
          [1, 'D']
        ],
        2,
        true
      )
    ).to.equal('B')
    expect(
      lookup.VLOOKUP(
        1,
        [
          [0, 'A'],
          [1, 'B'],
          [2, 'C'],
          [1, 'D']
        ],
        2
      )
    ).to.equal('B')
    expect(
      lookup.VLOOKUP(
        1.1,
        [
          [0, 'A'],
          [1, 'B'],
          [2, 'C'],
          [1, 'D']
        ],
        2,
        false
      )
    ).to.equal(error.na)
  })

  it('HLOOKUP', () => {
    expect(lookup.HLOOKUP()).to.equal(error.na)
    expect(lookup.HLOOKUP(1)).to.equal(error.na)
    expect(lookup.HLOOKUP(1, [[1, 2]])).to.equal(error.na)
    expect(lookup.HLOOKUP(1, [[1], [2]], 2)).to.equal(2)
    expect(lookup.HLOOKUP(1, [[1], [2]], 3)).to.equal(error.ref)
    expect(
      lookup.HLOOKUP(
        1,
        [
          [1, 2],
          [3, 4]
        ],
        2
      )
    ).to.equal(3)
    expect(
      lookup.HLOOKUP(
        2,
        [
          [1, 2],
          [3, 4]
        ],
        2
      )
    ).to.equal(4)
    expect(lookup.HLOOKUP(1, [[1], [2]], 2, true)).to.equal(2)
    expect(lookup.HLOOKUP(1, [[1], [2]], 3, true)).to.equal(error.ref)
    expect(
      lookup.HLOOKUP(
        1,
        [
          [1, 2],
          [3, 4]
        ],
        2,
        true
      )
    ).to.equal(3)
    expect(
      lookup.HLOOKUP(
        2,
        [
          [1, 2],
          [3, 4]
        ],
        2,
        true
      )
    ).to.equal(4)
    expect(
      lookup.HLOOKUP(
        'ji',
        [
          ['jim', 'jam'],
          [1, 4]
        ],
        2,
        false
      )
    ).to.equal(error.na)
    expect(
      lookup.HLOOKUP(
        'JI',
        [
          ['jim', 'jam'],
          [1, 4]
        ],
        2,
        false
      )
    ).to.equal(error.na)
    expect(
      lookup.HLOOKUP(
        'jb',
        [
          ['jam', 'jim'],
          [1, 4]
        ],
        2,
        true
      )
    ).to.equal(1)
    expect(
      lookup.HLOOKUP(
        'jB',
        [
          ['jam', 'jim'],
          [1, 4]
        ],
        2,
        true
      )
    ).to.equal(1)
    expect(
      lookup.HLOOKUP(
        'li',
        [
          ['hector', 'jim'],
          [1, 4]
        ],
        2,
        true
      )
    ).to.equal(4)
    expect(
      lookup.HLOOKUP(
        'Li',
        [
          ['hector', 'jim'],
          [1, 4]
        ],
        2,
        true
      )
    ).to.equal(4)
    expect(
      lookup.HLOOKUP(
        'ji',
        [
          ['hector', 'jam'],
          [1, 4]
        ],
        3,
        true
      )
    ).to.equal(error.ref)
    expect(
      lookup.HLOOKUP(
        'jI',
        [
          ['hector', 'jam'],
          [1, 4]
        ],
        3,
        true
      )
    ).to.equal(error.ref)
    expect(
      lookup.HLOOKUP(
        'ji',
        [
          ['jim', 'jam'],
          [1, 4]
        ],
        3,
        false
      )
    ).to.equal(error.na)
    expect(
      lookup.HLOOKUP(
        'jI',
        [
          ['jim', 'jam'],
          [1, 4]
        ],
        3,
        false
      )
    ).to.equal(error.na)
    expect(
      lookup.HLOOKUP(
        0,
        [
          [1, 0],
          ['jim', 'jam']
        ],
        2,
        false
      )
    ).to.equal('jam')
    expect(
      lookup.HLOOKUP(
        0,
        [
          [0, 1],
          ['jim', 'jam']
        ],
        2
      )
    ).to.equal('jim')
    expect(
      lookup.HLOOKUP(
        1.4,
        [
          [0, 1, 2, 1],
          ['A', 'B', 'C', 'D']
        ],
        2
      )
    ).to.equal('B')
    expect(
      lookup.HLOOKUP(
        1.4,
        [
          [0, 1, 2, 1],
          ['A', 'B', 'C', 'D']
        ],
        2,
        false
      )
    ).to.equal(error.na)
  })

  describe('LOOKUP', () => {
    describe('without a resultArray', () => {
      it('should return the nearest value', () => {
        expect(lookup.LOOKUP(0.21, [[0.1, 0.2, 0.3, 0.2]])).to.equal(0.2)
      })
    })

    it('with a resultArray', () => {
      expect(lookup.LOOKUP('Jack', ['Franck', 'Jack', 'Jim'], ['red', 'yellow', 'blue'])).to.equal('yellow')
      expect(lookup.LOOKUP('Jack', [['Franck'], ['Jack'], ['Jim']], [['red'], ['yellow'], ['blue']])).to.equal('yellow')
      expect(lookup.LOOKUP('Jamie', ['Franck', 'Jack', 'Jim'], ['red', 'yellow', 'blue'])).to.equal('yellow')
      expect(lookup.LOOKUP('Jamie', [['Franck'], ['Jack'], ['Jim']], [['red'], ['yellow'], ['blue']])).to.equal(
        'yellow'
      )
      expect(lookup.LOOKUP(0.23, [[0.1], [0.2], [0.3], [0.4]], [['A'], ['B'], ['C'], ['D']])).to.equal('B')
      expect(lookup.LOOKUP(0, [[0.1, 0.2, 0.3, 0.4]], [['A', 'B', 'C', 'D']])).to.equal(error.na)
      expect(lookup.LOOKUP(0.21, [[0.1, 0.2, 0.3, 0.2]], [['A', 'B', 'C', 'D']])).to.equal('B')
    })
  })

  describe('INDEX', () => {
    describe('Array form', () => {
      const oneDimensionRange = [1, 2, 3, 5, 8]
      describe('and a one dimension Range', () => {
        it('should return the value', () => {
          expect(lookup.INDEX(oneDimensionRange, 1, 4)).to.equal(5)
          expect(lookup.INDEX(['1', '2', '3', '5', '8'], 1, 5)).to.equal('8')
        })

        it('should return the correct value in case second parameter is omitted', () => {
          expect(lookup.INDEX(oneDimensionRange, 4)).to.equal(5)
        })

        it('should throw an error if row or column number is out of range', () => {
          expect(lookup.INDEX(oneDimensionRange, 2, 4)).to.equal(error.ref)
          expect(lookup.INDEX(oneDimensionRange, 1, 12)).to.equal(error.ref)
          expect(lookup.INDEX(oneDimensionRange, 6)).to.equal(error.ref)
          expect(lookup.INDEX(oneDimensionRange, -6)).to.equal(error.value)
        })

        it('should throw an error in case of error or empty inputs', () => {
          expect(lookup.INDEX(undefined, 2, 4)).to.equal(error.value)
          expect(lookup.INDEX(error.ref, 2, 4)).to.equal(error.ref)
          expect(lookup.INDEX(oneDimensionRange, error.na)).to.equal(error.na)
        })
      })

      const twoDimensionRange = [
        ['Banana', 'Apple'],
        ['Strawberry', 'Pineapple']
      ]
      describe('and two dimensions Range', () => {
        it('should return the correct value', () => {
          expect(lookup.INDEX(twoDimensionRange, 2, 1)).to.equal('Strawberry')
          expect(lookup.INDEX(twoDimensionRange, 1, 2)).to.equal('Apple')
          expect(lookup.INDEX([['Banana'], ['Apple']], 2)).to.equal('Apple')
        })

        it('should throw an error if row or column number is out of range', () => {
          expect(lookup.INDEX(twoDimensionRange, 2, 5)).to.equal(error.ref)
          expect(lookup.INDEX(twoDimensionRange, 2, 5)).to.equal(error.ref)
          expect(lookup.INDEX(twoDimensionRange, -2, 5)).to.equal(error.value)
          expect(lookup.INDEX(twoDimensionRange, 2, -5)).to.equal(error.value)
        })
      })
    })
  })

  describe('HSTACK', () => {
    describe('args: (array, ...otherArrays)', () => {
      describe('should append horizontally array(s) in order', () => {
        it('single array provided => should return array', () => {
          expect(
            lookup.HSTACK([
              ['ITEM_1', 'ITEM_2'],
              ['ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6'],
              ['ITEM_7', 'ITEM_8']
            ])
          ).to.eql([
            ['ITEM_1', 'ITEM_2'],
            ['ITEM_3', 'ITEM_4'],
            ['ITEM_5', 'ITEM_6'],
            ['ITEM_7', 'ITEM_8']
          ])
        })

        it('many arrays provided with same row size', () => {
          expect(
            lookup.HSTACK(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              [
                [1, 2, 3, 4],
                [5, 6, 7, 8]
              ]
            )
          ).to.eql([
            ['ITEM_1', 'ITEM_2', 'ITEM_3', 1, 2, 3, 4],
            ['ITEM_4', 'ITEM_5', 'ITEM_6', 5, 6, 7, 8]
          ])
          expect(
            lookup.HSTACK(
              [
                [1, 2],
                [3, 4],
                [5, 6]
              ],
              [
                ['A', 'B'],
                ['C', 'D'],
                ['E', 'F']
              ],
              [['ITEM_1'], ['ITEM_2'], ['ITEM_3']]
            )
          ).to.eql([
            [1, 2, 'A', 'B', 'ITEM_1'],
            [3, 4, 'C', 'D', 'ITEM_2'],
            [5, 6, 'E', 'F', 'ITEM_3']
          ])
        })

        it('empty cells stay empty', () => {
          expect(
            lookup.HSTACK(
              [
                [1, 2],
                [3, null],
                [5, 6]
              ],
              [
                [null, 'ITEM_1'],
                ['ITEM_2', null],
                ['ITEM_3', null]
              ],
              [
                ['A', 'B'],
                [null, 'D'],
                ['E', 'F']
              ],
              [['X'], ['Y'], ['Z']]
            )
          ).to.eql([
            [1, 2, null, 'ITEM_1', 'A', 'B', 'X'],
            [3, null, 'ITEM_2', null, null, 'D', 'Y'],
            [5, 6, 'ITEM_3', null, 'E', 'F', 'Z']
          ])
        })
      })

      describe('Error handler', () => {
        it('when many arrays provided with non-same row size => pad with #N/A on bottom', () => {
          expect(
            lookup.HSTACK(
              [
                [1, 2],
                [3, 4],
                [5, 6]
              ],
              [
                ['A', 'B', 'C'],
                ['D', 'E', 'F']
              ],
              [[error.value]]
            )
          ).to.eql([
            [1, 2, 'A', 'B', 'C', error.value],
            [3, 4, 'D', 'E', 'F', error.na],
            [5, 6, error.na, error.na, error.na, error.na]
          ])
        })
      })
    })
  })

  describe('VSTACK', () => {
    describe('args: (array, ...otherArrays)', () => {
      describe('should append vertically array(s) in order', () => {
        it('single array provided => should return array', () => {
          expect(
            lookup.VSTACK([
              ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
              ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
            ])
          ).to.eql([
            ['ITEM_1', 'ITEM_2', 'ITEM_3', 'ITEM_4'],
            ['ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8']
          ])
        })

        it('many arrays provided with same column size', () => {
          expect(
            lookup.VSTACK(
              [
                ['ITEM_1', 'ITEM_2', 'ITEM_3'],
                ['ITEM_4', 'ITEM_5', 'ITEM_6']
              ],
              [
                [1, 2, 3],
                [4, 5, 6],
                [7, 8, 9]
              ]
            )
          ).to.eql([
            ['ITEM_1', 'ITEM_2', 'ITEM_3'],
            ['ITEM_4', 'ITEM_5', 'ITEM_6'],
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9]
          ])
          expect(
            lookup.VSTACK(
              [
                [1, 2],
                [3, 4],
                [5, 6]
              ],
              [
                ['A', 'B'],
                ['C', 'D']
              ],
              [['X', 'Y']]
            )
          ).to.eql([
            [1, 2],
            [3, 4],
            [5, 6],
            ['A', 'B'],
            ['C', 'D'],
            ['X', 'Y']
          ])
        })

        it('empty cells stay empty', () => {
          expect(
            lookup.VSTACK(
              [
                [1, 2],
                [3, null],
                [5, 6]
              ],
              [
                [null, 'ITEM_1'],
                ['ITEM_2', null]
              ],
              [
                ['A', 'B'],
                [null, 'D']
              ],
              [['X', 'Y']]
            )
          ).to.eql([
            [1, 2],
            [3, null],
            [5, 6],
            [null, 'ITEM_1'],
            ['ITEM_2', null],
            ['A', 'B'],
            [null, 'D'],
            ['X', 'Y']
          ])
        })
      })

      describe('Error handler', () => {
        it('when many arrays provided with non-same column size => pad with #N/A on right', () => {
          expect(
            lookup.VSTACK(
              [
                [1, 2],
                [3, 4],
                [5, 6]
              ],
              [
                ['A', 'B', 'C'],
                ['D', 'E', 'F']
              ],
              [[error.value]]
            )
          ).to.eql([
            [1, 2, error.na],
            [3, 4, error.na],
            [5, 6, error.na],
            ['A', 'B', 'C'],
            ['D', 'E', 'F'],
            [error.value, error.na, error.na]
          ])
        })
      })
    })
  })

  describe('XLOOKUP', () => {
    const codes = [['a'], ['b'], ['c'], ['b']]
    const values = [
      [1, 10],
      [2, 20],
      [3, 30],
      [4, 40]
    ]

    it('returns the row or column of the first or last match', () => {
      expect(lookup.XLOOKUP('B', codes, values)).to.eql([[2, 20]])
      expect(lookup.XLOOKUP('b', codes, values, undefined, 0, -1)).to.eql([[4, 40]])
      expect(lookup.XLOOKUP('b', [['a', 'b']], [[1, 2]])).to.equal(2)
      expect(lookup.XLOOKUP('x', codes, values)).to.equal(error.na)
      expect(lookup.XLOOKUP('x', codes, values, 'none')).to.equal('none')
      expect(lookup.XLOOKUP('a', codes, [[1], [2]])).to.equal(error.value)
      expect(lookup.XLOOKUP('a', codes)).to.equal(error.na)
      expect(lookup.XLOOKUP([['c'], ['x']], codes, values)).to.eql([[3], [error.na]])
    })

    it('knows the match and search modes', () => {
      const scale = [[10], [30], [20]]
      expect(lookup.XLOOKUP(25, scale, scale, undefined, -1)).to.equal(20)
      expect(lookup.XLOOKUP(25, scale, scale, undefined, 1)).to.equal(30)
      expect(lookup.XMATCH('*c', codes, 2)).to.equal(3)
      expect(lookup.XMATCH('[bc]', codes, 3)).to.equal(2)
      expect(lookup.XMATCH('[', codes, 3)).to.equal(error.value)
      expect(lookup.XMATCH(3, [[1, 2, 3, 5]], 0, 2)).to.equal(3)
      expect(lookup.XMATCH(4, [[1, 2, 3, 5]], 1, 2)).to.equal(4)
      expect(lookup.XMATCH(4, [[5, 3, 1]], -1, -2)).to.equal(2)
      expect(lookup.XMATCH(3, [[1, 2, 3]], 5)).to.equal(error.value)
      expect(lookup.XMATCH(3, [[1, 2, 3]], 2, 2)).to.equal(error.value)
    })

    it('looks up a whole column at once', () => {
      const cells = Array.from({ length: 50000 }, (_, i) => [i % 2 ? 'k' + i : i])
      const wanted = cells.slice().reverse()
      const started = Date.now()
      expect(lookup.XMATCH(wanted, cells)[0]).to.eql([50000])
      expect(lookup.VLOOKUP(wanted, cells, 1, false)[1]).to.eql([49998])
      expect(lookup.XMATCH([...wanted, ['missing']], cells).at(-1)).to.eql([error.na])
      expect(Date.now() - started).to.be.below(5000)
    })
  })

  it('HLOOKUP and VLOOKUP report a missing value before a column that does not exist', () => {
    expect(lookup.HLOOKUP(2, null, 2)).to.equal(error.na)
    expect(lookup.VLOOKUP(1, [[1, 2]], 3, false)).to.equal(error.ref)
    expect(lookup.VLOOKUP(1, [[1, 2]], 0, false)).to.equal(error.value)
    expect(lookup.VLOOKUP(1, [[1, 2]], 2, '5')).to.equal(error.value)
  })

  it('INDEX returns whole rows and columns and takes arrays of positions', () => {
    const cells = [
      [1, 2],
      [3, 4]
    ]
    expect(lookup.INDEX(cells, 2, 0)).to.eql([[3, 4]])
    expect(lookup.INDEX(cells, 0, 2)).to.eql([[2], [4]])
    expect(lookup.INDEX(cells, [[1], [2]], 1)).to.eql([[1], [3]])
    expect(lookup.INDEX(cells, 1, 1, 2)).to.equal(error.ref)
    // recorded in Excel: an empty element of an array stays empty
    expect(lookup.INDEX([[null]], 1, 1)).to.equal(null)
  })

  it('FILTER', () => {
    const cells = [[1], [2], [null]]
    expect(lookup.FILTER(cells, [[true], [0], [1]])).to.eql([[1], [null]])
    expect(lookup.FILTER([[1, 2, 3]], [[false, true, true]])).to.eql([[2, 3]])
    expect(lookup.FILTER(cells, [[false], [false], [false]])).to.equal(error.calc)
    expect(lookup.FILTER(cells, [[false], [false], [false]], 'none')).to.equal('none')
    expect(lookup.FILTER(cells, [[true], ['x'], [true]])).to.equal(error.value)
    expect(lookup.FILTER(cells, [[true], [error.div0], [true]])).to.equal(error.div0)
    expect(lookup.FILTER(cells, [[true], [true]])).to.equal(error.value)
  })

  it('SORT and SORTBY take several keys and keep empty cells last', () => {
    const cells = [
      ['b', 2],
      ['a', 1],
      [null, 0],
      ['b', 1]
    ]
    expect(lookup.SORT(cells, [[1, 2]], [[-1, 1]])).to.eql([
      ['b', 1],
      ['b', 2],
      ['a', 1],
      [null, 0]
    ])
    expect(lookup.SORTBY([[1], [2], [3]], [[3], [1], [2]])).to.eql([[2], [3], [1]])
    expect(lookup.SORTBY([[1], [2], [3]], [[3], [1], [2]], -1)).to.eql([[1], [3], [2]])
    expect(lookup.SORTBY([[1], [2], [3]], [[3], [1]])).to.equal(error.value)
  })

  it('SEQUENCE and RANDARRAY', () => {
    expect(lookup.SEQUENCE(2, 3, 10, -2)).to.eql([
      [10, 8, 6],
      [4, 2, 0]
    ])
    expect(lookup.SEQUENCE(0)).to.equal(error.calc)
    expect(lookup.SEQUENCE(-1)).to.equal(error.value)
    expect(lookup.SEQUENCE(1048576, 16384)).to.equal(error.num)
    const dice = lookup.RANDARRAY(20, 5, 1, 6, true)
    expect(dice).to.have.length(20)
    expect(dice.flat().every((value) => Number.isInteger(value) && value >= 1 && value <= 6)).to.equal(true)
    expect(lookup.RANDARRAY(1, 1, 2, 1)).to.equal(error.value)
  })

  it('TOCOL, TOROW, WRAPROWS and WRAPCOLS', () => {
    const cells = [
      [1, null],
      [error.na, 4]
    ]
    expect(lookup.TOCOL(cells, 3)).to.eql([[1], [4]])
    expect(lookup.TOROW(cells, 1, true)).to.eql([[1, error.na, 4]])
    expect(lookup.TOCOL([[null]], 1)).to.equal(error.calc)
    expect(lookup.WRAPROWS([[1, 2, 3]], 2)).to.eql([
      [1, 2],
      [3, error.na]
    ])
    expect(lookup.WRAPCOLS([[1, 2, 3]], 2, '')).to.eql([
      [1, 3],
      [2, '']
    ])
    expect(lookup.WRAPROWS([[1, 2, 3]], 1000000000)).to.eql([[1, 2, 3]])
    expect(lookup.WRAPROWS([[1, 2, 3]], 2147483648)).to.equal(error.num)
    expect(lookup.WRAPROWS(cells, 2)).to.equal(error.value)
  })

  it('TRIMRANGE', () => {
    const cells = [
      [null, null, null],
      [null, 5, null],
      [null, null, null]
    ]
    expect(lookup.TRIMRANGE(cells)).to.eql([[5]])
    expect(lookup.TRIMRANGE(cells, 1, 0)).to.eql([
      [null, 5, null],
      [null, null, null]
    ])
    expect(lookup.TRIMRANGE([[null]])).to.equal(error.ref)
  })
})
