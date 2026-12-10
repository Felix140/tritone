import { expect, test } from 'bun:test'
import { trails } from '../../../samples'
import { detect, render } from '../../index'
import { esc } from '../../shared/escape'
import { TritoneError } from '../story'
import { TONES } from '../story/types'
import { parseTrail } from './language/parser'
import { storyOf } from './layout'

const read = (text: string) => parseTrail(text, { TritoneError, TONES })

/** A trail of `count` milestones, each with a card of four lines, in phases of `phase` milestones when it is given. */
const long = (count: number, phase = 0) =>
  [
    'trail A long way',
    'start Where we are',
    'goal Where we want to be',
    ...Array.from({ length: count }, (_, i) =>
      [
        ...(phase && i % phase === 0 ? [`phase p${i}[Phase ${i / phase + 1}] in ${TONES[i % TONES.length]}`] : []),
        `milestone m${i}[Milestone ${i + 1}]`,
        'by June',
        '- the first thing it takes',
        '- the second thing it takes',
        'owner Somebody',
        ...(phase && (i % phase === phase - 1 || i === count - 1) ? ['end'] : []),
      ].join('\n'),
    ),
  ].join('\n')

test('a text that starts with `trail` is a trail, and the sample reads as written', () => {
  expect(detect(trails.trail)).toBe('trail')
  expect(detect('%% a comment\n\ntrail x')).toBe('trail')
  expect(detect('story x\ntrail y')).toBe('story')
  const trail = read(trails.trail)
  expect(trail.title).toBe('Launch the paid plan')
  expect(trail.start).toBe('Free beta: 4,000 teams, no revenue')
  expect(trail.goal).toBe('1,000 paying teams by October')
  expect(trail.phases.map(({ id, tone }) => [id, tone])).toEqual([
    ['discover', 'sky'],
    ['build', 'lilac'],
    ['grow', 'coral'],
  ])
  expect(trail.milestones.map(({ id, phase }) => [id, phase])).toEqual([
    ['research', 'discover'],
    ['billing', 'build'],
    ['beta', 'build'],
    ['launch', 'grow'],
    ['scale', 'grow'],
  ])
  expect(trail.milestones[trail.now!].id).toBe('beta')
  // a kind is written before the title or after it, an icon and a colour after both
  const [a, b] = read('trail x\nmilestone a(server)[A] icon tech:aws in mint\nmilestone b[B](server)').milestones
  expect([a.kind, a.title, a.icon, a.tone, b.kind, b.title]).toEqual(['server', 'A', 'tech:aws', 'mint', 'server', 'B'])
})

test('a mistake is said on its line', () => {
  const mistakes: [string, number, string][] = [
    ['', 1, 'a trail starts with: trail <title>'],
    ['trail x\nmilestone a\nmilestone a', 3, '"a" is declared twice'],
    ['trail x\nmilestone a[A] in pinkish', 2, '"pinkish" is not a colour'],
    ['trail x\nmilestone a(server)[A](server)', 2, '"a" has two kinds'],
    ['trail x\n- an item', 2, '"-" says something of a milestone'],
    ['trail x\nowner Ann', 2, '"owner" says something of a milestone'],
    ['trail x\nmilestone a\nby May\nby June', 4, '"a" is due once'],
    ['trail x\nmilestone a\nnow\nmilestone b\nnow', 5, 'it is already at "a"'],
    ['trail x\nstart here\nstart there', 3, 'the trail has a start already'],
    ['trail x\ngoal one\ngoal two', 3, 'the trail has a goal already'],
    ['trail x\nphase p[P]\nphase q[Q]', 3, 'close the phase "p" before the next one'],
    ['trail x\nend', 2, '"end" closes a phase, and none is open'],
    ['trail x\n\nphase p[P]\nmilestone a', 3, 'the phase "p" is never closed'],
    ['trail x\nmilestone a\nset paying teams', 3, 'write a metric as: set <name> = <value>'],
    ['trail x\nmilestone a\na -> b: hello', 3, 'cannot read "a -> b: hello"'],
  ]
  for (const [text, line, reason] of mistakes) {
    let thrown: unknown
    try {
      read(text)
    } catch (error) {
      thrown = error
    }
    expect([text, (thrown as TritoneError)?.line, String((thrown as Error)?.message).includes(reason)]).toEqual([
      text,
      line,
      true,
    ])
  }
})

test('a milestone is a step of the story a trail is drawn as, and the trail opens where the team is', () => {
  const { story, opens } = storyOf(read(trails.trail), false)
  expect(story.road).toBe(true)
  expect(story.actors.map(({ id, kind, zone }) => [id, kind, zone])).toEqual([
    [':start', 'home', undefined],
    ['research', 'book', 'discover'],
    ['billing', 'money', 'build'],
    ['beta', 'crowd', 'build'],
    ['launch', 'browser', 'grow'],
    ['scale', 'chart', 'grow'],
    [':goal', 'flag', undefined],
  ])
  expect(story.steps.map(({ title }) => title)).toEqual([
    'Research',
    'Billing',
    'Private beta',
    'Launch',
    'Scale',
    'Goal',
  ])
  expect(opens).toBe(2)
  expect(story.steps[2].set).toEqual([{ metric: 'Paying teams', value: '50' }])
  // the card of a milestone: its number and its title, when it is due, what it takes, what could stop it, its owner
  expect(story.actors[4].card).toEqual([
    '4 · Launch · by July',
    '• Pricing page, launch post,',
    '  a mail to the beta',
    'risk: Churn when the free',
    '  month ends',
  ])
  // a trail that says no start and no goal starts all the same, and ends at its last milestone
  const bare = storyOf(read('trail x\nmilestone a\nmilestone b'), false).story
  expect(bare.actors.map(({ id, label }) => [id, label])).toEqual([
    [':start', 'Start'],
    ['a', 'a'],
    ['b', 'b'],
  ])
})

test('the road is a curve from each station to the next: it sways along a row and turns round to the next', () => {
  for (const flat of [false, true]) {
    const { story } = storyOf(read(long(12, 3)), flat)
    const cells = new Map(story.actors.map(({ id, at }) => [id, at!]))
    // nobody shares a cell, and a phase keeps to one row of the floor
    expect(new Set([...cells.values()].map(String)).size).toBe(story.actors.length)
    story.steps.forEach(({ messages: [{ from, to, via }] }) => {
      const [a, b] = [cells.get(from)!, cells.get(to)!]
      // from the cell of one to the cell of the other
      expect([via![0], via![via!.length - 1]]).toEqual([a, b])
      // and never a corner: no piece of it turns more than a little from the one before
      const turns = via!.slice(2).map((r, i) => {
        const [p, q] = [via![i], via![i + 1]]
        return Math.abs(
          Math.atan2(
            (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]),
            (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]),
          ),
        )
      })
      expect(Math.max(...turns)).toBeLessThan(0.5)
    })
    if (flat) continue
    // on the floor the stations of a row stand on two lanes in turn, a phase keeps to its row, and the goal ends the last
    const rows = story.actors.slice(1).map(({ at }) => Math.round(Math.abs(at![1]) / 3))
    expect(rows).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3])
    expect(story.actors.slice(1, 4).map(({ at }) => at![1])).toEqual([-1, 0, -1])
  }
})

/** The boxes of the cards of a picture, and the points of its roads. */
function drawn(svg: string) {
  const cards = [
    ...svg.matchAll(
      /<g class="pill name card[^"]*" transform="translate\(([-\d.]+),([-\d.]+)\)"><rect x="([-\d.]+)" y="-11" width="([\d.]+)" height="([\d.]+)"/g,
    ),
  ].map(([, x, y, left, width, height]) => [
    Number(x) + Number(left),
    Number(x) + Number(left) + Number(width),
    Number(y) - 11,
    Number(y) - 11 + Number(height),
  ])
  const road = [...svg.matchAll(/<path class="band" d="M([^"]+)"/g)].flatMap(([, d]) =>
    d.split('L').map((point) => point.split(',').map(Number)),
  )
  return { cards, road }
}

test('a card lies over no road and over no other card, on the floor and flat', async () => {
  for (const model of [undefined, 'flat']) {
    for (const text of [trails.trail, long(1), long(4), long(7, 2), long(12, 3), long(12)]) {
      const { svg } = await render(text, { step: 0, model })
      const { cards, road } = drawn(svg)
      const count = (svg.match(/class="band"/g) ?? []).length
      expect(cards).toHaveLength(count + 1)
      // half a band is 15 wide: no point of the middle of a road is in a card, or that near one
      const under = cards.filter(([x0, x1, y0, y1]) =>
        road.some(([x, y]) => x > x0 - 12 && x < x1 + 12 && y > y0 - 12 && y < y1 + 12),
      )
      const over = cards.filter(([x0, x1, y0, y1], i) =>
        cards.some(([u0, u1, v0, v1], j) => i < j && x0 < u1 && u0 < x1 && y0 < v1 && v0 < y1),
      )
      expect([model, text.split('\n').length, under, over]).toEqual([model, text.split('\n').length, [], []])
    }
  }
})

test('the same text is the same picture, a road with its band under each walk and no legend of arrows', async () => {
  const [once, again] = await Promise.all([render(trails.trail), render(trails.trail)])
  expect(once.svg).toBe(again.svg)
  expect(once.svg).toContain('class="tritone-story-scene road"')
  // a title is written through `esc`, in a card as anywhere
  const { svg } = await render('trail <b>x</b>\nmilestone a[<i>A</i> & B]\n- <script>alert(1)</script>')
  expect(svg).not.toMatch(/<(b|i|script)>/)
  expect(svg).toContain(esc('<script>alert(1)</script>'))
  // and a story is drawn with none of it
  const story = await render('story x\na(server)\nb(server)\nstep one\na -> b: hello')
  expect(story.svg).not.toMatch(/class="band"|pill name card|\.band\{/)
})
