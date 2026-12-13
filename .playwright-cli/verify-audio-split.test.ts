import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.resolve(process.cwd(), 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

function extractComputeAudioLevels(): (sfxEnabled: boolean, musicEnabled: boolean) => { sfxScale: number; musicScale: number } {
  const match = html.match(/function computeAudioLevels\(sfxEnabled,\s*musicEnabled\)\s*\{([\s\S]*?)\n\s*\}/);
  assert.ok(match, 'computeAudioLevels helper should exist in index.html');
  return new Function('sfxEnabled', 'musicEnabled', match[1]) as (
    sfxEnabled: boolean,
    musicEnabled: boolean
  ) => { sfxScale: number; musicScale: number };
}

test('computeAudioLevels enforces 50% effects ducking whenever Music plays', () => {
  const computeAudioLevels = extractComputeAudioLevels();
  assert.deepEqual(computeAudioLevels(false, false), { sfxScale: 0, musicScale: 0 });
  assert.deepEqual(computeAudioLevels(true, false), { sfxScale: 1.0, musicScale: 0 });
  assert.deepEqual(computeAudioLevels(true, true), { sfxScale: 0.5, musicScale: 1.0 });
  assert.deepEqual(computeAudioLevels(false, true), { sfxScale: 0, musicScale: 1.0 });
});

test('split sound button omits song title and configures endless looping MP3 playback', () => {
  const trackRelPath = '/assets/aistudio/vidssave.com_lana_del_rey_-_cinnamon_girl__slowed___reverb__128KBPS_62fff343.mp3';
  const diskPath = path.resolve(process.cwd(), 'public', trackRelPath.replace(/^\//, ''));

  assert.ok(fs.existsSync(diskPath) && fs.statSync(diskPath).size > 100000, 'uploaded MP3 asset exists in public/');
  assert.ok(html.includes('id="audio-split-group"'), 'split button container exists');
  assert.ok(html.includes('id="sfx-toggle"'), 'Effects half button exists');
  assert.ok(html.includes('id="music-toggle"'), 'Music half button exists');
  assert.ok(html.includes(`src="${trackRelPath}"`), 'hidden audio element points to uploaded MP3');
  assert.ok(html.includes("el.addEventListener('ended'"), 'fallback ended listener guarantees eternal loop');
  assert.ok(html.includes("musicLabelEl.textContent = 'Music'"), 'button text stays Music without displaying song name');
  assert.ok(html.includes('aria-label="Play music"'), 'aria-label omits song name');
  assert.ok(html.includes("sfxLabelEl.textContent = sfxOn && musicOn ? 'Effects 50%' : 'Effects'"));
});
