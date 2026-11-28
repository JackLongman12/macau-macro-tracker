#!/usr/bin/env node
/**
 * Builds a signed APK and publishes it as a GitHub release.
 * Installed apps see the release on next launch and offer to update.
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

if (bump !== 'current') run(`npm version ${bump} --no-git-tag-version`)
const version = JSON.parse(readFileSync('package.json', 'utf8')).version
const tag = `v${version}`

run('npm run build')
run('npx cap sync android')
run(process.platform === 'win32' ? '.\\gradlew.bat assembleRelease' : './gradlew assembleRelease', { cwd: 'android', env })

mkdirSync('release', { recursive: true })
const apk = `release/macau-macros-${tag}.apk`
copyFileSync('android/app/build/outputs/apk/release/app-release.apk', apk)

run('git add -A')
run(`git commit -m "Release ${tag}" --allow-empty --quiet`)
run(`git tag -a ${tag} -m "Release ${tag}"`) // annotated, so --follow-tags pushes it
run('git push --follow-tags')
// notes go through a file: multi-line --notes gets cut off by the Windows shell
const notesFile = join('release', `notes-${tag}.md`)
writeFileSync(notesFile, notes || `Macau Macros ${tag}`)
run(`gh release create ${tag} "${apk}" --title "Macau Macros ${tag}" --notes-file "${notesFile}"`)
console.log(`\nPublished ${tag}. Installed apps will offer this update on next launch.`)
