const assert = require('node:assert/strict');
const {destination} = require('../ask-ai/widget.js');
const text = 'Тест 2+2 & 10%\nhttps://example.org/?p=1';
const gpt = new URL(destination('ChatGPT', text));
const alice = new URL(destination('Алиса AI', text));
assert.equal(gpt.hostname, 'chatgpt.com');
assert.equal(gpt.searchParams.get('q'), text);
assert.equal(alice.hostname, 'alice.yandex.ru');
assert.deepEqual(JSON.parse(alice.searchParams.get('alice_deeplink')), {text});
