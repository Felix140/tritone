import { esc } from './escape'

/**
 * The words a writer marked in a text, `==like this==`, as with a marker pen: the text without the signs, and each
 * marked run of it, where it starts and where it ends. A run starts and ends on a word, and is closed: `a == b` and a
 * `==` with no second one are text. Read in one pass, however long the text is.
 */
export function marked(text: string): [plain: string, runs: number[][]] {
  const parts = text.split('==')
  const runs: number[][] = []
  let plain = parts[0]
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i]
    if (i + 1 < parts.length && part && part === part.trim()) {
      runs.push([plain.length, plain.length + part.length])
      plain += part + parts[++i]
    } else plain += `==${part}`
  }
  return [plain, runs]
}

/** A text as markup, escaped, each of its marked `runs` between `open` and `close`. */
export function marking(plain: string, runs: number[][], open: string, close: string) {
  let [markup, at] = ['', 0]
  for (const [a, b] of runs) {
    if (a >= plain.length) break
    markup += `${esc(plain.slice(at, a))}${open}${esc(plain.slice(a, b))}${close}`
    at = b
  }
  return markup + esc(plain.slice(at))
}
