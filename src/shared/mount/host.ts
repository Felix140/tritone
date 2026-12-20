/** The attributes a player writes on its element, for the keyboard and a screen reader. */
const WRITTEN = ['role', 'aria-label', 'tabindex']

type Claim = {
  /** What its listeners, frames, timers and observers live on. */
  life: AbortController
  /** The class of its type, which its styles hang on. */
  name: string
  /**
   * What the page had on the element before a player first took it: its classes of the library's namespace, as
   * `tritone-motion`, with which it asks for Motion, whether it had a class attribute at all, and the attributes a
   * player writes. Kept until one lets it go.
   */
  page: { classes: string[]; classed: boolean; attributes: (string | null)[] }
}
const claims = new WeakMap<HTMLElement, Claim>()

/** What a player leaves on the element as it goes: the class of its type, and the attributes it wrote, the page's again. */
function leave(host: HTMLElement, { name, page }: Claim) {
  host.classList.remove(name)
  WRITTEN.forEach((attribute, i) => {
    const value = page.attributes[i]
    if (value === null) host.removeAttribute(attribute)
    else host.setAttribute(attribute, value)
  })
}

/**
 * Takes `host` for one mounted diagram: adds the class its styles hang on and returns the signal its listeners,
 * frames, timers and observers live on. Whatever was mounted there before loses all of them, as it does when it lets
 * the element go (see `release`), and, when it was another type of diagram, its class and the attributes its player
 * had set on the host, which are the page's again. What a reader chose, a class of the element, stays for the next.
 */
export function claim(host: HTMLElement, name: string): AbortSignal {
  const before = claims.get(host)
  before?.life.abort()
  if (before && before.name !== name) leave(host, before)
  const life = new AbortController()
  const page = before?.page ?? {
    classes: [...host.classList].filter((name) => name.startsWith('tritone-')),
    classed: host.hasAttribute('class'),
    attributes: WRITTEN.map((attribute) => host.getAttribute(attribute)),
  }
  claims.set(host, { life, name, page })
  host.classList.add(name)
  return life.signal
}

/**
 * Lets `host` go, when `signal` is still the life of what holds it: everything of the player ends, as when a later
 * mount takes the element, and the element is as the page had it, with no child, the classes of the library's
 * namespace it had and no other (a reader's choice goes with the player), and its own attributes, with no class
 * attribute where it had none. Nothing once a later mount took the element, or once it was let go.
 */
export function release(host: HTMLElement, signal: AbortSignal) {
  const held = claims.get(host)
  if (held?.life.signal !== signal) return
  held.life.abort()
  claims.delete(host)
  leave(host, held)
  host.replaceChildren()
  host.classList.remove(...[...host.classList].filter((name) => name.startsWith('tritone-')))
  host.classList.add(...held.page.classes)
  // the classes taken away leave an empty attribute, which the page never wrote
  if (!held.page.classed && !host.classList.length) host.removeAttribute('class')
}

/**
 * The handle a player gives its page: `handle` as the player wrote it, with `destroy`, which lets the element go
 * (see `release`). Every command of it does nothing once `signal` is aborted, by a later mount in the element or by
 * `destroy`, so a handle a page kept cannot move the diagram that took its place, take the keyboard or tell of a
 * move. What it says, as `view`, it still says.
 */
export function handOver<T extends object>(host: HTMLElement, signal: AbortSignal, handle: T): T & { destroy(): void } {
  for (const [key, { value }] of Object.entries(Object.getOwnPropertyDescriptors(handle)))
    if (typeof value === 'function')
      Object.assign(handle, { [key]: (...args: unknown[]) => (signal.aborted ? undefined : value(...args)) })
  return Object.assign(handle, { destroy: () => release(host, signal) })
}
