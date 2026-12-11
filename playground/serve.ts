/**
 * The playground as one process: `pnpm run playground`, from the folder of the package. Bun's development server makes
 * the page from the code of this checkout, and the page loads again when a file it is made of is saved. The server
 * watches the folder it is started in, so it is started from the top of the package, never from this folder.
 *
 *   PORT   the port to listen on: 3370 with none, 0 for any that is free
 */
import { graphs, stories, trails } from '../samples'
import page from './index.html'

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3370),
  development: process.env.NODE_ENV !== 'production',
  routes: {
    '/': page,
    // the samples of the package, as they were when the server started
    '/samples': Response.json({ graphs, stories, trails }),
  },
})

console.log(`Tritone playground: ${server.url}`)
