import { expect, test } from 'bun:test'
import { trails } from '../../../samples'
import { detect, render } from '../../index'
import { esc } from '../../shared/escape'
import { TritoneError, tools } from '../story'
import { shot } from '../story/render/camera'
import { TONES } from '../story/types'
import { parseTrail } from './language/parser'
import { storyOf } from './layout'
import { ribbon } from './render'

const read = (text: string) => parseTrail(text, { TritoneError, TONES })
/** Whether a shot, as a camera is told one, holds a point of the drawing. */
const within = ([x, y, width, height]: number[], [px, py]: number[]) =>
  px > x && px < x + width && py > y && py < y + height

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
  // a tag is a word or two on the card, as many as are written, and what is marked in a text is kept as written
  const beta = trail.milestones[2]
  expect([beta.tags, beta.items]).toEqual([['Invite only'], ['50 teams on the paid plan, ==free for a month==']])
  expect(read('trail x\nmilestone a\ntag P0\ntag Design').milestones[0].tags).toEqual(['P0', 'Design'])
})

test('a mistake is said on its line', () => {
  const mistakes: [string, number, string][] = [
    ['', 1, 'a trail starts with: trail <title>'],
    ['trail x\nmilestone a\nmilestone a', 3, '"a" is declared twice'],
    ['trail x\nmilestone a[A] in pinkish', 2, '"pinkish" is not a colour'],
    ['trail x\nmilestone a(server)[A](server)', 2, '"a" has two kinds'],
    ['trail x\n- an item', 2, '"-" says something of a milestone'],
    ['trail x\nowner Ann', 2, '"owner" says something of a milestone'],
    ['trail x\ntag P0', 2, '"tag" says something of a milestone'],
    ['trail x\nmilestone a\ntag', 3, 'tag needs a text: tag <a word or two>'],
    ['trail x\nmilestone a\nby May\nby June', 4, '"a" is due once'],
    ['trail x\nmilestone a\nnow\nmilestone b\nnow', 5, 'it is already at "a"'],
    ['trail x\nstart here\nstart there', 3, 'the trail has a start already'],
    ['trail x\ngoal one\ngoal two', 3, 'the trail has a goal already'],
    ['trail x\nphase p[P]\nphase q[Q]', 3, 'close the phase "p" before the next one'],
    ['trail x\nend', 2, '"end" closes a phase, and none is open'],
    ['trail x\n\nphase p[P]\nmilestone a', 3, 'the phase "p" is never closed'],
    ['trail x\nmilestone a\nset paying teams', 3, 'write a metric as: set <name> = <value>'],
    ['trail x\nmilestone a\na -> b: hello', 3, 'cannot read "a -> b: hello". A trail has no messages'],
    ['trail x\nMilestone a', 2, '"Milestone" is written in lower case: milestone a'],
    ['trail x\ndue in May', 2, 'cannot read "due in May". A line of a trail starts with one of: subtitle, start, goal'],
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

test('a station is a step of the story a trail is drawn as, the start first, and it opens where the team is', () => {
  const { story, opens } = storyOf(read(trails.trail))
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
    'Start',
    'Research',
    'Billing',
    'Private beta',
    'Launch',
    'Scale',
    'Goal',
  ])
  expect(opens).toBe(3)
  // at the start nothing walks, and the step says where the way starts
  expect([story.steps[0].messages, story.steps[0].say]).toEqual([[], ['Free beta: 4,000 teams, no revenue']])
  expect(story.steps.slice(1).map(({ messages }) => messages[0].to)).toEqual(story.actors.slice(1).map(({ id }) => id))
  // what a milestone sets is on its card: the player is handed no metric
  expect(story.steps.flatMap(({ set }) => set)).toEqual([])
  // a station springs up when the walk has landed there: the clock keeps the step on for it
  expect(story.steps[3].pops).toEqual([{ actor: 'beta', text: 'Private beta', after: 1 }])
  // a trail that says nowhere the team is opens at its start
  expect(storyOf(read('trail x\nmilestone a')).opens).toBe(0)
  // a trail that says no start and no goal starts all the same, and ends at its last milestone
  const bare = storyOf(read('trail x\nmilestone a\nmilestone b')).story
  expect(bare.actors.map(({ id, label }) => [id, label])).toEqual([
    [':start', 'Start'],
    ['a', 'a'],
    ['b', 'b'],
  ])
})

test('every floor segment advances to the right, with a continuous tangent at each station', () => {
  for (const text of [trails.trail, long(1), long(7, 2), long(12, 3)]) {
    const trail = read(text)
    const { story } = storyOf(trail)
    const { ways, feet } = ribbon(trail, false, tools).draw(story, { step: 0 })
    expect(ways).toHaveLength(story.steps.length - 1)
    for (const [i, { d }] of ways.entries()) {
      const points = d
        .slice(1)
        .split('L')
        .map((p) => p.split(',').map(Number))
      expect(points[0]).toEqual(feet.get(story.actors[i].id)!)
      expect(points.at(-1)).toEqual(feet.get(story.actors[i + 1].id)!)
      expect(points.slice(1).every(([x], j) => x > points[j][0])).toBe(true)
      expect(Math.abs(points[1][1] - points[0][1])).toBeLessThan(1)
      expect(Math.abs(points.at(-1)![1] - points.at(-2)![1])).toBeLessThan(1)
    }
  }
})

test('callouts keep clear of the whole path and one another in all three arrangements', () => {
  for (const text of ['trail An idea', trails.trail, long(1), long(7, 2), long(12), long(12, 3)]) {
    const trail = read(text)
    const { story } = storyOf(trail)
    for (const [flat, narrow] of [
      [false, false],
      [true, false],
      [true, true],
    ]) {
      const { body, ways, feet, play } = ribbon(trail, flat, tools).draw(story, { narrow, step: 0, motion: false })
      // The first step is the start, where nobody takes part. Its shot is the start alone, with no camera too, and
      // never the whole drawing: a narrow chart shows the shot of its step, and its whole column is too small to read
      expect(within(play.group, feet.get(':start')!)).toBe(true)
      if (story.actors[1]) expect(within(play.group, feet.get(story.actors[1].id)!)).toBe(false)
      // a card is 248 wide in a chart; on the floor 288, a panel with 24 around its words, and the road reaches 17 to
      // each side of its middle
      const [wide, room] = flat ? [248, 0] : [288, 24]
      const cards = [
        ...body.matchAll(/class="callout" transform="translate\(([-.\d]+),([-.\d]+)\)">([\s\S]*?)<\/text><\/g>/g),
      ].map(([, x, y, copy]) => {
        const bottom = Math.max(...[...copy.matchAll(/<text [^>]*y="([.\d]+)"/g)].map((m) => Number(m[1]))) + 5
        return [Number(x) - room, Number(x) + wide + room, Number(y) - room, Number(y) + bottom + room]
      })
      expect(cards).toHaveLength(story.actors.length)
      for (const [i, [x, r, y, b]] of cards.entries()) {
        expect(cards.slice(i + 1).some(([u, v, s, t]) => x < v && u < r && y < t && s < b)).toBe(false)
        for (const { d } of ways) {
          const points = d
            .slice(1)
            .split('L')
            .map((p) => p.split(',').map(Number))
          const margin = flat ? 2 : 17
          expect(
            points
              .slice(1)
              .some(
                ([u, v], j) =>
                  Math.min(u, points[j][0]) < r + margin &&
                  Math.max(u, points[j][0]) > x - margin &&
                  Math.min(v, points[j][1]) < b + margin &&
                  Math.max(v, points[j][1]) > y - margin,
              ),
          ).toBe(false)
        }
      }
      if (flat && narrow) expect(new Set([...feet.values()].map(([x]) => x)).size).toBe(1)
      if (flat && !narrow && cards.length > 4)
        expect(new Set([...feet.values()].map(([, y]) => y)).size).toBeGreaterThan(1)
    }
  }
})

test('the same text is the same picture, a road with its band under each walk and no legend of arrows', async () => {
  const [once, again] = await Promise.all([render(trails.trail), render(trails.trail)])
  expect(once.svg).toBe(again.svg)
  expect(once.svg).toContain('class="tritone-story-scene road"')
  expect(once.svg).toContain('<animateMotion')
  const still = (await render(trails.trail, { step: 3 })).svg
  expect(still).not.toContain('<animate')
  expect(still).toContain('class="arrival"')
  // A card says its phase, its date and where the team is in badges over its title, each words on a pill, its tags
  // under it, a risk after its own, a metric on a chip, and who carries it after their initials
  const badges = [...still.matchAll(/<rect class="chip (\w+)"[^>]*\/><text class="badge \1"[^>]*>([^<]*)</g)]
  expect(badges.map(([, cls, words]) => `${cls} ${words}`).slice(0, 12)).toEqual([
    'phase START',
    'phase DISCOVER',
    'due By March',
    'who P',
    'phase BUILD',
    'due By May',
    'who E',
    'phase BUILD',
    'due By June',
    'here ● NOW',
    'tag Invite only',
    'stat Paying teams · 50',
  ])
  expect(badges.filter(([, cls]) => cls === 'risk')).toHaveLength(1)
  // the number of a milestone is in a ring closed as far as the way has got by it: three of five
  expect(still).toContain('stroke-dasharray="0.600 1"')
  // What a writer marked has the stroke of a marker under it and none of the signs: a box as wide as its words, which
  // are written as long as the box counts on. Three runs, one of them broken over two rows
  expect(still).not.toContain('==')
  const strokes = [...still.matchAll(/<rect class="hl" x="([-.\d]+)" [^>]*width="([.\d]+)"/g)]
  expect(strokes).toHaveLength(4)
  expect(still).toMatch(/<rect class="hl" [^>]*>(<circle[^>]*>)?<text class="detail" [^>]*textLength="[.\d]+">/)
  expect(still).toContain('rect.hl{')
  // on the floor each walk has a slab of road, its top over its side, a shape stands by each station as in a story,
  // and what walks is a ball
  expect(still.match(/<path class="side" [^>]*\/><path class="top" /g)).toHaveLength(6)
  // and on each slab two arrows say which way the road goes, painted on the floor as the slab is: one way where the
  // road comes nearer, the other where it goes further
  const arrows = [
    ...still.matchAll(/<path class="way" d="M[-\d]+,[-\d]+l(8,8l-8,8|8,-8l8,8)M[^"]+" transform="matrix/g),
  ]
  expect(arrows.map(([, turn]) => turn[2])).toEqual(['-', '8', '-', '8', '-', '8'])
  // the light of each colour a station has is named once, and what walks has one under it
  const lights = [...still.matchAll(/<radialGradient id="tritone-pool-(\w+)"/g)].map(([, tone]) => tone)
  expect(lights).toEqual(['sand', 'sky', 'lilac', 'coral'])
  expect(once.svg).toContain('<ellipse class="pool" rx="190" ry="110" fill="url(#tritone-pool-sky)"><animateMotion')
  expect(still).toContain('<ellipse class="pool" cx="1038" cy="0" rx="190" ry="110" fill="url(#tritone-pool-lilac)"/>')
  expect(still.match(/<g class="token" /g)).toHaveLength(7)
  expect(once.svg).toContain('<g class="walker"><animateMotion')
  expect(once.svg).toContain('.road .route.now,.tritone-story-scene.road .walked{fill:none;stroke:var(--t-paper)')
  expect(once.svg).toContain('.road .pkt.goes{fill:var(--t-ink);stroke:var(--t-paper)')
  // a title is written through `esc`, in a card as anywhere
  const { svg } = await render('trail <b>x</b>\nmilestone a[<i>A</i> & B]\n- <script>alert(1)</script>')
  for (const tag of ['<b>', '<i>', '<script>']) expect(svg).not.toContain(tag)
  const detail = [...svg.matchAll(/<text class="detail"[^>]*>(.*?)<\/text>/g)].map(([, line]) => line).join('')
  expect(detail).toBe(esc('<script>alert(1)</script>'))
  // A goal and a title that say nothing are drawn as any other: the goal is a station with its card, and the card of
  // the milestone has no title, and on the floor no tab behind one
  for (const model of [undefined, 'flat'])
    for (const step of [0, 1, 2]) {
      const silent = (await render('trail x\nmilestone a[A]\ngoal ""', { model, step })).svg
      expect(silent.match(/class="callout"/g)).toHaveLength(3)
      const untitled = (await render('trail x\nmilestone a[ ](book)\nby May\n- one', { model, step })).svg
      expect(untitled.match(/class="callout"/g)).toHaveLength(2)
      expect([untitled.includes('class="subject"'), untitled.includes('class="tab"')]).toEqual([false, false])
      expect(untitled).toContain('class="detail"')
    }
  // and a story is drawn with none of it
  const story = await render('story x\na(server)\nb(server)\nstep one\na -> b: hello')
  expect(story.svg).not.toMatch(/class="band"|pill name card|\.band\{|rect\.hl/)
})

test('a player is handed a sign for each station, its number and its title, which a stage shows from far', () => {
  const trail = read(trails.roadmap)
  const { story } = storyOf(trail)
  const seen = ribbon(trail, false, tools)
  const { body, viewBox, feet } = seen.ground(story, { step: 5 })({ step: 5 })
  // one a station, after its card: the two ends say what they are, and a milestone its number over its title, in rows
  const signs = [...body.matchAll(/<\/g><g class="sign" transform="translate\(([-.\d]+),([-.\d]+)\)">(.*?)<\/g><\/g>/g)]
  expect(signs).toHaveLength(14)
  const said = signs.map(([, , , inner]) => [...inner.matchAll(/>([^<]+)<\/text>/g)].map(([, row]) => row).join(' '))
  expect(said.slice(0, 3)).toEqual(['START', '1 Problem interviews', '2 Clickable prototype'])
  expect(said.at(-1)).toBe('GOAL')
  expect(body).toContain(
    '<text class="title" y="188.68">Problem</text><text class="title" y="268.68">interviews</text>',
  )
  // each over its station, on the side its card is, clear of the next one on that side, and all of it in the frame
  const [left, top, width, height] = viewBox.split(' ').map(Number)
  const boxes = signs.map(([, x, y, inner], i) => {
    const rows = [...inner.matchAll(/class="title[^"]*" y="([.\d]+)"/g)].map(([, row]) => Number(row))
    expect(Number(x)).toBe(feet.get(story.actors[i].id)![0])
    return [Number(x) - 308, Number(x) + 308, Number(y), Number(y) + Math.max(...rows) + 16]
  })
  for (const [i, [x, r, y, b]] of boxes.entries()) {
    expect([x >= left, r <= left + width, y >= top, b <= top + height]).toEqual([true, true, true, true])
    if (boxes[i + 2]) expect(boxes[i + 2][0]).toBeGreaterThan(r)
    const foot = feet.get(story.actors[i].id)![1]
    expect(i % 2 ? b < foot - 60 : y > foot + 40).toBe(true)
  }
  // a picture is never far and has none, nor has a chart; and a slide has those of the stations it has told
  expect(seen.draw(story, { step: 5 }).body).not.toContain('class="sign"')
  expect(ribbon(trail, true, tools).ground(story, { step: 5 })({ step: 5 }).body).not.toContain('class="sign"')
  const slide = { step: 5, filmed: true, motion: true }
  expect(
    seen
      .ground(
        story,
        slide,
      )(slide)
      .body.match(/class="sign"/g),
  ).toHaveLength(6)
})

test('marked words keep their stroke where a card breaks them in rows, and what is not closed is text', () => {
  const draw = (item: string) => {
    const trail = read(`trail x\nmilestone a[A]\n- ${item}`)
    return ribbon(trail, false, tools).draw(storyOf(trail).story, { step: 0 }).body
  }
  const rows = (body: string) => [...body.matchAll(/<text class="detail"[^>]*>([^<]*)</g)].map(([, row]) => row)
  // one run over two rows is a stroke in each, from the first marked letter of the row to its last
  const broken = draw('We ask ==forty leads of operations teams== first')
  expect(rows(broken)).toEqual(['We ask forty leads of operations', 'teams first'])
  const boxes = [...broken.matchAll(/<rect class="hl" x="([-.\d]+)" y="([-.\d]+)" width="([.\d]+)"/g)].map((m) =>
    m.slice(1).map(Number),
  )
  expect(boxes).toHaveLength(2)
  // the first starts after "We ask " and ends with its row, the second starts with its row, under the first
  const [[x, y, width], [next, under, short]] = boxes
  expect(x).toBeGreaterThan(next + 60)
  expect([next, under > y, width > short]).toEqual([12, true, true])
  // two runs in a row are two strokes, and a sign that closes nothing, or stands apart, is written
  expect(draw('==one== and ==two==').match(/<rect class="hl"/g)).toHaveLength(2)
  for (const plain of ['a == b == c', 'half ==open', '====']) {
    const body = draw(plain)
    expect([plain, rows(body).join(' '), body.includes('class="hl"')]).toEqual([plain, plain, false])
  }
  // a sentence is marked, what it takes and a risk: a title, a tag and a name are written as they are
  const named = read('trail x\nmilestone a[==A== b]\ntag ==P0==\n- one\nrisk a ==risk==\nowner ==Ann==')
  const { body } = ribbon(named, false, tools).draw(storyOf(named).story, { step: 0 })
  expect(body.match(/<rect class="hl"/g)).toHaveLength(1)
  for (const written of ['>==A== b<', '>==P0==<', '>==Ann==<', '>a risk<']) expect(body).toContain(written)
})

test('what is said of a milestone is on its card, a paragraph each under its tags, with its marked words', () => {
  const said = ['We learn ==what a team pays for== before we build a way to charge for it.', 'Then <b>we</b> ship.']
  const trail = read(`trail x\nmilestone a[A]\ntag P0\nsay ${said.join('\nsay ')}\n- one\nmilestone b[B]`)
  const { story } = storyOf(trail)
  for (const flat of [false, true]) {
    const { body } = ribbon(trail, flat, tools).draw(story, { step: 0 })
    const rows = [...body.matchAll(/<text class="(said|detail|badge tag)"[^>]*>(.*?)<\/text>/g)].map(
      ([, cls, row]) => `${cls}: ${row.replaceAll('<tspan class="kept">', '').replaceAll('</tspan>', '')}`,
    )
    // after its tag and before what it takes, broken in rows where the card ends, each written through `esc`
    expect([rows[0], rows.at(-1)]).toEqual(['badge tag: P0', 'detail: one'])
    const told = rows.slice(1, -1)
    expect(told.length).toBeGreaterThan(2)
    expect(told.every((row) => row.startsWith('said: '))).toBe(true)
    expect(told.map((row) => row.slice(6)).join(' ')).toBe(
      esc('We learn what a team pays for before we build a way to charge for it. Then <b>we</b> ship.'),
    )
    // what is marked in it has its stroke, a row at a time, and none of the signs
    expect(body.match(/<rect class="hl"/g)!.length).toBeGreaterThan(0)
    expect(body).toMatch(/<rect class="hl" [^>]*><text class="said" [^>]*textLength="[.\d]+">/)
    expect(body).not.toContain('==')
    // and is in the full ink, where the rest of what is said is lighter: the run is written apart, whole on its row,
    // and no other words are
    expect(body).toContain('>We learn <tspan class="kept">what a team pays for</tspan></text>')
    expect(body.match(/<tspan /g)).toHaveLength(1)
    // a paragraph is a part of the card: under Motion it comes by itself, after the tag and before what it takes
    const slide = { step: 1, filmed: true, motion: true }
    const parts = [
      ...ribbon(trail, flat, tools)
        .ground(
          story,
          slide,
        )(slide)
        .body.matchAll(/class="(said|detail)"/g),
    ]
    expect(parts.map(([, cls]) => cls).join(' ')).toMatch(/^(said )+detail$/)
  }
  // a long one ends at its sixth row, with an ellipsis
  const long = read(`trail x\nmilestone a[A]\nsay ${'a word and another '.repeat(30)}`)
  const cut = ribbon(long, false, tools).draw(storyOf(long).story, { step: 0 }).body
  const six = [...cut.matchAll(/<text class="said"[^>]*>([^<]*)</g)].map(([, row]) => row)
  expect([six.length, six.at(-1)!.endsWith('…')]).toEqual([6, true])
  // and a screen reader is still told it, at the step of its milestone
  expect(story.steps[1].say).toEqual(said)
})

test('under Motion a step is a slide: its station comes part by part on the clock, and the camera rests on it', () => {
  const trail = read(trails.trail)
  const { story } = storyOf(trail)
  for (const flat of [false, true]) {
    const seen = ribbon(trail, flat, tools)
    // the walk from Billing to the private beta, filmed
    const view = { step: 3, filmed: true, motion: true }
    const { body, play, feet } = seen.ground(story, view)(view)
    // the stations up to the one the walk lands at have their card, those ahead are their stop alone
    expect(body.match(/class="callout"/g)).toHaveLength(4)
    expect(body.match(/class="stop"/g)).toHaveLength(7)
    // Their road is light. In a chart each stretch ahead is. On the floor no line says where the light starts: the
    // whole road is seen through a mist that is whole as far as what walks, a little ahead of it, and goes with it
    // from the station the walk leaves to the one it lands at
    expect(body.match(/class="ahead"/g) ?? []).toHaveLength(flat ? 3 : 0)
    expect(body.includes('<g mask="url(#tritone-veil-3)"><g class="band k-sky">')).toBe(!flat)
    const mist = body.match(/<linearGradient id="tritone-veil-3-g"[^>]*><animateTransform [^>]*values="([^"]+)"/)
    expect(Boolean(mist)).toBe(!flat)
    if (mist) {
      const fronts = mist[1].split(';').map(Number)
      expect([fronts[0], fronts.at(-1), fronts.length]).toEqual([
        feet.get('billing')![0] + 14,
        feet.get('beta')![0] + 14,
        11,
      ])
      expect(fronts.every((front, i) => !i || front >= fronts[i - 1])).toBe(true)
      expect(body).toContain('<stop offset="1" stop-color="#fff" stop-opacity="0.3"/>')
    }
    // all that moves is on the clock of the step, the walk and then what springs up: one duration, and its seconds
    // in order within it
    const moves = [...body.matchAll(/<animate(?:Transform|Motion)?\b[^>]*>/g)].map(([tag]) => tag)
    expect(moves.length).toBeGreaterThan(12)
    for (const tag of moves) {
      expect(tag).toContain('dur="2.20s" fill="freeze"')
      const times = tag
        .match(/keyTimes="([^"]+)"/)![1]
        .split(';')
        .map(Number)
      expect([times[0], times.at(-1)]).toEqual([0, 1])
      expect(times.every((time, i) => !i || time >= times[i - 1])).toBe(true)
    }
    // the rows of the card come one after the other, the first once the walk has landed
    const rows = [...body.matchAll(/keyTimes="0;([.\d]+);[.\d]+;1" values="0 10;0 10;0 0;0 0"/g)].map(([, at]) =>
      Number(at),
    )
    expect(rows.length).toBeGreaterThan(1)
    expect(rows[0]).toBeGreaterThan(1.3 / 2.2)
    expect(rows.every((at, i) => !i || at > rows[i - 1])).toBe(true)
    // its badges, its tag and its metric grow from their pill, one after the other among the rows, and the stroke of
    // a marker is drawn across its words: on the floor the tab of the title is drawn across too, and its wider card
    // breaks the marked words over two rows, a stroke each
    const grown = [...body.matchAll(/keyTimes="0;([.\d]+);[.\d]+;[.\d]+;1" values="0;0;1.1;1;1"/g)].map(([, at]) =>
      Number(at),
    )
    expect(grown).toHaveLength(5)
    expect(grown.every((at, i) => !i || at > grown[i - 1])).toBe(true)
    expect(body.match(/values="0 1;0 1;1 1;1 1"/g)).toHaveLength(flat ? 1 : 3)
    // The stop of the station is there before the walk, as those ahead are, so the road has no end under it, and it
    // swells as the walk lands. On the floor nothing of the road is drawn from its start, and the shape of the
    // station falls onto the floor
    expect(body.match(/values="1;1;1.22;1;1"/g)).toHaveLength(1)
    expect(body).not.toMatch(/class="(side|top)"[^>]*stroke-dashoffset/)
    expect(body.includes('values="0 -60;0 -60;0 0;0 0"')).toBe(!flat)
    // The camera rides with the walk: it leaves the station the walk leaves, has what walks in sight all the way,
    // and rests on the station it lands at, alone, closer than a shot of both
    const [from, to] = play.ride!
    expect(within(from, feet.get('billing')!)).toBe(true)
    expect(within(to, feet.get('beta')!)).toBe(true)
    expect(within(to, feet.get('billing')!)).toBe(false)
    expect(play.group).toEqual(to)
    expect(to[2] * to[3]).toBeLessThan(play.holds[0][2] * play.holds[0][3])
    for (let part = 0; part <= 1; part += 0.1) {
      const ball = tools.along(play.hops[0][0], tools.eased(part))
      expect(within(shot(play, play.hop * part), ball)).toBe(true)
      // a station of a chart rests under the top of its shot: a walk along its row leaves the shot at that height
      if (flat) expect(shot(play, play.hop * part)[1]).toBeCloseTo(from[1], 6)
    }
    const round = (box: number[]) => box.map((value) => value.toFixed(2)).join(' ')
    expect(round(shot(play, 0))).toBe(round(from))
    expect(round(shot(play, play.hop))).toBe(round(to))
    expect(round(shot(play, 99))).toBe(round(to))
    // the card of the station the walk leaves steps back as it sets off
    expect(body).toContain('values="1;1;0.4;0.4"')
    // The last step ends the talk: sparks fly from where the way ends, and it is a slide as any other: the card
    // before it steps back, and the camera stays on the last station, however long the step is left on
    const end = { step: 6, filmed: true, motion: true }
    const ending = seen.ground(story, end)(end)
    expect(ending.body.match(/class="spark k-/g)).toHaveLength(14)
    expect(ending.body).toContain('values="1;1;0.4;0.4"')
    expect(body).not.toContain('class="spark')
    expect(within(ending.play.ride![1], ending.feet.get(':goal')!)).toBe(true)
    expect(round(shot(ending.play, ending.play.hop))).toBe(round(ending.play.ride![1]))
    expect(round(shot(ending.play, 99))).toBe(round(ending.play.ride![1]))
    // The picture of one second is a picture of a film, which ends on the whole drawing: there the card that stepped
    // back at the last step is back as the step ends, where a player keeps it as its slide left it. The picture of
    // any other step has its card stepped back, as the slide has
    const [closing, middle] = [
      { ...end, at: 1 },
      { ...view, at: 1 },
    ].map((still) => seen.ground(story, still)(still).body)
    expect(closing).toMatch(
      /keyTimes="0;0\.0000;0\.2000;0\.4000;0\.6000;0\.8000;1\.0000;1" values="1;1;0\.4;0\.4;0\.4;0\.4;1;1"/,
    )
    expect(closing).not.toContain('values="1;1;0.4;0.4"')
    expect(ending.body).not.toContain('0.4;1;1"')
    expect(middle).toContain('values="1;1;0.4;0.4"')
    // The first step is the start, where nothing walks: its card alone is written, with nothing that comes on the
    // clock, no card steps back, and the camera rests on it from the first second
    const begin = { step: 0, filmed: true, motion: true }
    const opening = seen.ground(story, begin)(begin)
    expect(opening.body.match(/class="callout"/g)).toHaveLength(1)
    expect(opening.body).not.toMatch(/<animate|class="spark/)
    expect(opening.play.ride).toBeUndefined()
    expect(within(opening.play.group, opening.feet.get(':start')!)).toBe(true)
    expect(within(opening.play.group, opening.feet.get('research')!)).toBe(false)
    expect(round(shot(opening.play, 0))).toBe(round(opening.play.group))
    expect(round(shot(opening.play, 99))).toBe(round(opening.play.group))
    // with no Motion every card is written and nothing is light, and a step that does not move has no animation: its
    // mist, under another name, rests where the walk landed
    const whole = seen.ground(story, { step: 3 })({ step: 3 }).body
    expect(whole.match(/class="callout"/g)).toHaveLength(7)
    expect(whole).not.toMatch(/class="ahead"|tritone-veil/)
    const held = { step: 3, filmed: true, motion: false }
    const rested = seen.ground(story, held)(held).body
    expect(rested).not.toContain('<animate')
    expect(
      rested.includes(
        `<linearGradient id="tritone-veil-3s-g" gradientUnits="userSpaceOnUse" x2="294.1" gradientTransform="translate(${feet.get('beta')![0] + 14})">`,
      ),
    ).toBe(!flat)
  }
})
