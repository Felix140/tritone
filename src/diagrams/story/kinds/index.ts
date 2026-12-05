import type { Kind } from '../types'
import { people } from './people'
import { places } from './places'
import { rules } from './rules'
import { box } from './shapes'
import { software } from './software'
import { things } from './things'

// every kind, family by family as docs/README.md lists them: a family is a file of this folder
const kinds: Record<string, Kind> = { ...software, ...people, ...places, ...things, ...rules }

// what a writer may call a kind, for the names that come first to mind: a name that is in neither list is the plinth
// of the icon of that name, where the page has one, or a service
const aliases: Record<string, string> = Object.fromEntries(
  Object.entries({
    service: 'api app',
    laptop: 'client computer desktop',
    browser: 'page site website frontend ui',
    phone: 'mobile smartphone tablet device',
    database: 'db',
    storage: 'bucket disk files',
    gateway: 'proxy ingress',
    balancer: 'loadbalancer lb',
    router: 'switch modem',
    firewall: 'waf',
    fleet: 'servers cluster farm pool replicas',
    function: 'lambda serverless',
    stream: 'topic events broker pubsub pipeline',
    cloud: 'cdn internet network web',
    ai: 'model llm agent robot bot',
    chip: 'gpu cpu processor hardware',
    lock: 'auth key vault secret',
    user: 'person customer',
    team: 'group people',
    crowd: 'users customers audience visitors clients traffic',
    company: 'building office business org',
    bank: 'institution government fund investor',
    store: 'shop market merchant',
    factory: 'plant manufacturer',
    home: 'house household',
    money: 'cash coin funds capital payment',
    document: 'file contract report invoice clause form',
    mail: 'email message letter notification',
    package: 'box parcel product goods',
    truck: 'delivery shipping transport',
    clock: 'timer schedule cron deadline',
    chart: 'metrics analytics dashboard',
    book: 'law rules policy manual handbook guide chapter',
    check: 'approval signature decision task done',
    flag: 'goal milestone target objective',
    warning: 'risk alert penalty exception danger',
  }).flatMap(([kind, names]) => names.split(' ').map((name) => [name, kind])),
)

/**
 * What an actor stands on whose kind is the name of an icon: a low plinth, a little wider than a cube, in the colour
 * of a `service`. The renderer stands the card of the icon on it, 0.3 up: its `top` is that of the card.
 */
export const PLINTH: Kind = { tone: 'sky', top: 1.25, draw: (u, v) => box(u, v, 1.3, 1.3, 0.3) }

/** Adds an actor kind, or replaces one of the same name. */
export function registerKind(name: string, kind: Kind) {
  kinds[name] = kind
}

/** Whether a name is that of a kind, or another name of one: a name that is neither may be that of an icon. */
export const isKind = (name: string) => Object.hasOwn(kinds, name) || Object.hasOwn(aliases, name)

/**
 * The kind to draw for a name: itself, what it is an alias of, the plinth of the icon of that name when the page has
 * one, or `service` when nobody registered either.
 */
export const kindOf = (name: string, icons?: Map<string, unknown>): Kind =>
  isKind(name) ? (kinds[name] ?? kinds[aliases[name]]) : icons?.has(name) ? PLINTH : kinds.service
