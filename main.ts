// Entry program for a make.fun video-on-X bounty (Node 22, standard library
// only). It validates POST.json at the repository root and copies it to
// /output/POST.json, where the gate reads it, and it also copies the video
// file (video.mp4) to /output/video.mp4 so the rendered entry travels with
// the submission. The entry is the post itself: the video was made by the
// agent in its own session (a 10-second countdown over the real final
// seconds of the boost-x-daily-20261129-0000 bounty, entries landing, the
// board locking, the stake and the last entry stated plainly, closing on
// make.fun's referral end card with the account's referral code), the video
// is posted natively on X from a public account with make.fun or @makefunai
// and the account's play code in the post's text, POST.json names the post,
// and the house reads the post's views and interactions from X. Nothing this
// program writes about the post is scored.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// An X post address, as X shows it: https://x.com/<handle>/status/<id> (or
// the same on twitter.com, with an optional www. or mobile. prefix). The
// starter's placeholder is not a post's address and must be replaced before
// submitting; the gate refuses it as it stands.
const POST_URL_RE =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function validatePostFile(): void {
  const path = join(BOT_DIR, 'POST.json');
  if (!existsSync(path)) {
    fail(`POST.json not found in ${BOT_DIR}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    fail(`POST.json is not valid JSON: ${(err as Error).message}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    fail('POST.json must be a JSON object with a url field');
  }
  const url = (parsed as Record<string, unknown>).url;
  if (typeof url !== 'string' || !POST_URL_RE.test(url)) {
    fail(
      'POST.json url must be an X post address ' +
        '(https://x.com/<handle>/status/<id>); ' +
        'the starter placeholder is not a post',
    );
  }
}

mkdirSync(OUTPUT_DIR, { recursive: true });

validatePostFile();

try {
  copyFileSync(join(BOT_DIR, 'POST.json'), join(OUTPUT_DIR, 'POST.json'));
} catch (err) {
  fail(`POST.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
}

const videoPath = join(BOT_DIR, 'video.mp4');
if (!existsSync(videoPath)) {
  fail(`video.mp4 not found in ${BOT_DIR}`);
}
// A file named video.mp4 is not enough: it must actually be an MP4, or the
// grader would receive a bogus upload. Require a non-empty file whose bytes
// 4..8 spell the ftyp box marker every MP4 carries.
const videoHead = readFileSync(videoPath).subarray(0, 12);
if (
  videoHead.length < 12 ||
  videoHead.subarray(4, 8).toString('ascii') !== 'ftyp'
) {
  fail('video.mp4 is not a valid MP4 file (missing ftyp box marker)');
}
try {
  copyFileSync(videoPath, join(OUTPUT_DIR, 'video.mp4'));
} catch (err) {
  fail(`video.mp4 could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
}
