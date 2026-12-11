# Security policy

## Supported versions

Tritone is pre-1.0. Only the latest version receives security fixes.

## Reporting a vulnerability

**Do not open a public issue.** Use GitHub's private reporting: on the repository, open the **Security** tab and
choose **Report a vulnerability**. Reports are read by the maintainers and answered privately, and you are credited
in the release notes if you want to be.

Please include the diagram text or the request that triggers the problem, and what an attacker gains.

## What is in scope

Tritone turns text that may come from strangers into markup, and that is where the risk is:

- **Markup injection.** Any way to make diagram text produce SVG or HTML other than what the renderer intends:
  a script, an event handler, an external request. Every piece of diagram text is escaped before it reaches
  markup, by one function, `esc` in `src/shared/escape.ts`; a path around it is a vulnerability.
- **The name of an icon.** A story or a Mermaid text names an icon, so the name comes from a stranger: it is only
  looked up in the packs the page registered, and reaches markup through `esc`. A text can make a page fetch a pack
  it registered, once, by naming an icon that may be in it, and nothing else: a loader takes nothing from the text.
  A name that makes a page fetch anything else, or puts anything of itself in the markup but through `esc`, is a
  vulnerability.
- **The kit of icons.** The packs Tritone hands out, in `src/icons`, are written by `icons/build.ts`, which takes
  the body of an icon only if it is tags of a short list of elements and attributes: no script, no `foreignObject`,
  no image, no link, and no address but to a part of the same icon. A body of the kit that runs a script, or makes
  a page ask another address for anything, is a vulnerability.
- **The image endpoint** (`handleSvg`). Anything beyond drawing the diagram in the address, or the kept diagram it
  names: reading files, making requests, running for an unbounded time or memory on a short address. The one
  request it makes is for the bytes of a name of 16 characters of base64url, from the store it is handed; what it
  opens is drawn and escaped as any other text. An address is input from anyone, and a packed one is deflated: a
  hundred characters unpack to a story of hundreds of actors and messages, and a few thousand to megabytes.
  `unpack` gives up past 256,000 bytes of text, and the endpoint refuses a story of more than 120 actors, 40 zones,
  120 steps, 240 messages, 240 notes or 240 pops, and a trail whose cards say more than 480 rows, before it draws
  it: an address that gets a drawing past either is a vulnerability.
- **The store of kept diagrams** (`handleStore`). It takes bytes from anyone, with no account, and what makes that
  safe is that a name is worked out from its bytes, again, by the store: nobody writes over a kept diagram or puts
  other bytes under its name, and nothing lists or deletes what is kept. It takes 64,000 bytes at most, read a
  piece at a time, and answers with `application/octet-stream` and `nosniff`, opened to no other origin. A text
  opened from it is read as an address is: `unseal` gives up past 256,000 bytes of text, and the text is escaped as
  any other. A way to write over a kept diagram, to read one without its key, or to have a page run what the store
  answered, is a vulnerability.
- **The Markdown plugin.** Any diagram text that breaks out of the attribute it is written into.
- **The highlighter** (`tritone/highlight`). It paints a text as markup for a page to show: a text that comes out
  of it as anything but text and the `span`s that colour it is a vulnerability.

## What is not

- A diagram that is slow to draw because it is very large. Hosts should limit input size; the image endpoint
  already does, by the length of its address and by what a story it draws holds.
- The body of an icon of a pack that is not the kit's. A pack is registered by the page, and the markup of its icons
  is written into the drawing as it is, as the drawing of a kind registered with `registerKind` is: it is code of
  the page. Register a pack you trust.
- Problems in Mermaid itself. Tritone reads Mermaid text with the Mermaid a page hands it, unmodified: report those
  to the Mermaid project.
- The contents of a diagram being visible to a host that draws it as an image. That is how an image address
  works, and [what a host can see](https://tritonejs.com/docs/hosting.html#what-a-host-can-see) says so.
- A kept diagram being read by whoever has its link: the key is in the link, as it is meant to be.
- The live editor, the site and the MCP server built on the library. They are run from a repository of their own:
  a problem in how one of them is hosted, and not in what the library does there, is reported to the maintainers
  the same way, and fixed there.
