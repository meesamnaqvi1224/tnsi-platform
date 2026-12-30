#!/usr/bin/env node
/**
 * Publishes the current commit to phones that already have the app, without a new build:
 *
 *   pnpm --filter @tnsi/mobile publish-update preview "What changed"
 *   pnpm --filter @tnsi/mobile publish-update production "What changed"
 *
 * Use this rather than `eas update`: that command does not read the settings in eas.json, so an
 * update could go out pointing at the wrong website or sign-in, or without either, and not start.
 * This gives the update exactly the settings of the build it goes to.
 *
 * Only phones whose build has the same native parts receive it (`runtimeVersion` in app.config.ts).
 * After adding a native library or changing a permission or the icon, make a new build instead.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';

const [channel, message] = process.argv.slice(2);
const root = new URL('..', import.meta.url);
const { build } = JSON.parse(readFileSync(new URL('eas.json', root), 'utf8'));
const profile = Object.values(build).find((p) => p.channel && p.channel === channel);

const stop = (why) => {
  console.error(why);
  process.exit(1);
};
if (!profile) stop('Say which phones it is for: "preview" or "production".');
if (!message?.trim()) stop('Say in a few words what changed, in quotes.');
for (const name of ['EXPO_PUBLIC_API_BASE_URL', 'EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY']) {
  if (!profile.env?.[name]) stop(`${name} is missing from the ${channel} settings in eas.json.`);
}
const run = (command, args, options) => execFileSync(command, args, { cwd: root, ...options });
if (run('git', ['status', '--porcelain', '--untracked-files=no']).toString().trim()) {
  stop(
    'There are changes that are not committed. Commit them first, so what goes out is on record.',
  );
}

run(
  'npx',
  [
    'eas-cli@latest',
    'update',
    ...['--channel', channel],
    ...['--environment', channel],
    ...['--message', message],
    // Settings are written into the bundle, so one made earlier with others must not be reused.
    '--clear-cache',
  ],
  { stdio: 'inherit', env: { ...process.env, ...profile.env, EXPO_NO_DOTENV: '1' } },
);
