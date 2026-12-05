import test from 'node:test';
import assert from 'node:assert/strict';
import { arCount, ARABIC_NOUNS } from '../src/arabicCount.ts';

test('arCount follows Arabic number agreement (العدد والمعدود)', () => {
  const s = ARABIC_NOUNS.student;
  assert.equal(arCount(0, s), '0 تلاميذ');
  assert.equal(arCount(1, s), '1 تلميذ');
  assert.equal(arCount(2, s), 'تلميذان');
  assert.equal(arCount(7, s), '7 تلاميذ');
  assert.equal(arCount(10, s), '10 تلاميذ');
  assert.equal(arCount(15, s), '15 تلميذ');
  assert.equal(arCount(4.5, ARABIC_NOUNS.hour), '4.5 ساعة');
  assert.equal(arCount('3', ARABIC_NOUNS.session), '3 حصص');
});
