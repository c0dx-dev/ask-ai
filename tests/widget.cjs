const assert = require('node:assert/strict');
const {destination} = require('../ask-ai/widget.js');
const text = 'Тест 2+2 & 10%\nhttps://example.org/?p=1';
const gpt = new URL(destination('ChatGPT', text));
const alice = new URL(destination('Алиса AI', text));
assert.equal(gpt.hostname, 'chatgpt.com');
assert.equal(gpt.searchParams.get('q'), text);
assert.equal(alice.hostname, 'alice.yandex.ru');
assert.deepEqual(JSON.parse(alice.searchParams.get('alice_deeplink')), {text});

const {mount} = require('../ask-ai/widget.js');
class Element {
    constructor() {
        this.children = [];
        this.style = {};
        this.classList = {add() {}};
    }
    append(node) { this.children.push(node); }
    replaceChildren() { this.children = []; }
    setAttribute(key, value) { this[key] = value; }
    focus() { this.focused = true; }
    get firstElementChild() { return this.children[0]; }
}
global.document = {
    createElement: () => new Element(),
    createTextNode: value => value,
    addEventListener() {}
};
const names = ['ChatGPT', 'Алиса AI'];
const questions = [['Summary', 'A'], ['Details', 'B']];
const root = new Element();
const log = [];
const simulate = (...args) => log.push(args);
const options = [0,1,0,0,0,0,16,16];
mount(root, [names, options, questions], simulate);
const [row, menu] = root.children;
assert.ok(menu.hidden);
row.children[1].onclick({detail: 1});
assert.ok(!menu.hidden);
row.children[2].onclick({detail: 0});
assert.equal(log.length, 0);
menu.children[1].children[1].onclick();
assert.deepEqual(log.pop(), ['Алиса AI', 1]);
root.onkeydown({key:'Escape'});
assert.ok(menu.hidden && row.children[2].focused);
mount(root, [names, options, questions.slice(0,1)], simulate);
root.children[0].children[1].onclick();
assert.deepEqual(log.pop(), ['ChatGPT', 0]);
mount(root, [names.slice(0,1), options, questions], simulate);
root.children[1].children[1].children[1].onclick();
assert.deepEqual(log.pop(), ['ChatGPT', 1]);
