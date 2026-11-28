import test from 'node:test';
import assert from 'node:assert/strict';
import { categorizeFile, ORGANIZE_CATEGORIES } from './organize';

test('categorizes common extensions', () => {
  assert.equal(categorizeFile('photo.JPG'), 'Images');
  assert.equal(categorizeFile('scan.pdf'), 'Documents');
  assert.equal(categorizeFile('notes.md'), 'Documents');
  assert.equal(categorizeFile('pack.zip'), 'Archives');
  assert.equal(categorizeFile('setup.msi'), 'Installers');
  assert.equal(categorizeFile('song.mp3'), 'Audio');
  assert.equal(categorizeFile('clip.mp4'), 'Video');
});

test('falls back to Other for unknown and missing extensions', () => {
  assert.equal(categorizeFile('README'), 'Other');
  assert.equal(categorizeFile('data.xyz123'), 'Other');
  assert.equal(categorizeFile('.gitignore'), 'Other');
});

test('category list covers every bucket', () => {
  for (const c of ['Images', 'Documents', 'Archives', 'Installers', 'Audio', 'Video', 'Other']) {
    assert.ok(ORGANIZE_CATEGORIES.includes(c as any));
  }
});
