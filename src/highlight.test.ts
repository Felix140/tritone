import { expect, test } from 'bun:test'
import { highlight } from './highlight'

// the spans the painter writes and no other tag: one it did not write stays in the text, and fails the comparison
const plain = (markup: string) =>
  markup
    .replace(/<span class="[a-z ]+">|<\/span>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))

test('the painted copy has exactly the characters of the text', () => {
  const odd = 'story <b> & "quotes"\n\n  a(server)[A <1>] at 2,-1  %% note\nstep-1(db)[x]\nset\nnote\n  ?? -> %%\n'
  expect(plain(highlight(odd))).toBe(odd)
})

test('a story line is painted by statement', () => {
  const [title, actor, message, metric] = highlight(
    'story Hi\napi(server)[API] at 1,0\n  web -> api: GET / %% why\n  set Total = 4 ms',
  ).split('\n')
  expect(title).toBe('<span class="ln"><span class="k">story</span><span class="t"> Hi</span></span>')
  expect(actor).toContain('<span class="a">api</span><span class="d">(server)</span><span class="s">[API]</span>')
  expect(actor).toContain('<span class="k"> at</span><span class="n"> 1,0</span>')
  // a colour is painted as a place is: the word that says it, then its value
  expect(highlight('story x\nfin(team)[Finance] in mint at 1,0').split('\n')[1]).toContain(
    '<span class="k"> in</span><span class="n"> mint</span><span class="k"> at</span><span class="n"> 1,0</span>',
  )
  expect(message).toContain('<span class="a">web</span> <span class="o">-&#62;</span> <span class="a">api</span>')
  expect(message).toContain('<span class="c">%% why</span>')
  expect(metric).toContain('<span class="k">set</span> Total = <span class="n">4 ms</span>')
})

test('a comment on a line that ends in \\r is painted as one, and a line of many is read at once', () => {
  expect(highlight('story x\r\n  a(server) %% why\r').split('\n')[1]).toContain('<span class="c">%% why')
  const started = performance.now()
  highlight(`story x\n%%${' %%'.repeat(100_000)}\r`)
  expect(performance.now() - started).toBeLessThan(500)
})

test('a long line is read at once, a \\r or a \\u2028 in it too, and a line that ends in \\r is painted', () => {
  // Each took seconds: a `.` stops at a \r, a \u2028 or a \u2029, and the rule then tried every way to share the spaces
  // before it
  const spaces = ' '.repeat(100_000)
  const started = performance.now()
  highlight(`story x\nnote a:${spaces}x\u2028y\nset a =${spaces}x\r\nlegend${spaces}x\ry`)
  expect(performance.now() - started).toBeLessThan(500)
  expect(highlight('story x\r\nset t = 1\r').split('\n')[1]).toBe(
    '<span class="ln"><span class="k">set</span> t = <span class="n">1\r</span></span>',
  )
})

test('a return arrow keeps both dashes right after an id', () => {
  const text = 'story x\na-->b\nand web-api-->>b\na- -> b\na- --> b'
  const painted = highlight(text)
  expect(plain(painted)).toBe(text)
  expect(painted).toContain('<span class="a">a</span><span class="o">--&#62;</span>')
  expect(painted).toContain('<span class="a">web-api</span><span class="o">--&#62;&#62;</span>')
  expect(painted).toContain('<span class="a">a-</span> <span class="o">-&#62;</span>')
  expect(painted).toContain('<span class="a">a-</span> <span class="o">--&#62;</span>')
})

test('an id that starts like a keyword is an actor, as the parser reads it', () => {
  expect(highlight('story x\nstep-1(server)[S]')).toContain('<span class="a">step-1</span>')
})

test('a zone is painted as an actor is, and the end that closes it as a word', () => {
  const [, zone, , end, bare] = highlight(
    'story x\nzone aws[AWS · eu-west-1] in amber\n  a(server)\n  end  %% aws\nzone edge',
  ).split('\n')
  expect(zone).toBe(
    '<span class="ln"><span class="k">zone</span> <span class="a">aws</span><span class="s">[AWS · eu-west-1]</span><span class="k"> in</span><span class="n"> amber</span></span>',
  )
  expect(end).toBe('<span class="ln">  <span class="k">end</span>  <span class="c">%% aws</span></span>')
  expect(bare).toBe('<span class="ln"><span class="k">zone</span> <span class="a">edge</span></span>')
})

test('the icon of an actor and of a zone is painted as a colour is: the word, then the name', () => {
  const [, actor, zone] = highlight(
    'story x\ndb(database)[Orders DB] icon postgres in sky at 2,1\nzone aws[AWS] icon aws:logo in amber',
  ).split('\n')
  expect(actor).toContain(
    '<span class="s">[Orders DB]</span><span class="k"> icon</span><span class="n"> postgres</span><span class="k"> in</span><span class="n"> sky</span><span class="k"> at</span><span class="n"> 2,1</span>',
  )
  expect(zone).toBe(
    '<span class="ln"><span class="k">zone</span> <span class="a">aws</span><span class="s">[AWS]</span><span class="k"> icon</span><span class="n"> aws:logo</span><span class="k"> in</span><span class="n"> amber</span></span>',
  )
})

test('the line of an error is marked, and of a Mermaid text only the comments are painted', () => {
  expect(highlight('story x\noops', 2).split('\n')[1]).toBe('<span class="ln bad">oops</span>')
  expect(highlight('flowchart LR\n  a --> b %% @a: note')).toBe(
    '<span class="ln">flowchart LR</span>\n<span class="ln">  a --&#62; b <span class="c">%% @a: note</span></span>',
  )
})

test('a legend line is painted as the parser reads it: the word, the arrow or the word of a condition, the words', () => {
  const [, arrow, condition, tight, message] = highlight(
    'story x\nlegend -> a request\n  legend else <b>sent back</b>\nlegend-->>back\nlegend-api -> b: hi',
  ).split('\n')
  expect(arrow).toBe(
    '<span class="ln"><span class="k">legend</span> <span class="o">-&#62;</span><span class="s"> a request</span></span>',
  )
  expect(condition).toBe(
    '<span class="ln">  <span class="k">legend</span> <span class="k">else</span><span class="s"> &#60;b&#62;sent back&#60;/b&#62;</span></span>',
  )
  expect(tight).toBe(
    '<span class="ln"><span class="k">legend</span><span class="o">--&#62;&#62;</span><span class="s">back</span></span>',
  )
  // an id that only starts with the word is an actor, as the parser reads it
  expect(message).toContain('<span class="a">legend-api</span> <span class="o">-&#62;</span> <span class="a">b</span>')
})

test('an entry of the legend is painted as a zone is, and the entry a message carries as an actor', () => {
  const [, entry, bare, arrow, message, plain] = highlight(
    'story x\nlegend brief[A <b>brief</b>] in lilac\n  legend data\nlegend -> a hand-off\n  and a -> b as brief: one theme\na --> b: as it was',
  ).split('\n')
  expect(entry).toBe(
    '<span class="ln"><span class="k">legend</span> <span class="a">brief</span><span class="s">[A &#60;b&#62;brief&#60;/b&#62;]</span><span class="k"> in</span><span class="n"> lilac</span></span>',
  )
  expect(bare).toBe('<span class="ln">  <span class="k">legend</span> <span class="a">data</span></span>')
  // the form of an arrow is not an entry: it keeps its words
  expect(arrow).toBe(
    '<span class="ln"><span class="k">legend</span> <span class="o">-&#62;</span><span class="s"> a hand-off</span></span>',
  )
  expect(message).toBe(
    '<span class="ln">  <span class="k">and</span> <span class="a">a</span> <span class="o">-&#62;</span> <span class="a">b</span><span class="k"> as</span><span class="a"> brief</span>: one theme</span>',
  )
  // a label that says "as" is a label
  expect(plain).toBe(
    '<span class="ln"><span class="a">a</span> <span class="o">--&#62;</span> <span class="a">b</span>: as it was</span>',
  )
})

test('a trail is painted with its own statements, and its text is all there', () => {
  const trail =
    'trail Launch\nphase build[Build] in lilac\nmilestone beta(crowd)[Private beta] icon tech:aws in mint\nby June\n- 50 teams <b>\nrisk Churn\nnow\nend %% done'
  const painted = highlight(trail)
  expect(painted).toContain(
    '<span class="k">milestone</span> <span class="a">beta</span><span class="d">(crowd)</span>',
  )
  expect(painted).toContain('<span class="k">phase</span> <span class="a">build</span><span class="s">[Build]</span>')
  expect(painted).toContain('<span class="k">now</span>')
  expect(painted).toContain('<span class="o">-</span> 50 teams')
  expect(painted).toContain('<span class="c">%% done</span>')
  // nothing of the text is markup, and a word of a trail is no statement of a story
  expect(painted).not.toContain('<b>')
  expect(highlight('story x\nmilestone a')).not.toContain('<span class="k">milestone</span>')
})
