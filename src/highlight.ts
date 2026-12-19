import { isStory } from './diagrams/story/language/detect'
import { isTrail } from './diagrams/trail/language/detect'
import { esc } from './shared/escape'

// One rule per statement of the story language. The groups of an expression cover the whole line, and each takes
// the class at the same position ('' leaves it unpainted). Keep in step with docs/language.md. Each is `s`: a line
// may still hold a \r, a \u2028 or a \u2029, where a `.` without it stops, and the rule would leave the line
// unpainted, after trying every way to share the spaces before it, for seconds on a long line
const RULES: [RegExp, string[]][] = [
  [/^(\s*)(story|subtitle|flow|step)(?=\s|$)(.*)$/s, ['', 'k', 't']],
  [/^(\s*)(say|idea)(?=\s|$)(.*)$/s, ['', 'k', '']],
  [/^(\s*)(note|pop)(?=\s|$)(\s*)([\w-]*)(.*)$/s, ['', 'k', '', 'a', '']],
  [/^(\s*)(set)(?=\s|$)([^=]*=?\s*)(.*)$/s, ['', 'k', '', 'n']],
  // before the messages, as the parser reads it: nothing is called legend, so `legend -> request` names an arrow, and
  // `legend brief[A brief] in lilac` is an entry, painted as a zone is
  [
    /^(\s*)(legend)(\s+)(?!--?>|(?:if|else)(?![\w-]))([\w-]+)(\[.*\])?(?:(\s+in(?=\s|$))(\s*[\w-]*))?(.*)$/s,
    ['', 'k', '', 'a', 's', 'k', 'n', ''],
  ],
  [/^(\s*)(legend)(?=\s|$|<->|--?>)(\s*)(<->|-->>?|->>?)?((?:if|else)(?=\s))?(.*)$/s, ['', 'k', '', 'o', 'k', 's']],
  // a message, its sender cut at the first whole arrow as the parser cuts it, and the entry of the legend it carries
  // after `as`
  [
    /^(\s*)(?:(and|if|else)(\s+))?([\w-]+?)(\s*)(<->|-->>?|->>?)(\s*)([\w-]+)(?:(\s+as)(\s+[\w-]+))?(.*)$/s,
    ['', 'k', '', 'a', '', 'o', '', 'a', 'k', 'a', ''],
  ],
  // a zone, its id painted as an actor's, and the end that closes it
  [
    /^(\s*)(zone)(\s+)([\w-]+)(\[.*\])?(?:(\s+icon(?=\s|$))(\s*[\w:-]*))?(?:(\s+in(?=\s|$))(\s*[\w-]*))?(.*)$/s,
    ['', 'k', '', 'a', 's', 'k', 'n', 'k', 'n', ''],
  ],
  [/^(\s*)(end)(\s*)$/s, ['', 'k', '']],
  [
    /^(\s*)([\w-]+)(?=[([])(\([\w-]+\))?(\[.*\])?(?:(\s+icon(?=\s|$))(\s*[\w:-]*))?(?:(\s+in(?=\s|$))(\s*[\w-]*))?(\s+at(?=\s|$))?(.*)$/s,
    ['', 'a', 'd', 's', 'k', 'n', 'k', 'n', 'k', 'n'],
  ],
]

// And one per statement of the trail language, painted the same way. Keep in step with docs/trail.md
const TRAIL: [RegExp, string[]][] = [
  [/^(\s*)(trail|subtitle|start|goal)(?=\s|$)(.*)$/s, ['', 'k', 't']],
  [/^(\s*)(by|owner|risk|say|tag)(?=\s|$)(.*)$/s, ['', 'k', '']],
  [/^(\s*)(set)(?=\s|$)([^=]*=?\s*)(.*)$/s, ['', 'k', '', 'n']],
  [/^(\s*)(-)(.*)$/s, ['', 'o', '']],
  [/^(\s*)(now|end)(\s*)$/s, ['', 'k', '']],
  // a phase, painted as a zone is, and a milestone, as an actor: its kind before its title or after it
  [/^(\s*)(phase)(\s+)([\w-]+)(\[.*\])?(?:(\s+in(?=\s|$))(\s*[\w-]*))?(.*)$/s, ['', 'k', '', 'a', 's', 'k', 'n', '']],
  [
    /^(\s*)(milestone)(\s+)([\w-]+)(\([\w-]+\))?(\[.*\])?(\([\w-]+\))?(?:(\s+icon(?=\s|$))(\s*[\w:-]*))?(?:(\s+in(?=\s|$))(\s*[\w-]*))?(.*)$/s,
    ['', 'k', '', 'a', 'd', 's', 'd', 'k', 'n', 'k', 'n', ''],
  ],
]

function paintLine(line: string, rules?: [RegExp, string[]][]): string {
  const comment = /(^|\s)%%/.exec(line)
  const end = comment ? comment.index + comment[1].length : line.length
  const code = line.slice(0, end)
  const rule = rules?.find(([expression]) => expression.test(code))
  const painted = rule
    ? rule[0]
        .exec(code)!
        .slice(1)
        .map((part = '', index) =>
          part && rule[1][index] ? `<span class="${rule[1][index]}">${esc(part)}</span>` : esc(part),
        )
        .join('')
    : esc(code)
  return comment ? `${painted}<span class="c">${esc(line.slice(end))}</span>` : painted
}

/**
 * The text as markup, one element per line, with a class per kind of token: `k` statement, `t` title, `a` actor,
 * `d` kind, `s` label, `o` arrow, `n` value, `c` comment. Stripped of its tags it is the text again, character
 * for character: that is what keeps a caret over the right letter when the markup is painted behind a textarea.
 * `bad` is the line of an error, counted from 1. A trail is painted with the same classes, a milestone as an actor and
 * a phase as a zone. Mermaid text gets its comments painted and nothing else.
 */
export function highlight(text: string, bad?: number): string {
  const rules = isStory(text) ? RULES : isTrail(text) ? TRAIL : undefined
  return text
    .split('\n')
    .map((line, index) => `<span class="ln${index + 1 === bad ? ' bad' : ''}">${paintLine(line, rules)}</span>`)
    .join('\n')
}
