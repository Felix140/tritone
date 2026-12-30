# Icons

Tritone comes with a kit of open icons: general signs, the marks of technologies and the objects of Kubernetes, in
three packs a page registers by name. A story, a trail or a Mermaid text then names them, as `icon postgres`.

[Icon packs](plugins.md#icon-packs) says what a pack is and how a page registers one. The kit is three of them, each
a choice from an open set, built from a pinned version of it with its licence. This page lists every name.

## Registering the kit

Each pack is an entry of the package. A page registers the ones it wants, each behind a loader, so that a pack is
fetched the first time a text names one of its icons:

```ts
import tritone from 'tritone'

const general = () => import('tritone/icons/general')
const tech = () => import('tritone/icons/tech')
const k8s = () => import('tritone/icons/k8s')

tritone.registerIcons({ prefix: 'lucide', loader: general })
tritone.registerIcons({ prefix: 'logos', loader: tech })
tritone.registerIcons({ prefix: 'k8s', loader: k8s })
```

After that, a story writes `db(database)[Orders DB] icon postgres`, or `fn(pod)[Resizer]` for an actor that is the
icon, and a Mermaid text `service db(logos:postgresql)[Orders DB]`. [Icons](language.md#icons) in stories and
[icons](graph.md#icons) in graph views say how each is drawn.

| Pack | Holds | Prefix | Weight |
| --- | --- | --- | --- |
| `tritone/icons/general` | 225 general signs, drawn in lines | `lucide` | 12.7 kB |
| `tritone/icons/tech` | 99 marks of technologies, in their own colours | `logos` | 61.8 kB |
| `tritone/icons/k8s` | The 38 objects of Kubernetes | `k8s` | 10.6 kB |

- **Nothing registers a pack by itself.** `tritone` weighs the same for a page that registers none. The
  [live editor](https://tritonejs.com/docs/hosting.html), its image endpoint and the page an iframe shows register
  all three, and so does the site while it is built: a text that names an icon is drawn with it there, in a story
  and in a graph view. The editor serves each pack as a file beside its pages, with the notices of their licences,
  and fetches it the first time a text names something that may be in it. The
  [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) registers all three as well: its page may fetch no
  pack, so the icons a story names come to it with the answer of the tool. The extension registers none: there a
  diagram with icons is drawn as one with none. The weights are those of
  [what a page loads](api.md#what-a-page-loads): minified and compressed.
- **A bare name is looked for in each pack in turn**, in the order they were registered, and every pack before the
  one that has it is fetched on the way. Register first the pack a page names most, or write `k8s:pod`, which asks
  one pack only.
- **The prefix is the set's.** Each pack keeps the prefix of the set it is chosen from, so a text written for
  Mermaid with that set, `logos:postgresql` or `lucide:user`, draws the same icon with the kit. The one difference
  is a wordmark, as a word set in a square reads less well than a symbol: where the set has the symbol of a brand
  beside its wordmark, and calls the wordmark by the name a writer reaches for, the kit gives that name to the
  symbol. `logos:docker` is Docker's whale here, and its wordmark in the whole set. Six brands have no symbol in the
  set, and the kit takes their wordmark as it is: `aws`, `express`, `go`, `php`, `rails` and `stripe`.
- **Names hold.** A name is lower case letters, digits and hyphens, and is in one pack only, so a bare name draws
  the same icon whatever else a page registered. Beside the name of an icon in its set come the other names a
  writer reaches for: those of [Eraser's list](https://docs.eraser.io/icons), `postgres` for `postgresql` and
  `k8s-svc` for `service`, and the older names the set keeps for its icons, as `home` for `house`. A name, once in
  the kit, stays there: a diagram somebody pasted elsewhere names it.
- **What `architecture-beta` names.** Its five names of its own, `cloud`, `database`, `disk`, `internet` and
  `server`, are signs of `general`: a text written for Mermaid gets its icons once that pack is registered.
- **What a body may hold.** The script that builds the kit takes an icon only if its markup is tags of a short
  list of elements and attributes and nothing else: no script, no `foreignObject`, no image, no link, an address
  only to a part of the same icon, and at most 16,000 characters. A pack a page registers itself is still its own
  code: see [what a pack is trusted with](plugins.md#icon-packs).

## General signs

```text
story Twelve general signs
subtitle The kind of each actor is the name of a sign of the pack.

deal(handshake)[handshake]
print(printer)[printer]
list(clipboard)[clipboard]
purse(wallet)[wallet]
wait(hourglass)[hourglass]
safe(shield-check)[shield-check]
way(compass)[compass]
prize(trophy)[trophy]
launch(rocket)[rocket]
bulb(lightbulb)[lightbulb]
call(megaphone)[megaphone]
hook(webhook)[webhook]

step The general pack
  say Each actor stands on the card of the sign its kind names.
```

<p><img src="assets/icons-general.svg" alt="The story above, drawn with the pack: twelve actors, each on the card of its sign"></p>

The signs are people, devices, files, money, trade, time, security, places, states, arrows, systems, messages,
software, transport, rules, work, networks, energy and industry, and health, in that order below. They are drawn in
lines, in `currentColor`: a sign takes the ink of the theme, and the colour of the words it stands before. An actor
drawn [flat](language.md#the-flat-view) keeps the shape of its kind, but every kind has a sign here, for what takes
an icon and no kind, as the title of a zone or a node of Mermaid text:

| Kind | Sign | Kind | Sign | Kind | Sign |
| --- | --- | --- | --- | --- | --- |
| `service` | `box` | `ai` | `bot` | `factory` | `factory` |
| `server` | `server` | `chip` | `cpu` | `home` | `house` |
| `fleet` | `boxes` | `lock` | `lock` | `money` | `banknote` |
| `function` | `zap` | `laptop` | `laptop` | `document` | `file-text` |
| `container` | `container` | `phone` | `smartphone` | `mail` | `mail` |
| `database` | `database` | `browser` | `monitor` | `package` | `package` |
| `cache` | `database-zap` | `router` | `router` | `truck` | `truck` |
| `queue` | `layers` | `user` | `user` | `clock` | `clock` |
| `stream` | `activity` | `team` | `users` | `chart` | `chart-column` |
| `storage` | `hard-drive` | `crowd` | `users` | `book` | `book` |
| `gateway` | `waypoints` | `company` | `building-complex` | `check` | `circle-check` |
| `balancer` | `split` | `bank` | `landmark` | `flag` | `flag` |
| `firewall` | `shield` | `store` | `store` | `warning` | `triangle-exclamation-point` |
| `cloud` | `cloud` | | | | |

Every icon of the pack, drawn as a story draws it, then every name with the other names it answers to, in the order of its list:

<!-- general -->
<p><img src="assets/icons-general-all.svg" alt="Every icon of general, each with its name"></p>

| Name | Other names |
| --- | --- |
| `user` | |
| `users` | |
| `user-plus` | |
| `user-check` | |
| `user-x` | |
| `user-cog` | |
| `user-lock` | |
| `circle-user` | `user-circle` |
| `contact` | |
| `id-card` | |
| `person-standing` | |
| `handshake` | |
| `laptop` | |
| `monitor` | |
| `smartphone` | |
| `tablet` | |
| `printer` | |
| `keyboard` | |
| `cpu` | |
| `microchip` | |
| `memory-stick` | |
| `hard-drive` | `disk` |
| `server` | |
| `router` | |
| `wifi` | |
| `qr-code` | |
| `scan-barcode` | |
| `file` | |
| `file-text` | |
| `file-code` | |
| `file-check` | |
| `file-lock` | |
| `file-search` | |
| `files` | |
| `folder` | |
| `folder-open` | |
| `archive` | |
| `clipboard` | |
| `clipboard-check` | |
| `book` | |
| `book-open` | |
| `banknote` | |
| `coins` | |
| `credit-card` | |
| `wallet` | |
| `piggy-bank` | |
| `receipt` | |
| `dollar-sign` | |
| `landmark` | |
| `hand-coins` | |
| `tag` | |
| `shopping-cart` | |
| `shopping-bag` | |
| `store` | |
| `package` | |
| `package-check` | |
| `truck` | |
| `warehouse` | |
| `factory` | |
| `gift` | |
| `clock` | |
| `alarm-clock` | |
| `timer` | |
| `hourglass` | |
| `calendar` | |
| `calendar-check` | |
| `calendar-clock` | |
| `rotate-ccw-clock` | `history` |
| `refresh-cw` | |
| `lock` | |
| `lock-open` | `unlock` |
| `key` | |
| `key-round` | |
| `shield` | |
| `shield-check` | |
| `shield-exclamation-point` | `shield-alert` |
| `fingerprint-pattern` | `fingerprint` |
| `scan-face` | |
| `eye` | |
| `eye-off` | |
| `badge-check` | `verified` |
| `vault` | |
| `ban` | |
| `house` | `home` |
| `building` | |
| `building-complex` | `building-2` |
| `hotel` | |
| `school` | |
| `hospital` | |
| `map` | |
| `map-pin` | |
| `compass` | |
| `globe` | `internet` |
| `earth` | `globe-2` |
| `check` | |
| `circle-check` | `check-circle-2` |
| `circle-x` | `x-circle` |
| `circle-exclamation-point` | `alert-circle`, `circle-alert` |
| `triangle-exclamation-point` | `alert-triangle`, `triangle-alert` |
| `info` | |
| `circle-question-mark` | `circle-help`, `help-circle` |
| `x` | |
| `plus` | |
| `minus` | |
| `thumbs-up` | |
| `thumbs-down` | |
| `star` | |
| `heart` | |
| `flag` | |
| `award` | |
| `trophy` | |
| `bell` | |
| `zap` | |
| `flame` | |
| `sparkles` | `stars` |
| `arrow-right` | |
| `arrow-left` | |
| `arrow-up` | |
| `arrow-down` | |
| `arrow-right-left` | |
| `arrow-up-down` | |
| `arrow-up-right` | |
| `rotate-cw` | |
| `chevron-right` | |
| `send` | |
| `download` | |
| `upload` | |
| `log-in` | |
| `log-out` | |
| `external-link` | |
| `merge` | |
| `split` | |
| `cloud` | |
| `cloud-upload` | `upload-cloud` |
| `cloud-download` | `download-cloud` |
| `database` | |
| `database-zap` | |
| `network` | |
| `container` | |
| `boxes` | |
| `box` | |
| `layers` | |
| `workflow` | |
| `waypoints` | |
| `webhook` | |
| `mail` | |
| `inbox` | |
| `message-square` | |
| `message-circle` | |
| `phone` | |
| `phone-call` | |
| `megaphone` | |
| `at-sign` | |
| `bot` | |
| `brain` | |
| `code` | |
| `terminal` | |
| `braces` | `curly-braces` |
| `bug` | |
| `git-branch` | |
| `git-pull-request` | |
| `git-merge` | |
| `cog` | |
| `settings` | |
| `wrench` | |
| `puzzle` | |
| `blocks` | |
| `component` | |
| `list-checks` | |
| `gauge` | |
| `activity` | |
| `chart-column` | |
| `chart-line` | |
| `chart-pie` | |
| `trending-up` | |
| `table` | |
| `funnel` | |
| `search` | |
| `link` | |
| `trash` | `trash-2` |
| `car` | |
| `bus` | |
| `plane` | |
| `ship` | |
| `rocket` | |
| `forklift` | |
| `scale` | |
| `gavel` | |
| `stamp` | |
| `signature` | |
| `lightbulb` | |
| `target` | |
| `crown` | |
| `graduation-cap` | |
| `briefcase` | |
| `ethernet-port` | |
| `cable` | |
| `radio-tower` | |
| `antenna` | |
| `satellite-dish` | |
| `signal` | |
| `globe-lock` | |
| `cctv` | |
| `camera` | |
| `video` | |
| `tv` | |
| `radio` | |
| `mic` | |
| `headset` | |
| `atom` | |
| `radiation` | |
| `thermometer` | |
| `droplets` | |
| `wind` | |
| `fan` | |
| `utility-pole` | |
| `plug-zap` | `plug-zap-2` |
| `power` | |
| `circuit-board` | |
| `siren` | |
| `hard-hat` | |
| `stethoscope` | |
| `heart-pulse` | |
| `bed` | |
| `ambulance` | |
<!-- /general -->

## Technologies

```text
story Twelve technologies
subtitle The kind of each actor is the name of a mark of the pack.

web(react)[react]
api(node)[node]
db(postgres)[postgres]
cache(redis)[redis]
events(kafka)[kafka]
docs(mongodb)[mongodb]
image(docker)[docker]
cluster(kubernetes)[kubernetes]
code(github)[github]
pay(stripe)[stripe]
host(aws)[aws]
model(openai)[openai]

step The tech pack
  web -> api: GET /orders
  api -> db: SELECT
  say A mark keeps its colours, on a card light in both themes.
```

<p><img src="assets/icons-tech.svg" alt="The story above, drawn with the pack: twelve actors, each on the card of its mark"></p>

The marks are of clouds and hosts, data, queues, languages, frameworks, the tools that build, ship and watch
software, identity, the tools a team works with, models, services and companies, in that order below. A mark is
drawn in its owner's colours, made to be seen on white: on a badge, a card or before a title it stands on a plate
that is light in both themes. A mark is its owner's trademark, whatever the licence of the file that draws it: the
kit hands it out to name what it stands for, as a diagram does.

Every icon of the pack, drawn as a story draws it, then every name with the other names it answers to, in the order of its list:

<!-- tech -->
<p><img src="assets/icons-tech-all.svg" alt="Every icon of tech, each with its name"></p>

| Name | Other names |
| --- | --- |
| `aws` | |
| `google-cloud` | `gcp` |
| `microsoft-azure` | `azure` |
| `cloudflare-icon` | `cloudflare` |
| `vercel-icon` | `vercel` |
| `netlify-icon` | `netlify` |
| `heroku-icon` | `heroku` |
| `digital-ocean-icon` | `digitalocean` |
| `firebase-icon` | `firebase` |
| `supabase-icon` | `supabase` |
| `postgresql` | `postgres` |
| `mysql-icon` | `mysql` |
| `mongodb-icon` | `mongodb`, `mongo` |
| `redis` | |
| `mariadb-icon` | `mariadb` |
| `elasticsearch` | |
| `couchbase` | |
| `snowflake-icon` | `snowflake` |
| `prisma` | |
| `databricks-icon` | `databricks` |
| `kafka-icon` | `kafka` |
| `rabbitmq-icon` | `rabbitmq` |
| `nats-icon` | `nats` |
| `javascript` | `js` |
| `typescript-icon` | `typescript`, `ts` |
| `python` | |
| `go` | `golang` |
| `rust` | |
| `java` | |
| `kotlin-icon` | `kotlin` |
| `swift` | |
| `c-sharp` | `csharp` |
| `c-plusplus` | `cpp`, `c-plus-plus` |
| `php` | |
| `nodejs-icon` | `node`, `nodejs` |
| `deno` | |
| `html-5` | `html`, `html5` |
| `css` | `css3`, `css-3` |
| `graphql` | |
| `webassembly` | `wasm` |
| `react` | |
| `vue` | |
| `angular-icon` | `angular` |
| `svelte-icon` | `svelte` |
| `nextjs-icon` | `next`, `nextjs` |
| `nuxt-icon` | `nuxt` |
| `django-icon` | `django` |
| `fastapi-icon` | `fastapi` |
| `rails` | `ruby-on-rails` |
| `spring-icon` | `spring` |
| `laravel` | |
| `express` | |
| `flutter-icon` | `flutter` |
| `tailwindcss-icon` | `tailwind`, `tailwindcss`, `tailwind-css` |
| `webpack` | |
| `docker-icon` | `docker` |
| `kubernetes` | `k8s`, `k8s-kubernetes` |
| `terraform-icon` | `terraform` |
| `ansible` | |
| `git-icon` | `git` |
| `github-icon` | `github` |
| `gitlab-icon` | `gitlab` |
| `bitbucket` | |
| `github-actions` | |
| `circleci` | `circle-ci` |
| `nginx` | |
| `prometheus` | |
| `grafana` | |
| `datadog-icon` | `datadog` |
| `kibana` | |
| `sentry-icon` | `sentry` |
| `opentelemetry-icon` | `opentelemetry`, `otel` |
| `vault-icon` | `hashicorp-vault` |
| `auth0-icon` | `auth0` |
| `okta-icon` | `okta` |
| `ubuntu` | |
| `npm-icon` | `npm` |
| `visual-studio-code` | `vscode`, `vs-code` |
| `figma` | |
| `jira` | |
| `slack-icon` | `slack` |
| `notion-icon` | `notion` |
| `linear-icon` | `linear` |
| `openai-icon` | `openai` |
| `anthropic-icon` | `anthropic` |
| `claude-icon` | `claude` |
| `pytorch-icon` | `pytorch` |
| `tensorflow` | |
| `langchain-icon` | `langchain` |
| `stripe` | |
| `paypal` | |
| `twilio-icon` | `twilio` |
| `sendgrid-icon` | `sendgrid` |
| `shopify` | |
| `google-icon` | `google` |
| `apple` | |
| `microsoft-icon` | `microsoft` |
| `android-icon` | `android` |
| `chrome` | |
<!-- /tech -->

## Kubernetes

```text
story Twelve objects of Kubernetes
subtitle The kind of each actor is the name of an object of the pack.

edge(k8s-ing)[k8s-ing]
svc(k8s-svc)[k8s-svc]
deploy(deployment)[deployment]
pod(pod)[pod]
copies(replicaset)[replicaset]
config(configmap)[configmap]
keys(k8s-secret)[k8s-secret]
claim(k8s-pvc)[k8s-pvc]
state(statefulset)[statefulset]
nightly(cronjob)[cronjob]
space(namespace)[namespace]
host(worker-node)[worker-node]

step The k8s pack
  edge -> svc: route
  svc -> pod: forward
  say An object has the name of its set, and the one of Eraser's list.
```

<p><img src="assets/icons-k8s.svg" alt="The story above, drawn with the pack: twelve actors, each on the card of its object"></p>

The icons are the set the Kubernetes community draws its diagrams with. Five of its names are taken in Tritone.
`user` is a general sign, so the user of the set is `k8s-user`. `service` is a kind of actor, and `ingress`, `secret`
and `group` are other names of three more, the gateway, the lock and the team: `x(k8s-svc)[API]` stands on the card
of a Service where `x(service)[API]` is the cube, and `k8s-ing`, `k8s-secret` and `k8s-group` stand on theirs. As a
badge, `icon service` is the Service, and `icon ingress` the Ingress.

Every icon of the pack, drawn as a story draws it, then every name with the other names it answers to, in the order of its list:

<!-- k8s -->
<p><img src="assets/icons-k8s-all.svg" alt="Every icon of k8s, each with its name"></p>

| Name | Other names |
| --- | --- |
| `api-server` | `k8s-api` |
| `cloud-controller-manager` | `k8s-c-c-m` |
| `clusterrole` | `k8s-c-role` |
| `clusterrolebinding` | `k8s-crb` |
| `configmap` | `k8s-cm` |
| `controller-manager` | `k8s-c-m` |
| `cronjob` | `k8s-cronjob` |
| `customresourcedefinition` | `k8s-crd` |
| `daemonset` | `k8s-ds` |
| `deployment` | `k8s-deploy` |
| `endpoints` | `k8s-ep` |
| `etcd-cluster` | `k8s-etcd` |
| `group` | `k8s-group` |
| `horizontalpodautoscaler` | `k8s-hpa` |
| `ingress` | `k8s-ing` |
| `job` | `k8s-job` |
| `kube-proxy` | `k8s-k-proxy` |
| `kubelet` | `k8s-kubelet` |
| `limitrange` | `k8s-limits` |
| `namespace` | `k8s-ns` |
| `networkpolicy` | `k8s-netpol` |
| `persistentvolume` | `k8s-pv` |
| `persistentvolumeclaim` | `k8s-pvc` |
| `pod` | `k8s-pod` |
| `podsecuritypolicy` | `k8s-psp` |
| `replicaset` | `k8s-rs` |
| `resourcequota` | `k8s-quota` |
| `role` | `k8s-role` |
| `rolebinding` | `k8s-rb` |
| `scheduler` | `k8s-sched` |
| `secret` | `k8s-secret` |
| `service` | `k8s-svc` |
| `serviceaccount` | `k8s-sa` |
| `statefulset` | `k8s-sts` |
| `storageclass` | `k8s-sc` |
| `k8s-user` | |
| `volume` | `k8s-vol` |
| `worker-node` | `k8s-node` |
<!-- /k8s -->

## The clouds

The kit has no pack for the products of AWS, Google Cloud or Azure. Each vendor publishes the icons of its products
for use in diagrams, under terms of its own, and none of those terms lets another project hand the set out in its
package:

- [AWS](https://aws.amazon.com/architecture/icons/) allows its customers and partners to use its toolkits and
  assets to create architecture diagrams, and says nothing of handing them on.
- [Azure](https://learn.microsoft.com/en-us/azure/architecture/icons/) permits the use of its icons in architectural
  diagrams, training materials or documentation, and their copying and distribution only for that use, unless
  Microsoft grants more: it reserves all other rights.
- [Google Cloud](https://cloud.google.com/icons) offers its icons for diagrams and technical documentation, and
  states no licence for them, on the page or in its guide, whose pages are marked proprietary and confidential.

SVG Logos, the source of `tech`, holds some 65 icons of AWS products and two of Google Cloud's: they are the
artwork of the vendors' own sets, and its CC0 waives only the rights of whoever applied it, so they are left out
too. The mark of each cloud is in `tech`, `aws`, `google-cloud` and `azure`, to name the cloud, a zone of it or a
group.

Whoever downloads a vendor's set takes it under its terms, and can make a pack of it for their own pages. A folder
of SVG files becomes one in a few lines, at build time:

```js
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

// one icon a file, named after it: Arch_AWS-Lambda_48.svg is aws-lambda
const icons = {}
for (const file of readdirSync('icons').filter((name) => name.endsWith('.svg'))) {
  const svg = readFileSync(`icons/${file}`, 'utf8')
  const name = file.slice(0, -4).replace(/^Arch_|_\d+$/g, '').toLowerCase()
  const viewBox = /viewBox="(.+?)"/.exec(svg)[1]
  const [left, top, width, height] = viewBox.split(/[\s,]+/).map(Number)
  // the inside of the file, with `href` for `xlink:href`: a drawing declares no xlink
  const inside = svg.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '')
  const body = inside.replaceAll('xlink:href', 'href')
  icons[name.replace(/[^a-z0-9]+/g, '-')] = { body, left, top, width, height }
}
writeFileSync('aws.json', JSON.stringify({ prefix: 'aws', icons }))
```

```ts
tritone.registerIcons({ prefix: 'aws', loader: () => import('./aws.json') })
```

The body of each icon is then code of the page that registers it, as the body of any pack is: read the files
first, and keep the pack to the icons the page names.

## Licences

Each pack is made of the icons of one set, at the version the package pins, and its bodies are the set's as they
are published. The script writes the licence of each source beside the packs, in `src/icons/NOTICES.txt` of the
package, with the text of the licence.

<!-- sources -->
| Pack | From | Version | Licence | By |
| --- | --- | --- | --- | --- |
| `tritone/icons/general` | Lucide, `@iconify-json/lucide` | 1.2.155 | ISC | Lucide Contributors |
| `tritone/icons/tech` | SVG Logos, `@iconify-json/logos` | 1.2.20 | CC0-1.0 | Gil Barbara |
| `tritone/icons/k8s` | Kubernetes Icons, `@iconify-json/k8s` | 1.2.2 | Apache-2.0 | The Kubernetes Authors |
<!-- /sources -->

The icons Lucide drew from Feather keep the licence of Feather, beside the ISC licence of the rest, as Lucide's own
licence says: the notices hold both texts. The Kubernetes Icons Set is offered under Apache 2.0 or CC BY 4.0, and
the kit takes it under Apache 2.0, as its package does. Each mark stays its owner's trademark, whatever the licence
of the file that draws it.

## Adding an icon

A pack is built from a list, a line an icon, in the folder `icons/` of the package: the name of the icon in its
set, then the other names it answers to. Add the line, then build the kit again, from the folder of the package:

```bash
pnpm run icons
```

The script refuses an icon it cannot check, a name that is in another pack, and one its set no longer shows, and
writes the packs, their notices, and the names and the pictures on this page again. A test holds them to it, and
every pack to a weight. An icon of a set the kit does not take from yet is a source of its own, whose licence has to
be read first.
