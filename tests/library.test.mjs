import test from 'node:test';
import assert from 'node:assert/strict';
import { readLibrary, searchQuotes, saveQuote } from '../v2/ui/library.mjs';

const sample = { id: 'one', text: '确认交付项', topic: '沟通', note: '列出验收标准', favorite: true };

test('first launch shows three samples, but deliberately empty libraries stay empty', () => {
  assert.equal(readLibrary(null).length, 3);
  assert.deepEqual(readLibrary('[]'), []);
  assert.throws(() => readLibrary('{broken'));
  assert.throws(() => readLibrary('[{"text":"invalid"}]'));
});

test('search matches notes and combines with topic and favorites', () => {
  const items = [sample, { ...sample, id: 'two', favorite: false }];
  assert.deepEqual(searchQuotes(items, '  验收  ', '沟通', true), [sample]);
  assert.deepEqual(searchQuotes(items, '验收', '架构', true), []);
});

test('saving an edit preserves the favorite and rejects empty quotes', () => {
  const edited = saveQuote([sample], { id: 'one', text: ' 对齐交付物 ', topic: '沟通', note: '' });
  assert.deepEqual(edited, [{ ...sample, text: '对齐交付物', note: '' }]);
  assert.throws(() => saveQuote(edited, { id: 'two', text: ' ', topic: '', note: '' }));
});
