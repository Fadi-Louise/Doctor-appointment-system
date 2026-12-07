const { body } = require('express-validator');

// Checks for the public booking form. The service reads the result, so errors re-render the form.
const BookingChecks = [
    body('first_name').trim().isLength({ min: 2, max: 200 }).withMessage('First name must be between 2 and 200 characters'),

    body('last_name').trim().isLength({ min: 2, max: 200 }).withMessage('Last name must be between 2 and 200 characters'),

    body('email').trim().isEmail().withMessage('A valid email is required'),

    body('phone_number')
        .matches(/^[0-9]{8}$/).withMessage('Phone number must be exactly 8 digits'),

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
];

module.exports = { BookingChecks };
