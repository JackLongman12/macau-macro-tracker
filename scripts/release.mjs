#!/usr/bin/env node
/**
 * Builds a signed APK + a web bundle and publishes them as a GitHub release.
 * Installed apps pick it up by themselves:
 *  - screens/logic changes only -> the web bundle downloads in the background and applies on restart
 *  - native changes (android/, Capacitor plugins) -> the app downloads the new APK in-app and opens the installer
 * Native changes are detected automatically; force with RELEASE_NATIVE=1.
 *
 *   npm run release -- patch          # 1.0.0 -> 1.0.1
 *   npm run release -- minor "notes"  # 1.0.0 -> 1.1.0, with release notes
 *   npm run release -- 2.0.0
 *   npm run release -- current        # publish the version already in package.json
 *   npm run release -- minor notes.md # notes from a file (use this for multi-line notes on Windows)
 *
 * Needs: JDK 21, Android SDK, gh CLI logged in, android/keystore.properties + keystore.
 */
import { execSync } from 'node:child_process'
import AdmZip from 'adm-zip'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const [bump = 'patch', notesArg = ''] = process.argv.slice(2)
// npm on Windows drops everything after the first newline of an argument, so long notes come from a file
const notes = notesArg && existsSync(notesArg) ? readFileSync(notesArg, 'utf8') : notesArg
const run = (cmd, opts = {}) => {
  console.log(`\n$ ${cmd}`)
  execSync(cmd, { stdio: 'inherit', ...opts })
}

if (!existsSync('android/keystore.properties')) {
  console.error('Missing android/keystore.properties — the release signing key. Releases must always use the same key or updates will fail to install.')
  process.exit(1)
}

const env = { ...process.env }
if (!env.ANDROID_HOME && process.platform === 'win32') env.ANDROID_HOME = join(env.LOCALAPPDATA ?? '', 'Android', 'Sdk')
if (!env.ANDROID_HOME && process.platform === 'darwin') env.ANDROID_HOME = join(homedir(), 'Library', 'Android', 'sdk')

const sh = (cmd) => execSync(cmd, { encoding: 'utf8' }).trim()
const lastTag = (() => {
  try {
    return sh('git describe --tags --abbrev=0')
  } catch {
    return ''
  }
})()

if (bump !== 'current') run(`npm version ${bump} --no-git-tag-version`)
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const version = pkg.version
const tag = `v${version}`

// Did anything native change since the last release? Then installed apps need the new APK.
const nativeDeps = (p) => JSON.stringify(Object.entries(p.dependencies ?? {}).filter(([k]) => /^@capacitor\/|^@capgo\//.test(k)).sort())
let nativeChanged = process.env.RELEASE_NATIVE === '1' || !lastTag || !pkg.nativeVersion
if (!nativeChanged) {
  const files = sh(`git diff --name-only ${lastTag} -- android capacitor.config.ts`)
  const oldPkg = JSON.parse(sh(`git show ${lastTag}:package.json`))
  nativeChanged = files.length > 0 || nativeDeps(oldPkg) !== nativeDeps(pkg)
}
if (nativeChanged) {
  pkg.nativeVersion = version
  writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
}
console.log(`\n${tag}: ${nativeChanged ? 'NATIVE update (APK needed)' : `web-only update (runs on APK ${pkg.nativeVersion}+)`}`)

run('npm run build')
run('npx cap sync android')
run(process.platform === 'win32' ? '.\\gradlew.bat assembleRelease' : './gradlew assembleRelease', { cwd: 'android', env })

mkdirSync('release', { recursive: true })
const apk = `release/macau-macros-${tag}.apk`
copyFileSync('android/app/build/outputs/apk/release/app-release.apk', apk)

// the web bundle: dist/ zipped with index.html at the root
const web = `release/web-${version}.zip`
const zip = new AdmZip()
zip.addLocalFolder('dist')
zip.writeZip(web)

run('git add -A')
run(`git commit -m "Release ${tag}" --allow-empty --quiet`)
run(`git tag -a ${tag} -m "Release ${tag}"`) // annotated, so --follow-tags pushes it
run('git push --follow-tags')
// notes go through a file: multi-line --notes gets cut off by the Windows shell
const notesFile = join('release', `notes-${tag}.md`)
const marker = `<!-- mm-update ${JSON.stringify({ version, native: pkg.nativeVersion })} -->`
writeFileSync(notesFile, `${notes || `Macau Macros ${tag}`}\n\n${marker}\n`)
run(`gh release create ${tag} "${apk}" "${web}" --title "Macau Macros ${tag}" --notes-file "${notesFile}"`)
console.log(`\nPublished ${tag}. Installed apps update in-app on next launch.`)
