const { test } = require('node:test');
const assert = require('node:assert/strict');
const { translate, resolveLanguage, safeNextPath } = require('../utils/i18n');

test('translate returns Arabic for ar and English for en', () => {
    assert.notEqual(translate('ar', 'nav.doctors'), translate('en', 'nav.doctors'));
    assert.equal(translate('en', 'nav.doctors'), 'Our doctors');
});

test('translate falls back to the key when a string is missing', () => {
    assert.equal(translate('ar', 'does.not.exist'), 'does.not.exist');
});

test('resolveLanguage only accepts supported languages', () => {
    assert.equal(resolveLanguage('ar'), 'ar');
    assert.equal(resolveLanguage('fr'), 'en');
    assert.equal(resolveLanguage('__proto__'), 'en');
    assert.equal(resolveLanguage(undefined), 'en');
});

test('safeNextPath blocks off-site redirects', () => {
    assert.equal(safeNextPath('/index'), '/index');
    assert.equal(safeNextPath('https://evil.example'), '/index');
    assert.equal(safeNextPath('//evil.example'), '/index');
    assert.equal(safeNextPath('/\\evil.example'), '/index');
    assert.equal(safeNextPath(undefined), '/index');
});
