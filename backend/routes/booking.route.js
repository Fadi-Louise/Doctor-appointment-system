const express = require('express');
const { BookingChecks } = require('../validators/bookingValidator');
const { getBookingForm, submitBooking } = require('../services/booking.services');

const router = express.Router();

// Public booking page for a doctor, identified by slug
router.get('/:slug', getBookingForm);
router.post('/:slug', BookingChecks, submitBooking);

module.exports = router;
