# Frameworks

Tritone needs no framework: `mount` draws into an element of the page, and every framework gives a component one.
Each recipe here is the same component, `Diagram`, written the way its framework writes one. It draws a text with a
toolbar of its own, **Back**, **Play** and **Next** and a count, keeps the reader's step and view when its text
changes, shows a mistake under the diagram, and lets the diagram go when it goes. A site of documentation draws the
blocks of its pages with the player's own controls: [Markdown tools](#markdown-tools). [A server](#a-server) draws the
picture instead.

Each recipe was checked by hand in December 2026, in a fresh project of its framework at the version
[the last table](#versions) names: built for production and served as its framework serves it, with what its server
sends where it has one.

| Stack | Recipe |
| --- | --- |
| A page and a script of its own, with a bundler or none | [Plain JavaScript](#plain-javascript) |
| React with Vite | [React](#react) |
| Next.js, with the App Router | [Next.js](#nextjs) |
| Vue with Vite | [Vue](#vue) |
| Nuxt | [Nuxt](#nuxt) |
| Svelte with Vite | [Svelte](#svelte) |
| SvelteKit | [SvelteKit](#sveltekit) |
| Angular | [Angular](#angular) |
| Astro | [Astro](#astro) |
| VitePress, Eleventy, MDX and Docusaurus | [Markdown tools](#markdown-tools) |
| Node, Bun, Deno, a worker of Cloudflare, a route of Next.js, Hono | [A server](#a-server) |

## What every recipe does

The handle `mount` gives and its snapshot are the same in every framework, and so is what a component does with
them:

- **The framework renders nothing in the element Tritone fills**: a `<div>` with a height, which the component holds,
  by a ref where its framework has them. The toolbar is beside it.
- **`mount` runs in the browser, once the element is in the page.** A server sends the empty element and the
  toolbar, and the browser draws the diagram.
- **A new text is mounted over the last one**, with the `step` and the `view` of the handle before it, so the reader
  stays where they were: see [another text in the element](controls.md#another-text-in-the-element).
- **A handle `isHandle` refuses is dropped**: a later text took the element first, and its own mount gives the
  handle.
- **A handle that comes after the component went is let go at once.** A mount resolves late while a model, Mermaid
  or icons are fetched.
- **The toolbar is drawn from the snapshot**: read once, then at each change `subscribe` reports, whatever made it, a
  button, a key in the scene or a step that ends. The next mount and `destroy()` end the listener.
- **`destroy()` runs when the component goes**, and never between two texts: the reader's choices stay with the
  element.
- **A text with a mistake keeps the diagram before it**, with its handle and the toolbar, and the component shows the
  message.

The toolbar keeps the [rules for a toolbar](controls.md#rules-for-a-toolbar): `aria-disabled` and never `disabled`,
a **Play** that does nothing for a reader who asked for less motion, and no live region, since the player says each
step itself.

`<tritone-diagram>` is the other way: the player with its own controls, and no code of the page's. It reads its text
once, the first time it is both defined and in the page, and draws over it. So in a framework it suits a text that
never changes, which the framework has written by then: each recipe says how. A text that changes is the
component's: written into the element again, it is not drawn, and the element hands the page no handle to let its
player go.

## Plain JavaScript

```bash
npm create vite@latest my-diagram -- --template vanilla
cd my-diagram
npm install
npm install tritone
```

In `index.html`, the figure and its script, in place of the `<div id="app">` of the template and its script:

```html
<figure>
  <!-- the element Tritone fills: the page writes nothing in it -->
  <div id="diagram" style="height: 420px"></div>
  <div role="group" aria-label="Steps of the diagram">
    <button type="button" id="back" aria-disabled="true">Back</button>
    <button type="button" id="run" aria-disabled="true">Play</button>
    <button type="button" id="next" aria-disabled="true">Next</button>
    <span id="count"></span>
  </div>
  <figcaption id="mistake"></figcaption>
</figure>
<script type="module" src="/src/main.js"></script>
```

`src/main.js`, in place of the template's:

```js
import { hasSteps, isHandle, mount } from 'tritone'

const signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`

const [element, back, run, next, count, mistake] = ['diagram', 'back', 'run', 'next', 'count', 'mistake'].map((id) =>
  document.getElementById(id),
)

let player // the handle of the diagram in the element
let gone = false // the page took the diagram away

// the toolbar, drawn from what the player says after each change, whatever made it
function toolbar() {
  const { step, steps, hasPrevious, hasNext, playback, reducedMotion } = player.getSnapshot()
  count.textContent = `Step ${step + 1} of ${steps}` // no live region: the player says each step itself
  // a button with nothing to do says so, and keeps the keyboard, which a disabled one would drop to the page
  back.setAttribute('aria-disabled', String(!hasPrevious))
  next.setAttribute('aria-disabled', String(!hasNext))
  run.textContent = playback === 'playing' ? 'Pause' : 'Play'
  // a reader who asked for less motion sees every step still: there is nothing to play
  run.setAttribute('aria-disabled', String(reducedMotion))
}

// draws a text in the element, over the one before: the reader stays on their step and view
function draw(text) {
  const step = hasSteps(player) ? player.step : undefined
  mount(element, text, { canvas: true, controls: false, step, view: player?.view }).then(
    (handle) => {
      if (!isHandle(handle)) return // a later text took the element first
      if (gone) return handle.destroy() // the page took the diagram away while it was drawn
      player = handle
      mistake.textContent = ''
      if (!hasSteps(player)) return
      toolbar() // the first read: a listener hears only of what changes after it came
      player.subscribe(toolbar) // the mount ended the listeners of the handle before
    },
    (error) => {
      mistake.textContent = error.message // the diagram before it stays, with its handle
    },
  )
}

// when the page takes the diagram away: the player's listeners, timers and frames end, and the element is empty
function remove() {
  gone = true
  player?.destroy()
}

back.addEventListener('click', () => hasSteps(player) && player.previous())
next.addEventListener('click', () => hasSteps(player) && player.next())
run.addEventListener('click', () => {
  if (!hasSteps(player)) return
  const { playback, reducedMotion } = player.getSnapshot()
  if (reducedMotion) return
  if (playback === 'playing') player.pause()
  else player.play()
})

draw(signIn)
```

`draw(text)` shows another text, and `remove()` is for when the page takes the diagram away.

With no bundler, the same script goes in a `<script type="module">` of the page, with the one file from a CDN in its
first line:

```js
import { hasSteps, isHandle, mount } from 'https://cdn.jsdelivr.net/npm/tritone@0.8.0/dist/tritone.js'
```

A copy of `node_modules/tritone/dist/tritone.js` beside the page works too, as `./tritone.js`, once a server serves
the folder: a page opened as a file loads a module from a CDN, never one beside it.

`<tritone-diagram>` and `run()` need no framework: see [the element](quick-start.md#no-script-of-your-own-the-element).
Give the element no height: it is a figure as tall as its player, and a height lets the player run over what
follows.

## React

```bash
npm create vite@latest my-diagram -- --template react-ts
cd my-diagram
npm install
npm install tritone
```

`src/Diagram.tsx`:

```tsx
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { type Handle, hasSteps, isHandle, mount } from 'tritone'

// what the toolbar reads while no player of steps is there: a store that never changes
const none = () => () => {}
const nothing = () => undefined

export function Diagram({ text }: { text: string }) {
  const scene = useRef<HTMLDivElement>(null)
  const kept = useRef<Handle>(undefined) // the player in the element, for the next text and for the end
  const gone = useRef(false)
  const [player, setPlayer] = useState<Handle>()
  const [mistake, setMistake] = useState('')
  const steps = hasSteps(player) ? player : undefined
  const shown = useSyncExternalStore(steps?.subscribe ?? none, steps?.getSnapshot ?? nothing, nothing)

  useEffect(() => {
    const before = kept.current
    // the same diagram written again: the reader stays on their step and on the part of the drawing they were on
    const step = hasSteps(before) ? before.step : undefined
    mount(scene.current!, text, { canvas: true, controls: false, step, view: before?.view }).then(
      (handle) => {
        if (!isHandle(handle)) return // a later mount took the element first, and gives the handle
        if (gone.current) return handle.destroy() // the component went while the diagram was drawn
        kept.current = handle
        setPlayer(handle)
        setMistake('')
      },
      // the diagram before it stays in the element, with its handle and its toolbar
      (error: Error) => setMistake(error.message),
    )
  }, [text])

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      // a handle let go still says its step and view: a route React hides and shows again opens there
      kept.current?.destroy()
    }
  }, [])

  const playing = shown?.playback === 'playing'
  const run = () => {
    if (!steps || shown?.reducedMotion) return // drawn still for a reader who asked for less motion
    if (playing) steps.pause()
    else steps.play()
  }
  return (
    <figure>
      {/* the element Tritone fills: React renders nothing in it */}
      <div ref={scene} style={{ height: 420 }} />
      <div role="group" aria-label="Steps of the diagram">
        <button type="button" aria-disabled={!shown?.hasPrevious} onClick={() => steps?.previous()}>
          Back
        </button>
        <button type="button" aria-disabled={!shown || shown.reducedMotion} onClick={run}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" aria-disabled={!shown?.hasNext} onClick={() => steps?.next()}>
          Next
        </button>
        {/* no live region: the player says the words of each step to a screen reader itself */}
        <span>{shown && `Step ${shown.step + 1} of ${shown.steps}`}</span>
      </div>
      {mistake && <figcaption>{mistake}</figcaption>}
    </figure>
  )
}
```

`src/App.tsx`, in place of the template's:

```tsx
import { Diagram } from './Diagram.tsx'

const signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`

export default function App() {
  return <Diagram text={signIn} />
}
```

- **`useSyncExternalStore` follows the player.** `subscribe` and `getSnapshot` of a handle are a store as React reads
  one: the same functions at every render, and the same frozen snapshot until something in it changes. While there
  is no player of steps, the toolbar reads a store that never changes, which is also what a server renders.
- **The first effect mounts each text** over the last, and **the second lets the player go** when the component
  goes. In development, Strict Mode runs both twice: the first mount is overtaken by the second, resolves to
  `undefined`, and draws nothing.
- **The cleanup keeps the handle it lets go.** Its `step` and `view` still say where the reader was, so a component
  React hides and shows again opens there: Next.js does so with a route the reader leaves and comes back to.
- **Another diagram in the same place** is another component, `<Diagram key={name} text={stories[name]} />`, which
  opens on its first step.

### The element in React

`src/Player.tsx`:

```tsx
import { defineElement } from 'tritone'

defineElement() // <tritone-diagram>, once: this app runs in the browser only

// The element reads its text once, when it connects, and draws the player over it: another text is another
// element, so React never writes into one that drew.
export const Player = ({ text }: { text: string }) => <tritone-diagram key={text}>{text}</tritone-diagram>
```

`src/tritone-diagram.d.ts`, which gives the tag its type in JSX:

```ts
import 'react' // a module: the lines below add to React's own types

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'tritone-diagram': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { model?: string }
    }
  }
}
```

- **The type is needed**: without it, the build fails, as `'tritone-diagram'` is no property of
  `JSX.IntrinsicElements`. The file is a module, `import 'react'`, so it adds to the types of React and replaces
  none of them.
- **The key is the text**: another text is another element, which draws it. Without the key, React writes the new
  text over the player, which nothing draws again. An element React drops keeps its player: for a text that changes
  often, use `Diagram`.

## Next.js

```bash
npx create-next-app@latest my-diagram
cd my-diagram
npm install tritone
```

`app/diagram.tsx` is [the `Diagram.tsx` of React](#react), whole, with `'use client'` and an empty line above it.

`app/page.tsx`, a Server Component, in place of the template's:

```tsx
import { Diagram } from './diagram'

const signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`

export default function Page() {
  return <Diagram text={signIn} />
}
```

- **A Client Component is rendered on the server too.** There the toolbar reads the store that never changes, so the
  server sends the empty element and the toolbar, and the effects run in the browser alone. `tritone` is imported as
  any package, with no `next/dynamic`. The text crosses from the server to the browser as a prop.
- **A route the reader leaves is hidden, not removed**, in a new project of Next.js 16, whose Cache Components keep
  it under React's `<Activity>`. Its effects end, which lets the player go, and run again when the reader comes
  back: the handle the cleanup kept opens the diagram on their step.
- [A server](#in-nextjs-and-hono) puts the picture behind a route of Next.js.

### The element in Next.js

`app/player.tsx`:

```tsx
'use client'

import { useEffect } from 'react'
import { defineElement } from 'tritone'

// The element reads its text once, when it connects, and draws the player over it: another text is another
// element, so React never writes into one that drew.
export function Player({ text }: { text: string }) {
  useEffect(() => defineElement(), []) // in the browser, once the page has hydrated
  return <tritone-diagram key={text}>{text}</tritone-diagram>
}
```

The `tritone-diagram.d.ts` of [React](#the-element-in-react) goes at the root of the project.

- **`defineElement()` runs in an effect**, in the browser, once the page has hydrated. Called at the top of the
  module, it fails `next build`: the module runs on the server too, which has no `customElements`.
- **The server sends the text of the story** in the element, which the reader sees until the element is defined and
  has drawn.

## Vue

```bash
npm create vue@latest my-diagram -- --ts --bare
cd my-diagram
npm install
npm install tritone
```

`src/components/Diagram.vue`:

```vue
<script setup lang="ts">
import { type Handle, type StepSnapshot, hasSteps, isHandle, mount } from 'tritone'
import { onMounted, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'

const props = defineProps<{ text: string }>()

const scene = useTemplateRef('scene')
const shown = shallowRef<StepSnapshot>() // what the player says now: the toolbar is drawn from it
const mistake = shallowRef('')
let player: Handle | undefined // the player in the element, for the next text and for the end
let gone = false

async function draw() {
  const before = player
  try {
    const handle = await mount(scene.value!, props.text, {
      canvas: true,
      controls: false,
      // the same diagram written again: the reader stays on their step and on the part of the drawing they were on
      step: hasSteps(before) ? before.step : undefined,
      view: before?.view,
    })
    if (!isHandle(handle)) return // a later text took the element first, and its mount gives the handle
    if (gone) return handle.destroy() // the component went while the diagram was drawn
    player = handle
    mistake.value = ''
    // the toolbar follows the handle in use: a later mount and destroy() end this listener
    const read = () => (shown.value = hasSteps(handle) ? handle.getSnapshot() : undefined)
    read() // the first read: a listener hears only of what changes after it came
    handle.subscribe(read)
  } catch (error) {
    // the diagram before it stays in the element, with its handle and its toolbar
    mistake.value = error instanceof Error ? error.message : String(error)
  }
}

onMounted(draw) // in the browser alone: Vue calls no onMounted on a server
watch(() => props.text, draw)
onUnmounted(() => {
  gone = true
  player?.destroy()
})

function run() {
  // for a reader who asked for less motion every step is drawn still: there is nothing to play
  if (!hasSteps(player) || shown.value?.reducedMotion) return
  if (shown.value?.playback === 'playing') player.pause()
  else player.play()
}
</script>

<template>
  <figure>
    <!-- the element Tritone fills: Vue renders nothing into it -->
    <div ref="scene" style="height: 420px"></div>
    <!-- aria-disabled, never disabled: a disabled button drops the keyboard to the page -->
    <div role="group" aria-label="Steps of the diagram">
      <button type="button" :aria-disabled="!shown?.hasPrevious" @click="hasSteps(player) && player.previous()">
        Back
      </button>
      <button type="button" :aria-disabled="!shown || shown.reducedMotion" @click="run">
        {{ shown?.playback === 'playing' ? 'Pause' : 'Play' }}
      </button>
      <button type="button" :aria-disabled="!shown?.hasNext" @click="hasSteps(player) && player.next()">
        Next
      </button>
      <!-- no live region: the player says the words of each step to a screen reader itself -->
      <span v-if="shown">Step {{ shown.step + 1 }} of {{ shown.steps }}</span>
    </div>
    <figcaption v-if="mistake">{{ mistake }}</figcaption>
  </figure>
</template>
```

`src/App.vue`, in place of the template's:

```vue
<script setup lang="ts">
import Diagram from './components/Diagram.vue'

const signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`
</script>

<template>
  <Diagram :text="signIn" />
</template>
```

- **`onMounted` draws in the browser alone**, and `watch` draws each new text. Vue calls no `onMounted` on a server.
- **The snapshot is a `shallowRef`**, replaced whole at each change. The handle is a plain variable, which no render
  has to follow: a button reads it when it is pressed.
- **`onUnmounted` lets the player go.**

### The element in Vue

`vite.config.ts` tells the compiler of Vue that the tag is no component of Vue:

```ts
import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          // <tritone-diagram> is a custom element, not a component of Vue
          isCustomElement: (tag) => tag === 'tritone-diagram',
        },
      },
    }),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
```

`src/main.ts` defines it, once:

```ts
import { defineElement } from 'tritone'
import { createApp } from 'vue'
import App from './App.vue'

defineElement() // <tritone-diagram>, for a player with its own controls
createApp(App).mount('#app')
```

And a template holds it, with its text as an interpolation:

```vue
<tritone-diagram>{{ signIn }}</tritone-diagram>
```

- **The text goes in with `{{ }}`**, which keeps its lines. A story written in the template itself loses them, since
  Vue joins the lines of a text, and the element draws a story with no actors, with no word of a mistake.
- **A text that changes** is written over the player, which nothing draws again: use `Diagram`.
- **Without `isCustomElement`**, the element still draws, and Vue warns in development that it found no component of
  that name.

## Nuxt

```bash
npm create nuxt@latest my-diagram -- --template minimal
cd my-diagram
npm install tritone
```

`app/components/Diagram.vue` is [the one of Vue](#vue), whole: Nuxt imports it by itself, as `<Diagram>`.

`app/app.vue`, in place of the template's:

```vue
<script setup lang="ts">
const signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`
</script>

<template>
  <Diagram :text="signIn" />
</template>
```

- **The server sends the empty element and the toolbar.** It imports `tritone` and calls none of it, since Vue calls
  no `onMounted` there.
- **`onMounted` is the way to the browser that keeps the toolbar in the page the server sends.** In a component named
  `.client.vue` the element is not there yet in `onMounted`, and `<ClientOnly>` would leave the toolbar out of that
  page.

### The element in Nuxt

`nuxt.config.ts` tells the compiler of Vue that the tag is no component of Vue:

```ts
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  vue: {
    compilerOptions: {
      // <tritone-diagram> is a custom element, not a component of Vue
      isCustomElement: (tag) => tag === 'tritone-diagram',
    },
  },
})
```

`app/plugins/tritone.client.ts` defines it, in the browser alone:

```ts
import { defineNuxtPlugin } from '#imports'
import { defineElement } from 'tritone'

// .client: only the browser defines <tritone-diagram>
export default defineNuxtPlugin(() => {
  defineElement()
})
```

And `<ClientOnly>` holds it:

```vue
<ClientOnly>
  <tritone-diagram>{{ signIn }}</tritone-diagram>
</ClientOnly>
```

Rendered on the server, the element would be defined and draw before the page hydrates, and hydration would write
its text back over the player. A page that wants the text in what its server sends renders the element there and
calls `defineElement()` in `onNuxtReady` instead.

## Svelte

```bash
npm create vite@latest my-diagram -- --template svelte-ts
cd my-diagram
npm install
npm install tritone
```

`src/lib/Diagram.svelte`:

```svelte
<script lang="ts">
  import { onMount } from 'svelte'
  import { type Handle, type StepSnapshot, hasSteps, isHandle, mount } from 'tritone'

  let { text }: { text: string } = $props()

  let element: HTMLDivElement // the element Tritone fills: Svelte renders nothing in it
  // not state: the effect must not run again for it, and $state would make it a proxy that hasSteps does not know
  let player: Handle | undefined
  let gone = false
  let shown: StepSnapshot | undefined = $state.raw() // what the player says: a frozen object, replaced whole
  let mistake = $state('')

  // in the browser, once the element is there, and again when `text` changes: the one piece of state it reads
  $effect(() => {
    const before = player
    // the same diagram written again: the reader stays on their step and on the part of the drawing they were on
    const step = hasSteps(before) ? before.step : undefined
    mount(element, text, { canvas: true, controls: false, step, view: before?.view }).then(
      (handle) => {
        if (!isHandle(handle)) return // a later text took the element first, and its mount gives the handle
        if (gone) return handle.destroy() // the component went while the diagram was drawn
        player = handle
        mistake = ''
        shown = hasSteps(handle) ? handle.getSnapshot() : undefined
        if (hasSteps(handle)) handle.subscribe(() => (shown = handle.getSnapshot()))
      },
      // the diagram before it stays in the element, with its handle and its toolbar
      (error) => (mistake = error.message),
    )
  })

  // once, when the component goes: the player and all it started end with it
  onMount(() => () => {
    gone = true
    player?.destroy()
  })

  function run() {
    if (!hasSteps(player) || !shown || shown.reducedMotion) return
    if (shown.playback === 'playing') player.pause()
    else player.play()
  }
</script>

<figure>
  <div bind:this={element} style="height: 420px"></div>
  <div role="group" aria-label="Steps of the diagram">
    <button type="button" aria-disabled={!shown?.hasPrevious} onclick={() => hasSteps(player) && player.previous()}>
      Back
    </button>
    <button type="button" aria-disabled={!shown || shown.reducedMotion} onclick={run}>
      {shown?.playback === 'playing' ? 'Pause' : 'Play'}
    </button>
    <button type="button" aria-disabled={!shown?.hasNext} onclick={() => hasSteps(player) && player.next()}>
      Next
    </button>
    {#if shown}<span>Step {shown.step + 1} of {shown.steps}</span>{/if}
  </div>
  {#if mistake}<figcaption>{mistake}</figcaption>{/if}
</figure>
```

`src/App.svelte`, in place of the template's:

```svelte
<script lang="ts">
  import Diagram from './lib/Diagram.svelte'

  const text = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`
</script>

<Diagram {text} />
```

- **`$effect` runs in the browser**, once the element is there, and again when `text` changes, the one piece of state
  it reads.
- **The handle is a plain `let`**: `$state` would make it a proxy, which `hasSteps` and `isHandle` do not know. The
  snapshot is `$state.raw`, a frozen object replaced whole.
- **`onMount` gives the end.** One `$effect` with a teardown could not: its teardown runs before each new text too,
  and would let the diagram go between two texts.
- **Svelte has a `mount` of its own**, which the template's `src/main.ts` imports: a file that needs both renames one.

### The element in Svelte

```svelte
<script lang="ts">
  import { onMount } from 'svelte'
  import { defineElement } from 'tritone'

  const text = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`

  // in the browser, once the page is hydrated: the element reads its text when it is defined
  onMount(() => defineElement())
</script>

<tritone-diagram>{text}</tritone-diagram>
```

`defineElement()` runs in `onMount`, and does nothing once the element is defined. A text that changes goes to a text
node the element has already taken away, and nothing draws it: use `Diagram`.

## SvelteKit

```bash
npx sv create my-diagram --template minimal --types ts --install npm
cd my-diagram
npm install tritone
```

`src/lib/Diagram.svelte` is [the one of Svelte](#svelte), whole. `src/routes/+page.svelte`, in place of the
template's:

```svelte
<script lang="ts">
  import Diagram from '#lib/Diagram.svelte'

  const text = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`
</script>

<Diagram {text} />
```

- **SvelteKit 3 imports from `src/lib` as `#lib/…`**, with the extension of the file.
- **The server sends the empty element and the toolbar.** `$effect` and `onMount` do not run there, though the server
  imports `tritone`: with `adapter-node`, install the production dependencies where it runs.
- **The element is [the one of Svelte](#the-element-in-svelte)**, with `defineElement()` in `onMount`, after the page
  has hydrated. In `hooks.client.ts`, which runs before, the element draws, and hydration writes its text back over
  the player.

## Angular

```bash
npx @angular/cli@latest new my-diagram
cd my-diagram
npm install tritone
```

`src/app/diagram/diagram.ts`:

```ts
import { afterRenderEffect, Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { type Handle, hasSteps, isHandle, mount, type StepHandle, type StepSnapshot } from 'tritone';

@Component({
  selector: 'app-diagram',
  template: `
    @let shown = snapshot();
    <figure>
      <!-- the element Tritone fills: Angular renders nothing in it -->
      <div #scene style="height: 420px"></div>
      <div role="group" aria-label="Steps of the diagram">
        <button type="button" [attr.aria-disabled]="!shown?.hasPrevious" (click)="steps()?.previous()">Back</button>
        <button type="button" [attr.aria-disabled]="!shown || shown.reducedMotion" (click)="run()">
          {{ shown?.playback === 'playing' ? 'Pause' : 'Play' }}
        </button>
        <button type="button" [attr.aria-disabled]="!shown?.hasNext" (click)="steps()?.next()">Next</button>
        @if (shown) {
          <span>Step {{ shown.step + 1 }} of {{ shown.steps }}</span>
        }
      </div>
      @if (mistake()) {
        <figcaption>{{ mistake() }}</figcaption>
      }
    </figure>
  `,
})
export class Diagram {
  readonly text = input.required<string>();
  private readonly scene = viewChild.required<ElementRef<HTMLElement>>('scene');
  private player?: Handle; // the player in the element: its step and view for the next text, and its end
  protected readonly steps = signal<StepHandle | undefined>(undefined);
  protected readonly snapshot = signal<StepSnapshot | undefined>(undefined);
  protected readonly mistake = signal('');

  constructor() {
    const destroyRef = inject(DestroyRef);
    // after the first render and after each new text, in the browser only: never on a server
    afterRenderEffect({
      write: () => {
        const before = this.player;
        // the same diagram written again: the reader stays on their step and on the part they were looking at
        mount(this.scene().nativeElement, this.text(), {
          canvas: true,
          controls: false,
          step: hasSteps(before) ? before.step : undefined,
          view: before?.view,
        }).then(
          (handle) => {
            if (!isHandle(handle)) return; // a later text took the element first, and its mount gives the handle
            if (destroyRef.destroyed) return handle.destroy(); // the component went while the diagram was drawn
            this.player = handle;
            this.mistake.set('');
            const steps = hasSteps(handle) ? handle : undefined;
            const follow = () => this.snapshot.set(steps?.getSnapshot());
            this.steps.set(steps);
            follow(); // the first read: a listener hears only of what changes after it came
            steps?.subscribe(follow); // a later mount and destroy() end it
          },
          // the diagram before it stays in the element, with its handle and its toolbar
          (error: unknown) => this.mistake.set(error instanceof Error ? error.message : String(error)),
        );
      },
    });
    destroyRef.onDestroy(() => this.player?.destroy());
  }

  protected run() {
    const shown = this.snapshot();
    // for a reader who asked for less motion every step is drawn still: there is nothing to play
    if (!shown || shown.reducedMotion) return;
    if (shown.playback === 'playing') this.steps()?.pause();
    else this.steps()?.play();
  }
}
```

`src/app/app.ts`, in place of the starter's, which then needs no `app.html`:

```ts
import { Component } from '@angular/core';
import { Diagram } from './diagram/diagram';

@Component({
  selector: 'app-root',
  imports: [Diagram],
  template: `<app-diagram [text]="signIn" />`,
})
export class App {
  protected readonly signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`;
}
```

- **Angular 22 runs with no zone**: the listener of the handle sets a signal, and the toolbar follows.
- **`afterRenderEffect` mounts in the browser alone**, after the first render and after each new text. Its `write`
  phase is the one for a library that writes in the page.
- **`DestroyRef` gives both ends**: `onDestroy` lets the player go, and `destroyed` lets go a handle that comes after
  the component went.
- **With rendering on the server**, `ng new --ssr`, nothing changes: the server sends the empty element and the
  toolbar.

### The element in Angular

```ts
import { afterNextRender, Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { defineElement } from 'tritone';

@Component({
  selector: 'app-root',
  schemas: [CUSTOM_ELEMENTS_SCHEMA], // lets the template hold <tritone-diagram>, which is no Angular component
  template: `<tritone-diagram>{{ signIn }}</tritone-diagram>`,
})
export class App {
  protected readonly signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`;

  constructor() {
    // in the browser only, once Angular has written the element's text: the element reads it as it is defined
    afterNextRender(() => defineElement());
  }
}
```

- **`CUSTOM_ELEMENTS_SCHEMA`** lets the template hold a tag Angular does not know, and `afterNextRender` defines the
  element in the browser, once Angular has written its text.
- **Only an element of the first render draws.** One Angular creates later, under an `@if`, on another route or a
  second time, joins the page before Angular writes its text, and the element says there is nothing to draw. For
  those, and for a text that changes, use `Diagram`.

## Astro

```bash
npm create astro@latest my-diagram -- --template minimal
cd my-diagram
npm install tritone
```

`src/components/Diagram.astro`:

```astro
---
interface Props {
  text: string
}

const { text } = Astro.props
---

{/* the text reaches the browser as an attribute: the script below runs there, the frontmatter does not */}
<diagram-player data-text={text}>
  <figure>
    {/* the element Tritone fills: Astro renders nothing in it */}
    <div data-scene style="height: 420px"></div>
    <div data-toolbar role="group" aria-label="Steps of the diagram">
      <button type="button" aria-disabled="true">Back</button>
      <button type="button" aria-disabled="true">Play</button>
      <button type="button" aria-disabled="true">Next</button>
      <span></span>
    </div>
    <figcaption></figcaption>
  </figure>
</diagram-player>

<script>
  import { type Handle, hasSteps, isHandle, mount } from 'tritone'

  // Astro includes this script once per page: each <diagram-player> runs the class on its own markup and text
  class DiagramPlayer extends HTMLElement {
    static observedAttributes = ['data-text']
    player: Handle | undefined // the player in the scene, for the next text and for the end

    // the player as one of steps, which the toolbar drives
    get steps() {
      return hasSteps(this.player) ? this.player : undefined
    }

    // the toolbar's own buttons and count, found in the toolbar: the scene holds buttons of the player's
    get toolbar() {
      const toolbar = this.querySelector('[data-toolbar]')!
      const [back, play, next] = toolbar.querySelectorAll('button')
      return { back, play, next, count: toolbar.querySelector('span')! }
    }

    connectedCallback() {
      const { back, play, next } = this.toolbar
      back.onclick = () => this.steps?.previous()
      next.onclick = () => this.steps?.next()
      play.onclick = () => {
        const steps = this.steps
        if (!steps || steps.getSnapshot().reducedMotion) return // every step is drawn still: nothing to play
        if (steps.getSnapshot().playback === 'playing') steps.pause()
        else steps.play()
      }
      this.draw()
    }

    // a new text set on the element; the first one is drawn by connectedCallback
    attributeChangedCallback(_name: string, before: string | null) {
      if (before !== null && this.isConnected) this.draw()
    }

    // the element leaves the page: a script removed it, or <ClientRouter /> swapped the page out
    disconnectedCallback() {
      this.player?.destroy()
      this.player = undefined
    }

    async draw() {
      const before = this.player
      const caption = this.querySelector('figcaption')!
      try {
        const handle = await mount(this.querySelector<HTMLElement>('[data-scene]')!, this.dataset.text ?? '', {
          canvas: true,
          controls: false,
          // the same diagram written again: the reader stays on their step and view
          step: hasSteps(before) ? before.step : undefined,
          view: before?.view,
        })
        if (!isHandle(handle)) return // a later text took the scene first
        if (!this.isConnected) return handle.destroy() // the element went while the diagram was drawn
        this.player = handle
        handle.subscribe(() => this.show())
        this.show()
        caption.textContent = ''
      } catch (error) {
        // the diagram before it stays, with its handle and its toolbar
        caption.textContent = error instanceof Error ? error.message : String(error)
      }
    }

    // the toolbar, drawn from what the player says after each change
    show() {
      const shown = this.steps?.getSnapshot()
      const { back, play, next, count } = this.toolbar
      back.setAttribute('aria-disabled', String(!shown?.hasPrevious))
      next.setAttribute('aria-disabled', String(!shown?.hasNext))
      play.setAttribute('aria-disabled', String(!shown || shown.reducedMotion))
      play.textContent = shown?.playback === 'playing' ? 'Pause' : 'Play'
      count.textContent = shown ? `Step ${shown.step + 1} of ${shown.steps}` : ''
    }
  }

  customElements.define('diagram-player', DiagramPlayer)
</script>
```

`src/pages/index.astro`, in place of the template's:

```astro
---
import Diagram from '../components/Diagram.astro'

const signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`
---

<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Sign in</title>
  </head>
  <body>
    <Diagram text={signIn} />
  </body>
</html>
```

- **The frontmatter runs on the server, and the `<script>` in the browser.** So the text goes to the browser as
  `data-text`, and a custom element the script defines mounts it: Astro bundles the script once for the page, and
  each `<diagram-player>` runs it on its own markup and text.
- **A script that sets `data-text`** mounts the new text over the last.
- **`disconnectedCallback` lets the player go**, when a script removes the element and when `<ClientRouter />` swaps
  the page. With `transition:persist` the element moves, which draws it again from its first step.

`<tritone-diagram>` in a page of Astro:

```astro
---
const signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`
---

<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Sign in</title>
  </head>
  <body>
    <tritone-diagram>{signIn}</tritone-diagram>
    <script>
      import { defineElement } from 'tritone'

      defineElement() // <tritone-diagram>, in the browser only
    </script>
  </body>
</html>
```

`{signIn}` keeps the lines of the text, and Astro escapes it. A story written inside the element itself is read as
a template: a `{` or a `<` in it breaks it.

### Markdown in Astro

Astro 7 reads `.md` and `.mdx` with a processor of its own, which takes no plugin of markdown-it. A block tagged
`tritone` is drawn by `run()`, once Astro leaves its text as it is. In `astro.config.mjs`:

```js
// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
  integrations: [mdx()],
  markdown: {
    // a ```tritone block stays its text, for run() in the browser
    syntaxHighlight: { type: 'shiki', excludeLangs: ['tritone', 'math'] },
  },
});
```

`src/layouts/Markdown.astro`, the layout a page of Markdown names in its frontmatter,
`layout: ../layouts/Markdown.astro`:

```astro
---
const { frontmatter } = Astro.props
---

<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>{frontmatter.title}</title>
  </head>
  <body>
    <slot />
    <script>
      import { defineElement, run } from 'tritone'

      defineElement() // <tritone-diagram>
      run({ querySelector: 'pre:has(> code.language-tritone)' }) // each ```tritone block
    </script>
  </body>
</html>
```

And the page writes the text in a block tagged `tritone`:

````md
```tritone
story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie
```
````

- **With `excludeLangs`** the block is a `<pre><code class="language-tritone">` with its text whole, blank lines and
  all, which a reader with no script reads as it is.
- **In `.mdx`** the text of the element goes in as an expression: `export const signIn = …`, then
  `<tritone-diagram>{signIn}</tritone-diagram>`. A story written inside the element is read as Markdown, which joins
  its lines and turns `-->` into `–>`. `Diagram` works in MDX as in a page.
- **In `.md`**, `<tritone-diagram>` with the story on the lines right under its tag, and no blank line in it, is HTML
  of its own, and draws too.

## Markdown tools

A site of documentation draws a block tagged `tritone` in its pages, as [Markdown in Astro](#markdown-in-astro) does,
with the player's own controls. VitePress and Eleventy read Markdown with markdown-it, which takes the plugin
`tritone/markdown-it`; Docusaurus reads it with MDX, which takes a component of React.

### VitePress

```bash
mkdir my-docs
cd my-docs
npm init -y
npm add -D vitepress vue
npm add tritone
npx vitepress init
```

`vitepress init` asks its questions: answer `./docs`, the default theme with customization, TypeScript, and the
scripts, so that `npm run docs:dev` serves the site while you write and `npm run docs:build` builds it.

`docs/.vitepress/config.mts`, with the plugin, beside what `vitepress init` wrote:

```ts
import { defineConfig } from 'vitepress'
import tritone from 'tritone/markdown-it'

export default defineConfig({
  title: 'My docs',
  description: 'Pages with diagrams',
  markdown: {
    // a ```tritone block becomes <pre class="tritone">, its text escaped, which the theme turns into a diagram
    config: (md) => {
      md.use(tritone, { as: 'element' })
    },
  },
})
```

`docs/.vitepress/theme/index.ts`:

```ts
import { onContentUpdated, type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { defineComponent, h } from 'vue'
import type { Handle } from 'tritone'
import './style.css'

export default {
  extends: DefaultTheme,
  // the default layout, wrapped: once a page is in the DOM (it has hydrated, or the router changed it), every
  // ```tritone block of it is drawn, and the diagrams of the page the reader left are let go
  Layout: defineComponent(() => {
    const players = new Map<HTMLElement, Handle>()
    onContentUpdated(async () => {
      for (const [block, player] of players) {
        if (block.isConnected) continue
        player.destroy() // a player kept would keep the page it was on in memory
        players.delete(block)
      }
      const blocks = [...document.querySelectorAll<HTMLElement>('.tritone:not([data-processed])')]
      if (!blocks.length) return
      for (const block of blocks) block.dataset.processed = 'true'
      const { isHandle, mount } = await import('tritone') // fetched by the first page with a diagram
      for (const block of blocks) {
        const player = await mount(block, block.textContent!, { model: block.dataset.model }).catch((error: Error) => {
          block.textContent = error.message // what is wrong in the text, and on which line
        })
        if (isHandle(player)) players.set(block, player)
      }
    })
    return () => h(DefaultTheme.Layout)
  }),
} satisfies Theme
```

And at the end of `docs/.vitepress/theme/style.css`:

```css
/* .vp-doc styles the lists of a page's text: not the lists of a diagram */
.vp-doc .tritone :is(ul, ol) { margin: 0; padding: 0; list-style: none; }
.vp-doc .tritone li + li { margin-top: 0; }

/* the diagrams take the theme the reader chose on the site, which may not be the one of their system */
:root { --tritone-scheme: light; }
:root.dark { --tritone-scheme: dark; }
```

- **The theme draws in `onContentUpdated`**, which VitePress calls once a page is in the document: after the first
  page has hydrated, and after each page its router shows. `vitepress` exports it, and its own theme uses it. Code in
  `enhanceApp` or in a hook of the router runs before the first page hydrates, and Vue would then find a drawing in
  the HTML it hydrates.
- **The players of the page the reader left are let go.** `run()` draws the blocks too, but a player nobody lets go
  keeps the page it was on in memory: one more at each page the reader goes to.
- **Tritone is fetched by the first page with a diagram**: a page with none fetches nothing of it.
- **`.vp-doc` styles the lists of a page**, and the first rules keep them out of a diagram. The last two give the
  diagrams the theme the reader chose with the switch of the site.
- **Vue reads `{{` in a page, in a block tagged `tritone` too**: a text with `{{` in it goes in a container
  `::: v-pre`.
- With `{ host: … }` in place of `{ as: 'element' }`, the plugin writes each block as the iframe of a hosted Tritone,
  with no theme of its own: see [the Markdown plugin](embedding.md#2-markdown-plugin).

### Eleventy

```bash
mkdir my-site
cd my-site
npm init -y
npm pkg set type="module"
npm install @11ty/eleventy tritone
```

`eleventy.config.js`:

```js
import tritone from 'tritone/markdown-it'

export default function (eleventyConfig) {
  // a ```tritone block becomes <pre class="tritone">, its text escaped, which the layout's script turns into a diagram
  eleventyConfig.amendLibrary('md', (md) => md.use(tritone, { as: 'element' }))
  // --serve reloads the page on a change, so the layout's script runs again: an update in place would not run it
  eleventyConfig.setServerOptions({ domDiff: false })
}
```

`_includes/base.njk`, the layout, which draws the blocks with the one file of the CDN:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ title }}</title>
  </head>
  <body>
    <main>
      {{ content | safe }}
    </main>
    <script type="module">
      import { run } from 'https://cdn.jsdelivr.net/npm/tritone@0.8.0/dist/tritone.js'
      run()
    </script>
  </body>
</html>
```

And a page, `sign-in.md`, which names the layout:

````md
---
layout: base.njk
title: Sign in
---

# Sign in

How a session starts.

```tritone
story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie
```
````

`npx @11ty/eleventy` writes the site in `_site`, and `npx @11ty/eleventy --serve` serves it while you write.

- **The build writes the blocks**, with the plugin of the version npm installed, and **the page draws them**, with the
  file of the CDN: keep the two versions the same.
- **Eleventy reads a page of Markdown as Liquid first**: a `{{` or a `{%` in a block is Liquid's, unless
  `{% raw %}` and `{% endraw %}` stand around the block.
- **`domDiff: false`**: the server of `--serve` loads the page again on a change, which runs the script of the layout
  again. An update in place would leave the text of the block as it is.
- Each page is loaded whole, so there is nothing to let go.

### Docusaurus

```bash
npx create-docusaurus@latest my-docs classic --typescript -p npm
cd my-docs
npm install tritone
npm run swizzle @docusaurus/theme-classic CodeBlock -- --wrap --typescript
```

`src/components/Diagram.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react'
import type { Handle } from 'tritone'

// the player of a diagram, with its own controls. React renders the element empty, on the server too: Tritone is
// fetched in the browser, the first time a diagram is on screen, and draws into it
export default function Diagram({ text, model }: { text: string; model?: string }) {
  const element = useRef<HTMLDivElement>(null)
  const player = useRef<Handle>(undefined)
  const gone = useRef(false)
  const [mistake, setMistake] = useState('')

  useEffect(() => {
    const scene = element.current!
    import('tritone').then(({ isHandle, mount }) =>
      // a new text is drawn over the last one, where the reader was looking
      mount(scene, text, { model, view: player.current?.view }).then(
        (handle) => {
          if (!isHandle(handle)) return // a later mount took the element first
          if (gone.current) handle.destroy() // the component went before the mount resolved
          else player.current = handle
          setMistake('')
        },
        (error: Error) => setMistake(error.message), // the diagram before it stays
      ),
    )
  }, [text, model])

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      player.current?.destroy()
    }
  }, [])

  return (
    <figure>
      {/* the element Tritone fills: React renders nothing in it */}
      <div ref={element} />
      {mistake && <figcaption>{mistake}</figcaption>}
    </figure>
  )
}
```

`src/theme/CodeBlock/index.tsx`, the file the swizzle wrote, with the branch for a block tagged `tritone`:

```tsx
import type { ReactNode } from 'react'
import CodeBlock from '@theme-original/CodeBlock'
import type CodeBlockType from '@theme/CodeBlock'
import type { WrapperProps } from '@docusaurus/types'
import Diagram from '@site/src/components/Diagram'

type Props = WrapperProps<typeof CodeBlockType>

// a ```tritone block of a page is drawn as a diagram, in the model named after the tag (```tritone flat): every
// other block stays code
export default function CodeBlockWrapper(props: Props): ReactNode {
  if (props.className === 'language-tritone') return <Diagram text={String(props.children)} model={props.metastring} />
  return <CodeBlock {...props} />
}
```

And at the end of `src/css/custom.css`:

```css
/* .markdown spaces the items of a page's lists: not those of a diagram */
.markdown .tritone-story li + li {
  margin-top: 0;
}

/* the diagrams take the theme the reader chose on the site, which may not be the one of their system */
:root[data-theme='light'] { --tritone-scheme: light; }
:root[data-theme='dark'] { --tritone-scheme: dark; }
```

A page, in `.md` or `.mdx`, then writes the block as any other, ` ```tritone `, or ` ```tritone flat ` for a map or
a chart. A page in `.mdx` may also use the component itself:

```mdx
import Diagram from '@site/src/components/Diagram'

<Diagram text={`story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`} />
```

- **MDX takes no plugin of markdown-it.** The swizzled `CodeBlock` hands a block tagged `tritone` to `Diagram`, with
  the word after the tag as its model, and leaves every other block code. `npm start` serves the site while you
  write: start it again after a swizzle.
- **React renders `Diagram` empty**, on the server too: the page Docusaurus builds holds no drawing, Tritone is
  fetched by the first page with a diagram, and `Diagram` lets its player go when the router takes the page away.
- **MDX reads the text inside a tag as Markdown and JSX**, which would break a story: give it as a template literal,
  `{`…`}`. A `` ` `` or a `${` in the text needs a `\` before it. MDX takes the spaces off the start of each line,
  which a story and a trail do without.
- **Infima spaces the items of the lists of a page**, and the first rule keeps them out of a diagram. The last two
  give the diagrams the theme the reader chose with the switch of the site.

`<tritone-diagram>` in an `.mdx` page draws too, with its text as a template literal, once a client module defines
it. In `docusaurus.config.ts`, `clientModules: ['./src/clientModules/tritone.ts'],` and that module:

```ts
// runs in the browser only, once React has drawn a page: the first load and every route change after it.
// An element defined sooner would draw its player into the HTML React is about to hydrate.
export function onRouteDidUpdate() {
  if (document.querySelector('tritone-diagram')) import('tritone').then(({ defineElement }) => defineElement())
}
```

Defined at the top of the module instead, the element would draw into the HTML React then hydrates, which React
refuses. And an element the router takes away keeps its player, and the page it was on, in memory: `Diagram` lets
its player go.

## A server

`render` and `tritone/server` need no browser: a server draws the picture, the
[Markdown image](embedding.md#3-markdown-image) that plays with no script.

### A picture when a site is built

`build.mjs`, run with `node build.mjs`:

```js
import { writeFile } from 'node:fs/promises'
import { render } from 'tritone'

const text = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`

// every step in a loop, then the second step alone, still (steps count from 0)
await writeFile('sign-in.svg', (await render(text)).svg)
await writeFile('sign-in-step-2.svg', (await render(text, { step: 1 })).svg)
```

`sign-in.svg` plays every step and starts again, and `sign-in-step-2.svg` is the second step alone, still.

A pack of icons is JSON, which Node and Deno import with `with { type: 'json' }`:

```js
import { writeFile } from 'node:fs/promises'
import { registerIcons, render } from 'tritone'
import tech from 'tritone/icons/tech' with { type: 'json' }

registerIcons(tech)

const text = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users] icon postgres
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`

await writeFile('sign-in-icons.svg', (await render(text)).svg)
```

Without it, Node refuses the import, and a loader that imports so draws no icon and says nothing.

### The image and the store

`handleSvg` answers `GET /svg/<source>.svg` with the picture, and `handleStore` keeps
[sealed diagrams](embedding.md#a-diagram-kept-sealed) under `/s/<name>`. Each reads the last part of the path, so any
prefix works. One function routes both, and each runtime serves it:

```ts Bun
import { handleStore, handleSvg, type Store } from 'tritone/server'

// shortcut: kept in memory, so lost on a restart; a folder or a bucket keeps them
const kept = new Map<string, Uint8Array<ArrayBuffer>>()
const store: Store = {
  get: async (name) => kept.get(name),
  put: async (name, bytes) => void kept.set(name, bytes),
}

Bun.serve({
  port: 3000,
  routes: {
    '/svg/:source': (request) => handleSvg(request, store),
    '/s/:name': (request) => handleStore(request, store),
  },
})
```

```ts Deno
import { handleStore, handleSvg, type Store } from 'npm:tritone/server'

// shortcut: kept in memory, so lost on a restart; a folder or a bucket keeps them
const kept = new Map<string, Uint8Array<ArrayBuffer>>()
const store: Store = {
  get: async (name) => kept.get(name),
  put: async (name, bytes) => void kept.set(name, bytes),
}

Deno.serve({ port: 3000 }, (request) => {
  const { pathname } = new URL(request.url)
  if (pathname.startsWith('/svg/')) return handleSvg(request, store)
  if (pathname.startsWith('/s/')) return handleStore(request, store)
  return new Response('Not found', { status: 404 })
})
```

```js Node
import { serve } from 'srvx'
import { handleStore, handleSvg } from 'tritone/server'

// shortcut: kept in memory, so lost on a restart; a folder or a bucket keeps them
const kept = new Map()
const store = {
  get: async (name) => kept.get(name),
  put: async (name, bytes) => void kept.set(name, bytes),
}

serve({
  port: 3000,
  fetch(request) {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/svg/')) return handleSvg(request, store)
    if (pathname.startsWith('/s/')) return handleStore(request, store)
    return new Response('Not found', { status: 404 })
  },
})
```

```ts Cloudflare
import { handleStore, handleSvg, type Store } from 'tritone/server'

export default {
  async fetch(request, env): Promise<Response> {
    // the sealed diagrams, in the KV namespace bound as DIAGRAMS
    const store: Store = {
      get: async (name) => {
        const bytes = await env.DIAGRAMS.get(name, 'arrayBuffer')
        return bytes ? new Uint8Array(bytes) : undefined
      },
      put: (name, bytes) => env.DIAGRAMS.put(name, bytes),
    }
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/svg/')) return handleSvg(request, store)
    if (pathname.startsWith('/s/')) return handleStore(request, store)
    return new Response('Not found', { status: 404 })
  },
} satisfies ExportedHandler<Env>
```

- **Run it**: as `index.ts` with `bun index.ts`, as `server.ts` with `deno run --allow-net server.ts`, as
  `server.mjs` with `node server.mjs` once `npm install srvx`, and as `src/index.ts` of a worker with
  `npx wrangler dev`.
- **Node** has no `Request` in its own server: srvx hands the standard one to the same function, as
  `@hono/node-server` does in a project of Hono.
- **Deno 2.9** installs no version published less than a day ago, by default: on the day a version of Tritone comes
  out, run with `--minimum-dependency-age=0` for it.
- **A worker** binds a namespace of KV, `"kv_namespaces": [{ "binding": "DIAGRAMS" }]` in `wrangler.jsonc`, then
  `npx wrangler types`. A worker keeps nothing in memory from one request to the next, and a diagram kept may take a
  minute to be seen everywhere.

The store gives a promise from `get`: of the bytes, or of `undefined` for a name it has not got. A `null` is a store
that did not answer, and the picture says so: KV gives `null` for a key it has not got, which the worker turns into
`undefined`. A `Map` is a shortcut, lost at a restart and not shared between instances. A folder keeps the diagrams
on one machine, `store.mjs`, which a server imports in place of its `Map`:

```js
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'

// a file a diagram, in ./kept; Tritone checks a name is 16 characters of A-Z a-z 0-9 _ - before it asks
await mkdir('kept', { recursive: true })

export const store = {
  get: (name) => readFile(`kept/${name}`).catch((error) => {
    if (error.code !== 'ENOENT') throw error
  }),
  // written whole, then renamed: a crash never leaves half a diagram under its name
  put: async (name, bytes) => {
    await writeFile(`kept/${name}.part`, bytes)
    await rename(`kept/${name}.part`, `kept/${name}`)
  },
}
```

Anyone may keep a diagram: `handleStore` keeps what a request sends, up to 64 kB, and deletes nothing. A server open
to everyone needs a limit of its own.

### In Next.js and Hono

In Next.js, a route handler each, and the store in a module of its own, `store.ts`:

```ts
import type { Store } from 'tritone/server'

// shortcut: kept in the memory of one server, so lost on a restart and not shared between instances; a bucket keeps them
const kept = new Map<string, Uint8Array<ArrayBuffer>>()

export const store: Store = {
  get: async (name) => kept.get(name),
  put: async (name, bytes) => void kept.set(name, bytes),
}
```

`app/svg/[source]/route.ts`:

```ts
import { handleSvg } from 'tritone/server'
import { store } from '@/store'

export function GET(request: Request) {
  return handleSvg(request, store)
}
```

`app/s/[name]/route.ts`:

```ts
import { handleStore } from 'tritone/server'
import { store } from '@/store'

export function GET(request: Request) {
  return handleStore(request, store)
}

export function PUT(request: Request) {
  return handleStore(request, store)
}
```

`export { handleSvg as GET }` would hand `handleSvg` the context of Next.js as its store: write the function.

In Hono, `src/app.ts`, which the template's `src/index.ts` imports and serves in place of the app it makes:

```ts
import { Hono } from 'hono'
import { handleStore, handleSvg, type Store } from 'tritone/server'

// shortcut: kept in memory, so lost on a restart; a folder or a bucket keeps them
const kept = new Map<string, Uint8Array<ArrayBuffer>>()
const store: Store = {
  get: async (name) => kept.get(name),
  put: async (name, bytes) => void kept.set(name, bytes),
}

const app = new Hono()

app.get('/svg/:source', (c) => handleSvg(c.req.raw, store))
app.all('/s/:name', (c) => handleStore(c.req.raw, store))

export default app
```

`app.all` lets `handleStore` answer a method it does not take, with its own word.

## Versions

| Recipe | Checked with |
| --- | --- |
| [Plain JavaScript](#plain-javascript) | Vite 8.4.5, from create-vite 9.4.2; the CDN file, and a copy of it served by a server of its own |
| [React](#react) | React 19.3.1, Vite 8.4.5 and TypeScript 7.1.2, from create-vite 9.4.2 |
| [Next.js](#nextjs) | Next.js 16.5.3 and React 19.3.1, from create-next-app 16.5.3 |
| [Vue](#vue) | Vue 3.5.48 and Vite 8.4.5, from create-vue 3.20261210.1 |
| [Nuxt](#nuxt) | Nuxt 4.7.1 and Vue 3.5.48, from create-nuxt 4.2.0 |
| [Svelte](#svelte) | Svelte 5.63.0 and Vite 8.4.5, from create-vite 9.4.2 |
| [SvelteKit](#sveltekit) | SvelteKit 3.5.3 and Svelte 5.63.0, from sv 1.12.0, with adapter-auto 8.0.1 and adapter-node 6.0.7 |
| [Angular](#angular) | Angular 22.3.4, from Angular CLI 22.3.2, with and without rendering on the server |
| [Astro](#astro) | Astro 7.5.2 and @astrojs/mdx 8.2.0, from create-astro 5.3.3 |
| [Markdown tools](#markdown-tools) | VitePress 1.6.4, with Vite 5.4.21 and Vue 3.5.48; Eleventy 3.1.8, with markdown-it 14.3.4; Docusaurus 3.10.2, from create-docusaurus 3.10.2, with React 19.3.1 and MDX 3.1.1 |
| [A server](#a-server) | Node 24.22.1, Bun 1.3.9, Deno 2.9.9, Wrangler 4.176.2, srvx 1.0.11, Next.js 16.5.3, Hono 5.0.4 with @hono/node-server 2.1.13 |

Each with Tritone 0.8.0, Node 24.22.1 and npm 11.19.1: the pages in a headless Chrome 159, the servers with `curl`.
