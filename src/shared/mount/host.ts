const claims = new WeakMap<HTMLElement, { life: AbortController; name: string }>()

/**
 * Takes `host` for one mounted diagram: adds the class its styles hang on and returns the signal its listeners
 * live on. Whatever was mounted there before loses its listeners and, when it was another type of diagram, its
 * class and the attributes its player had set on the host.
 */
export function claim(host: HTMLElement, name: string): AbortSignal {
  const before = claims.get(host)
  before?.life.abort()
  if (before && before.name !== name) {
    host.classList.remove(before.name)
    for (const attribute of ['role', 'aria-label', 'tabindex']) host.removeAttribute(attribute)
  }
  const life = new AbortController()
  claims.set(host, { life, name })
  host.classList.add(name)
  return life.signal
}
