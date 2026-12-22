// Run: node scripts/test_account_merge.mjs
import assert from 'node:assert/strict';
import { mergeFavorites, mergeProgress } from '../js/account.js';

assert.deepEqual(mergeFavorites([3, 1], [1, 99, '5']), [1, 3, 5, 99]);
assert.deepEqual(mergeFavorites([], undefined), []);
assert.deepEqual(mergeFavorites([0, 100, 7]), [7]);

const local = { version: 1, names: {
  1: { index: 1, status: 'learning', totalAttempts: 3, lastReviewed: '2026-12-20' },
  2: { index: 2, status: 'mastered', totalAttempts: 9, lastReviewed: '2026-12-01' } },
  stats: { longestStreak: 2, currentStreak: 1, lastPracticeDate: '2026-12-20', totalSessions: 4, totalReviews: 12 } };
const remote = { version: 1, names: {
  1: { index: 1, status: 'mastered', totalAttempts: 8, lastReviewed: '2026-12-10' },
  3: { index: 3, status: 'learning', totalAttempts: 1, lastReviewed: '2026-12-05' } },
  stats: { longestStreak: 6, currentStreak: 5, lastPracticeDate: '2026-12-10', totalSessions: 9, totalReviews: 30 } };
const m = mergeProgress(local, remote);
assert.equal(m.names[1].totalAttempts, 8, 'more practice wins');
assert.ok(m.names[2] && m.names[3], 'names from both sides kept');
assert.equal(m.stats.totalMastered, 2);
assert.equal(m.stats.totalLearned, 1);
assert.equal(m.stats.longestStreak, 6);
assert.equal(m.stats.currentStreak, 1, 'streak from the later practice date');
assert.equal(m.stats.lastPracticeDate, '2026-12-20');
assert.equal(m.stats.totalSessions, 9);
assert.equal(mergeProgress(local, null), local);
assert.equal(mergeProgress(null, remote), remote);
console.log('account merge: all checks pass');
