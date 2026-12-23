// Builds the debug app, installs it on the connected phone and opens it.
// Run: npm run phone          (add "-- build" to stop after building)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const android = join(root, 'android');
const props = existsSync(join(android, 'local.properties')) ? readFileSync(join(android, 'local.properties'), 'utf8') : '';
const sdk = process.env.ANDROID_HOME ?? props.match(/^sdk\.dir=(.*)$/m)?.[1].replace(/\\(.)/g, '$1').trim();
if (!sdk) throw new Error('Set ANDROID_HOME or android/local.properties (sdk.dir).');
const jdk = [process.env.ANDROID_JDK, 'D:/Android/Android Studio/jbr', 'C:/Program Files/Android/Android Studio/jbr'].find((p) => p && existsSync(p));
if (!jdk) throw new Error('Set ANDROID_JDK to a JDK 21 or newer.');

const node = (...args) => execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
node('node_modules/vite/bin/vite.js', 'build', '--mode', 'debug', '--logLevel', 'warn');
node('node_modules/@capacitor/cli/bin/capacitor', 'sync', 'android');
// The wrapper jar is started directly: gradlew.bat has trouble with spaces in paths.
execFileSync(join(jdk, 'bin/java.exe'), ['-jar', 'gradle/wrapper/gradle-wrapper.jar', 'assembleDebug', `-Dorg.gradle.java.home=${jdk}`, '--console=plain', '-q'], {
  cwd: android, stdio: 'inherit', env: { ...process.env, JAVA_HOME: jdk, JAVA_TOOL_OPTIONS: '-Djava.net.preferIPv4Stack=true' },
});
if (process.argv.includes('build')) process.exit();
const adb = (...args) => execFileSync(join(sdk, 'platform-tools/adb.exe'), args, { stdio: 'inherit' });
adb('install', '-r', join(android, 'app/build/outputs/apk/debug/app-debug.apk'));
adb('shell', 'am', 'start', '-n', 'com.aakashrio.planethush/.MainActivity');
