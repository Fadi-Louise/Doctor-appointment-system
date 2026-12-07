const { body } = require('express-validator');

// Accepts international numbers such as +963 949273589 (spaces and dashes are removed first)
const PHONE_MESSAGE = 'Phone number must include the country code, e.g. +963 949273589';

const phoneCheck = (field) => body(field)
    .customSanitizer((value) => (typeof value === 'string' ? value.replace(/[\s-]/g, '') : value))
    .matches(/^\+[1-9]\d{7,14}$/).withMessage(PHONE_MESSAGE);

module.exports = { phoneCheck, PHONE_MESSAGE };
