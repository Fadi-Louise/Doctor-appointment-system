const { body } = require('express-validator');
const { phoneCheck } = require('./phone');

// Checks for the public booking form. The service reads the result, so errors re-render the form.
const BookingChecks = [
    body('first_name').trim().isLength({ min: 2, max: 200 }).withMessage('First name must be between 2 and 200 characters'),

    body('last_name').trim().isLength({ min: 2, max: 200 }).withMessage('Last name must be between 2 and 200 characters'),

    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('A valid email is required'),

    phoneCheck('phone_number'),

    body('date_of_birth')
        .matches(/^\d{4}-(0[1-9]|1[012])-(0[1-9]|[12][0-9]|3[01])$/)
        .withMessage('Date of birth is required'),

    body('appointment_datetime')
        .isISO8601().withMessage('Choose a date and time')
        .custom((value) => {
            if (new Date(value) <= new Date()) throw new Error('Choose a time in the future');
            return true;
        }),

    body('reason').optional({ values: 'falsy' }).isLength({ max: 500 }).withMessage('Reason must be at most 500 characters'),

    body('surgery_type_id').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Choose a valid surgery'),
];

module.exports = { BookingChecks };
