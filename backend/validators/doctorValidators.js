const { body, validationResult } = require('express-validator');
const { phoneCheck } = require('./phone');
const { USERNAME_PATTERN } = require('../utils/slug');

// Public profile fields; every field is optional so a doctor can clear them
const DoctorProfileValidator = [
    body('degrees').optional({ values: 'null' })
        .isString().isLength({ max: 255 }).withMessage('Degrees must be at most 255 characters'),

    body('bio').optional({ values: 'null' })
        .isString().isLength({ max: 2000 }).withMessage('Bio must be at most 2000 characters'),

    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({errors: errors.array()});
        }
        next();
    }
];

const DoctorValidator = [
    
    body('first_name').exists().isLength({min: 3}).
        withMessage('First name is required and must be at least 3 characters long'),

    body('last_name').exists().isLength({min: 3}).
        withMessage('Last name is required and must be at least 3 characters long'),

    body('email').exists().isEmail().
        withMessage('Email is required and correct format is required'),

    body('username').optional({ values: 'falsy' }).trim().toLowerCase()
        .matches(USERNAME_PATTERN)
        .withMessage('Username must be 3-40 characters: letters, digits, dots, dashes or underscores'),

    phoneCheck('phone_number'),

    body('date_of_birth')
        .exists().withMessage('Date of birth is required')
        .matches(/^\d{4}-(0[1-9]|1[012])-(0[1-9]|[12][0-9]|3[01])$/)
        .withMessage('Date of birth must be in the format YYYY-MM-DD'),

    body('password')
        .exists().withMessage('Password is required')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/)
        .withMessage('Password must include at least one uppercase letter, one lowercase letter, and one number'),

        (req, res, next) => {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({errors: errors.array()});
            }
            next();
        }
];

module.exports = {DoctorValidator, DoctorProfileValidator};