'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const source = readFileSync(require.resolve('../splash'), 'utf8');

const spectrum = {type: 'MS', ions: [{mass: 100, intensity: 1}]};
const key = 'splash10-0udi-0900000000-f5bf6f6a4a1520a35d4f';
const request = {spectrum, splash: key};

function loadClient(globals) {
    runInNewContext(source, globals);
    return globals;
}

for (const [method, path, payload, result] of [
    ['generateSplash', '/splash/it', spectrum, key],
    ['validateSplash', '/splash/validate', request, {validationSuccessful: true}]
]) {
    test(method + ' posts JSON and forwards the response', (t) => {
        const done = t.mock.fn(() => ({fail() {}}));
        const ajax = t.mock.fn(() => ({done}));
        const client = loadClient({$: {ajax}});
        const callback = t.mock.fn();
        client[method](payload, callback);
        assert.equal(ajax.mock.callCount(), 1);
        const [options] = ajax.mock.calls[0].arguments;
        assert.equal(options.url, path);
        assert.equal(options.type, 'POST');
        assert.match(options.contentType, /^application\/json/);
        assert.deepEqual(JSON.parse(options.data), payload);
        assert.equal(done.mock.callCount(), 1);
        done.mock.calls[0].arguments[0](result);
        assert.deepEqual(callback.mock.calls.map(call => call.arguments), [[result]]);
    });
}

test('invalid inputs do not send a request', (t) => {
    const ajax = t.mock.fn();
    const log = t.mock.fn();
    const client = loadClient({$: {ajax}, console: {log}});
    client.generateSplash('invalid');
    client.validateSplash('invalid');
    client.validateSplash({spectrum});
    assert.equal(ajax.mock.callCount(), 0);
    assert.deepEqual(log.mock.calls.map(call => call.arguments[0]), [
        'Spectra must be an Object',
        'Spectra must be a valid JSON object',
        'request must have a valid splash key'
    ]);
});

test('SPLASH_BASE_URL redirects both endpoints to another origin', (t) => {
    const ajax = t.mock.fn(() => ({done: () => ({fail() {}})}));
    const client = loadClient({$: {ajax}, SPLASH_BASE_URL: 'https://splash.example.org'});
    client.generateSplash(spectrum);
    client.validateSplash(request);
    assert.deepEqual(ajax.mock.calls.map(call => call.arguments[0].url), [
        'https://splash.example.org/splash/it',
        'https://splash.example.org/splash/validate'
    ]);
});
