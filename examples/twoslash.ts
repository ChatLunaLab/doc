import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyPatch, parsePatch } from 'diff'
import ts from 'typescript'

export { removeTwoslashNotations } from 'twoslash/fallback'

const vfsRoot = dirname(fileURLToPath(import.meta.url))

// The launcher adapts Koishi and Satori to Cordis 4. Apply just their type
// declarations in Twoslash's virtual file system, isolated from the v1 site.
function declaration(name: string) {
  const directory = join(vfsRoot, 'node_modules', name)
  const pkg = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
  const patchName = pkg.name.replace('/', '+') + '@' + pkg.version + '.patch'
  const path = join(vfsRoot, 'node_modules/chatluna/lib/patchbay', patchName)
  const patch = parsePatch(readFileSync(path, 'utf8')).find(file => file.newFileName === 'b/lib/index.d.ts')
  if (!patch) throw new Error('Missing declaration patch for ' + name)
  const source = readFileSync(join(directory, 'lib/index.d.ts'), 'utf8')
  const result = applyPatch(source, patch)
  if (result === false) throw new Error('Incompatible declaration patch for ' + name)
  return result
}

export function exampleOptions() {
  return {
    vfsRoot,
    compilerOptions: {
      checkJs: true,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      types: ['node', 'react'],
      paths: {
        'cordis': ['./node_modules/cordis/lib/index.d.ts'],
        'koishi': ['./node_modules/koishi/lib/index.d.ts'],
        '@satorijs/core': ['./node_modules/@satorijs/core/lib/index.d.ts']
      }
    },
    extraFiles: {
      'node_modules/koishi/lib/index.d.ts': declaration('koishi'),
      'node_modules/@satorijs/core/lib/index.d.ts': declaration('@satorijs/core')
    }
  }
}
