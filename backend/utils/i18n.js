const en = require('../locales/en.json');
const ar = require('../locales/ar.json');

const DICTIONARIES = { en, ar };
const LANG_COOKIE = 'lang';
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

function readCookie(req, name) {
    for (const part of (req.headers.cookie || '').split(';')) {
        const [key, ...value] = part.trim().split('=');
        if (key === name) return decodeURIComponent(value.join('='));
    }
    return null;
}

function resolveLanguage(code) {
    return Object.prototype.hasOwnProperty.call(DICTIONARIES, code) ? code : 'en';
}

// Falls back to English, then to the key itself, so a missing string never breaks a page
function translate(lang, key) {
    const dictionary = DICTIONARIES[resolveLanguage(lang)];
    return dictionary[key] ?? en[key] ?? key;
}

function languageMiddleware(req, res, next) {
    const lang = resolveLanguage(readCookie(req, LANG_COOKIE));
    res.locals.lang = lang;
    res.locals.dir = lang === 'ar' ? 'rtl' : 'ltr';
    res.locals.t = (key) => translate(lang, key);
    res.locals.currentPath = req.originalUrl;
    next();
}

// Only allow local paths so the redirect cannot send users to another site
function safeNextPath(next) {
    if (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) {
        return next;
    }
    return '/index';
}

function setLanguage(req, res) {
    res.cookie(LANG_COOKIE, resolveLanguage(req.params.code), {
        path: '/',
        maxAge: ONE_YEAR_MS,
        sameSite: 'lax',
        httpOnly: false,
    });
    res.redirect(safeNextPath(req.query.next));
}

module.exports = { languageMiddleware, setLanguage, translate, resolveLanguage, safeNextPath };
