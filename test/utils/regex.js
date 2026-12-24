import { describe, expect, it } from '@rstest/core'

import { RegexError, compilePattern } from '../../src/utils/regex.js'

const first = (pattern, text) => {
  const match = compilePattern(pattern, false).exec(text)

  return match && [match.index, ...match].map((value) => value ?? null)
}

// Expected results computed with PCRE2 10.49, compiled as Excel does it:
// UTF, UCP, ALT_EXTENDED_CLASS and line ends of any of CR, LF and CR LF.
describe('compilePattern', () => {
  it.each([
    ['(a|ab)(c|bcd)(d*)', 'abcd', [0, 'abcd', 'a', 'bcd', '']],
    ['(a*)*', 'b', [0, '', '']],
    ['(a|(b))+', 'ba', [0, 'ba', 'a', 'b']],
    ['(?:(a)|b)*?c', 'abc', [0, 'abc', 'a']],
    ['(?<y>\\d{4})-(?P<m>\\d\\d)', 'in 2024-05', [3, '2024-05', '2024', '05']],
    ['(a)?b\\1', 'b', null],
    ['(?i)ab(?-i)c', 'ABC ABc', [4, 'ABc']],
    ['a(?i:b)c', 'aBc', [0, 'aBc']],
    ['(?x) a b # c', 'ab', [0, 'ab']],
    ['(?>a+)ab', 'aaab', null],
    ['a++b', 'aab', [0, 'aab']],
    ['(?<=(\\d)(\\d))x', '12x', [2, 'x', '1', '2']],
    ['foo\\Kbar', 'foobar', [3, 'bar']],
    ['^[[:alpha:]][[:digit:]]$', 'a5', [0, 'a5']],
    ['[]a-]+', 'x]a-', [1, ']a-']],
    ['\\Qa.b\\E', 'axb a.b', [4, 'a.b']],
    ['a\\Rb', 'a\r\nb', [0, 'a\r\nb']],
    ['a.b', 'a\rb', null],
    ['a$', 'a\r\n', [0, 'a']],
    ['(?<=\\v)\\v', '\r\n', null],
    ['\\d\\w', '٣é', [0, '٣é']],
    ['[[:alpha:]]', '1é', [1, 'é']],
    ['(?i)[[:upper:]]', 'a', null],
    ['[a-z&&[^aeiou]]+', 'aeb', [2, 'b']],
    ['[\\w--\\d]+', '12ab', [2, 'ab']],
    ['[ab~~bc]+', 'bca', [1, 'ca']],
    ['^a{,3}$', 'aa', [0, 'aa']],
    ['\\N{U+41}\\012', 'A\n', [0, 'A\n']],
    ['\\p{xwd}\\p{Greek}', '_α', [0, '_α']],
    ['c$', 'abc\n', [2, 'c']],
    ['\\p{Lu}\\P{L}', 'aÉ1', [1, 'É1']],
    ['^.$', '😀', [0, '😀']]
  ])('%s on %j', (pattern, text, expected) => {
    expect(first(pattern, text)).to.deep.equal(expected)
  })

  // the same for groups that are called, conditions, verbs, options and what else PCRE2 has
  it.each([
    ['a(*SKIP)(*F)|b', 'aab', [2, 'b']],
    ['a+(*COMMIT)b', 'aac aab', null],
    ['(*COMMIT)abc', 'xyzabc', [3, 'abc']],
    ['a(?:b(*THEN)c|bd)', 'abd', [0, 'abd']],
    ['a(*PRUNE)b|ac', 'ac', null],
    ['aa(*SKIP:m)b|a', 'aac', [0, 'a']],
    ['(*MARK:m)a(*SKIP:m)b|c', 'ac', [1, 'c']],
    ['a(*ACCEPT)b', 'ac', [0, 'a']],
    ['(a(*ACCEPT)b)c', 'a', [0, 'a', 'a']],
    ['^(\\((?1)*\\))$', '(()())', [0, '(()())', '(()())']],
    ['^(?<n>a|b(?&n)c)$', 'bbacc', [0, 'bbacc', 'bbacc']],
    ['(?(?=\\d)\\d{2}|[a-z]+)', 'x12', [0, 'x']],
    ['(a)?(?(1)b|c)', 'ab', [0, 'ab', 'a']],
    ['(?|(a)|(b))\\1', 'abb', [1, 'bb', 'b']],
    ['(?J)(?:(?<n>a)|(?<n>b))\\k<n>', 'abb', [1, 'bb', null, 'b']],
    ['(?U)a+b??', 'aab', [0, 'a']],
    ['(?a)\\w+', 'éa1', [1, 'a1']],
    ['(?i)k', '\u212a', [0, '\u212a']],
    ['(?ir)k', '\u212ak', [1, 'k']],
    ['(*TURKISH_CASING)(?i)i', 'Iİ', [1, 'İ']],
    ['(?n)(a)(?<x>b)', 'ab', [0, 'ab', 'b']],
    ['(?xx)[a b]+', 'a b', [0, 'a']],
    ['(?[ [a-z] - [aeiou] & !\\d ])+', 'aeixyz', [3, 'xyz']],
    ['(*ANY)^.*$', 'a\u2028b', null],
    ['(*CRLF)a.b', 'a\nb', [0, 'a\nb']],
    ['(*LF)a$', 'a\r', null],
    ['(*BSR_ANYCRLF)\\R', '\u2028\n', [1, '\n']],
    ['(*NOTEMPTY)a*', 'ba', [1, 'a']],
    ['(?m)^\\n', 'a\r\n\n', [3, '\n']],
    ['\\X', 'e\u0301x', [0, 'e\u0301']],
    ['^\\X\\X$', '\u{1f1e8}\u{1f1ff}\u{1f1f8}\u{1f1f0}', [0, '\u{1f1e8}\u{1f1ff}\u{1f1f8}\u{1f1f0}']],
    ['\\X', '\u{1f468}\u200d\u{1f469}\u200d\u{1f467}x', [0, '\u{1f468}\u200d\u{1f469}\u200d\u{1f467}']],
    ['(*sr:\\w+)', 'aбв', [0, 'a']],
    ['(?<=a{1,3})b', 'aab', [2, 'b']],
    ['(?<=(a|bc)\\1)d', 'bcbcd', [4, 'd', 'bc']],
    ['(?*(a+))\\1$', 'aaa', [0, 'aaa', 'aaa']],
    ['(?<*(a|b))c', 'bc', [1, 'c', 'b']],
    ['(a+)(*scs:(1)a(a))', 'aab', [0, 'aa', 'aa', 'a']],
    ['\\Ga', 'ba', null],
    ['\\p{bc:AL}+', 'aاب', [1, 'اب']],
    ['\\p{sc=Greek}', 'aβ', [1, 'β']],
    ['\\1(a)', 'a', null],
    ['(a+|b*)*c', 'aabc', [0, 'aabc', '']],
    ['(.)(?R)?\\1', 'abba', [0, 'abba', 'a']],
    ['a+ +b(?x)a+ +b', 'aa baab', [0, 'aa baab']],
    ['[\\8]', '8', [0, '8']],
    ['(?:(?=a)){0,3}a', 'a', [0, 'a']],
    ['(?(DEFINE)(?<d>\\d+))x(?&d)', 'x12', [0, 'x12', null]],
    ['(?(R)a|b)', 'b', [0, 'b']],
    ['(?(VERSION>=10.4)a|b)', 'ab', [0, 'a']]
  ])('%s on %j', (pattern, text, expected) => {
    expect(first(pattern, text)).to.deep.equal(expected)
  })

  // recorded in Excel with XMATCH(pattern, text, 3)
  it.each([
    ['^(?(VERSION>=10.46)a|b)$', 'a', true],
    ['^(?(VERSION>=10.47)a|b)$', 'b', true],
    ['^\\X$', '\u{1f1f0}\u{1f1e6}\u0301', false],
    ['^\\X$', '\u0915\u094d\u0937', false],
    ['(?<=a{256})b', 'ab', false],
    ['(?m)(?:^\\n|^\\r\\n)', '\r\n', true],
    ['(?m)(^\\n)', '\r\n', false],
    ['(?a)(?^)\\d', '\u0663', false],
    ['(?[ [a] & [:digit:] ])', 'a', false],
    ['(?[ [a&&b] ])', 'a', true]
  ])('%s on %j: %s', (pattern, text, isFound) => {
    expect(first(pattern, text) !== null).to.equal(isFound)
  })

  it('finds a match that is not empty after an empty one at the same place', () => {
    const texts = (pattern, text) =>
      compilePattern(pattern, false)
        .matchAll(text)
        .map((match) => match[0])

    expect(texts('x*|b', 'abc')).to.deep.equal(['', '', 'b', '', ''])
    expect(texts('^|\\r', 'a\r\nb')).to.deep.equal(['', '\r'])
  })

  it('answers for hostile patterns and texts in bounded time', () => {
    const long = 'a'.repeat(30000)

    expect(compilePattern('(a+)+$', false).exec(long + '!')).to.equal(null)
    expect(compilePattern('(?:a|a?)+b', false).exec(long)).to.equal(null)
    expect(compilePattern('\\X+x', false).exec('\u{1f1e8}'.repeat(2000))).to.equal(null)
    expect(() => compilePattern('^(a|\\1a)+\\1$', false).exec('a'.repeat(200) + '!')).to.throw(RegexError)
    expect(() => compilePattern('(?R)a', false).exec('a')).to.throw(RegexError)
    expect(() => compilePattern('((a{200}){200}){200}', false)).to.throw(RegexError)
  })

  it.each([
    'a**',
    '(',
    ')',
    '[b-a]',
    '[[:foo:]]',
    '\\y',
    '\\2(a)',
    'a{3,2}',
    '[:digit:]',
    '[--a]',
    '\\u0041',
    '(?=a\\K)',
    '(?C1)a',
    '(*FOO)a',
    '(*MARK)a',
    'a(*UCP)',
    '(*pla)a',
    '(?[ ])',
    '(?[ [a] [b] ])',
    '(?[ [a] + ])',
    '(?[ \\N ])',
    '(?<=a+)b',
    '(?<=a{0,256})b',
    '(?<=\\X)b',
    '(?1)',
    '(?<n>a)(?<n>b)',
    '(?|(?<n>a)|(?<m>b))',
    '(?(1)a|b|c)(d)',
    '(?(VERSION>=x)a|b)',
    '\\0',
    '\\11',
    '\\400',
    '\\xg',
    '\\x{d800}',
    '\\p{IsGreek}',
    '\\p{Letter}',
    '^*a',
    '\\b?c'
  ])('rejects %s', (pattern) => {
    expect(() => compilePattern(pattern, false)).to.throw(RegexError)
  })
})
