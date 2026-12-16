// npm install --no-save esbuild@0.25.12 && node build.cjs
// Increment version.json when releasing changes. Both public entries contain the same complete app.
const { readFileSync, writeFileSync } = require('node:fs')
const { transformSync } = require('esbuild')
const { createHash } = require('node:crypto')
process.chdir(__dirname)
const read = name => readFileSync(name,'utf8')
const {version} = JSON.parse(read('version.json'))
const sources = ['compat','core','storage','intensity','gym','cues','training','nutrition','health','atlas','lab','account','dashboard','release','start']
const js = transformSync(sources.map(name => read(name+'.js')).join('\n;\n'), {
  target: ['es2019','safari13','chrome79'], charset:'utf8', minifyWhitespace:true, legalComments:'inline'
}).code
const assets = ['icons','body','basic','exercises'].map(name => read('assets/'+name+'.js')).join('\n;\n')
const script = "'use strict';\n"+assets+'\n;\n'+js
const html = read('template.html').replace('__VERSION__',version).replace('__STYLE__',() => read('style.css'))
  .replace('__SCRIPT__',() => script.replace(/<\/script/gi,'<\\/script'))
for (const name of ['app.html','index.html']) writeFileSync(name,html)
const hash = createHash('sha256').update(html).digest('hex').slice(0,14)
const manifest = JSON.parse(read('app.webmanifest'))
manifest.start_url = './app.html?v='+version
writeFileSync('app.webmanifest',JSON.stringify(manifest,null,2)+'\n')
writeFileSync('sw.js',read('worker.template.js').replace('__VERSION__',version).replace('__BUILD__',hash))
console.log('EVOLIFT',version,hash,Buffer.byteLength(html))
