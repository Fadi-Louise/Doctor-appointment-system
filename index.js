const express = require("express");
require("dotenv").config();

// Setting up my port
const port = process.env.PORT || 3001;

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Setting view engine
app.set('view engine', 'ejs');

// Getting routes
const patients = require('./routes/patient.route');
const specialties = require('./routes/specialty.route');
const doctors = require("./routes/doctor.route");
const addresses = require("./routes/address.route");
const doctor_specialties = require("./routes/doctor_specialties.route");
const appointments = require("./routes/appointment.route");
const reviews = require("./routes/review.route");
const bookings = require("./routes/booking.route");

// API routes
app.use('/api/patients', patients);
app.use('/api/specialties', specialties);
app.use("/api/doctors", doctors);
app.use("/api/addresses", addresses);
app.use("/api/doctorSpecialties", doctor_specialties);
app.use("/api/appointments", appointments);
app.use("/api/reviews", reviews);

// Public booking pages
app.use('/book', bookings);

// Rendered views routes
app.get('/index', (req, res) => {
    res.render('index');
});

// Unknown API paths get a JSON 404 instead of an HTML page
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Central error handler
app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(port, () => {
    console.log(`My app is listening on port ${port}`);
});