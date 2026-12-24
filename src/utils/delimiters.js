/**
 * Length of the longest delimiter that starts at each position of a text, 0 where none does.
 *
 * The text is read from its end against a tree of the reversed delimiters (Aho-Corasick), so the work grows with the
 * length of the text plus that of the delimiters, not with their product.
 *
 * @param {String} text
 * @param {String[]} delimiters
 * @returns {Int32Array}
 */
export function delimiterLengths(text, delimiters) {
  const lengths = new Int32Array(text.length)
  const characters = new Set(text.split(''))
  const usable = new Set()

  for (const delimiter of delimiters) {
    if (delimiter.length <= text.length && delimiter.split('').every((char) => characters.has(char))) {
      usable.add(delimiter)
    }
  }

  // node 0 is the root and stands for no node as a child; siblings are linked in a list behind the first child
  const chars = [-1]
  const children = [0]
  const siblings = [0]
  const longest = [0]
  const fallbacks = [0]
  const laterChildren = new Map()

  const childOf = (node, char) => {
    const first = children[node]

    if (chars[first] === char) {
      return first
    }

    return siblings[first] === 0 ? 0 : laterChildren.get(node * 65536 + char) || 0
  }

  // the deepest node that continues what was read with one more character
  const step = (node, char) => {
    let next = childOf(node, char)

    while (next === 0 && node !== 0) {
      node = fallbacks[node]
      next = childOf(node, char)
    }

    return next
  }

  for (const delimiter of usable) {
    let node = 0

    for (let i = delimiter.length - 1; i >= 0; i--) {
      const char = delimiter.charCodeAt(i)
      let child = childOf(node, char)

      if (child === 0) {
        child = chars.length
        chars.push(char)
        children.push(0)
        longest.push(0)
        fallbacks.push(0)

        const first = children[node]

        if (first === 0) {
          children[node] = child
          siblings.push(0)
        } else {
          siblings.push(siblings[first])
          siblings[first] = child
          laterChildren.set(node * 65536 + char, child)
        }
      }

      node = child
    }

    longest[node] = delimiter.length
  }

  // by rising depth, as a fallback is always less deep
  const queue = [0]

  for (let i = 0; i < queue.length; i++) {
    const node = queue[i]

    for (let child = children[node]; child !== 0; child = siblings[child]) {
      fallbacks[child] = node === 0 ? 0 : step(fallbacks[node], chars[child])
      longest[child] = longest[child] || longest[fallbacks[child]]
      queue.push(child)
    }
  }

  for (let position = text.length - 1, node = 0; position >= 0; position--) {
    node = step(node, text.charCodeAt(position))
    lengths[position] = longest[node]
  }

  return lengths
}
