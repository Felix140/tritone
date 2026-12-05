import { expect, test } from 'bun:test'
import { decode, encode } from './address'

test('a source survives the trip through a URL fragment', () => {
  const source = 'flowchart TB\n  a[Caffè] -->|日本 →| b\n  %% @a: note?'
  const fragment = encode(source)
  expect(fragment).toMatch(/^[A-Za-z0-9_-]+$/)
  expect(decode(fragment)).toBe(source)
})

test('a source is also the text itself, percent-encoded: what a model writes in a chat, with no base64', () => {
  const source = 'story Caffè\nyou(laptop)[You]\napi(server)[API]\nstep Ask\n  you -> api: GET /orders?paid=100%'
  expect(decode(encodeURIComponent(source))).toBe(source)
  // as a model writes it by hand: only what an address cannot hold is encoded
  expect(decode('story%20Hello%0Aa(laptop)[You]%0Astep%20Ask%0A%20%20note%20a:%20hi')).toBe(
    'story Hello\na(laptop)[You]\nstep Ask\n  note a: hi',
  )
  // what is neither form says so, in words for whoever wrote the address
  for (const broken of ['100%', 'story%2', '!!']) expect(() => decode(broken)).toThrow('no diagram in this address')
})
