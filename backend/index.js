const express = require("express");
const helmet = require("helmet");
require("dotenv").config();
const { originCheck, loginLimiter, submitLimiter } = require("./utils/security");

// Setting up my port
const port = process.env.PORT || 3001;

const app = express();

// Set TRUST_PROXY when running behind nginx or a load balancer so that
// client IPs, rate limits and generated links use the forwarded values
const trustProxy = process.env.TRUST_PROXY;
if (trustProxy) {
    app.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
}

// Security headers. Scripts come only from this app; styles and fonts also come from Google Fonts for the React UI.
app.use(helmet({
    contentSecurityPolicy: {
        useDefaults: true,
        directives: {
            "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
            "img-src": ["'self'", "data:", "blob:"],
            "upgrade-insecure-requests": null,
        },
    },
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(originCheck);
// Static files live in the frontend folder. In Docker, nginx serves them instead.

// Rate limits on login, signup and guest booking submissions
app.post(['/api/patients/login', '/api/doctors/login'], loginLimiter);
app.post(['/api/patients/signup', '/book/:slug'], submitLimiter);

// Current user (if signed in) for the shared nav
const { readToken, verifyToken } = require("./utils/auth");
app.use((req, res, next) => {
    res.locals.user = null;
    const token = readToken(req);
    if (token) {
        try {
            res.locals.user = verifyToken(token);
        } catch (error) {
            // Expired or invalid token: treat as signed out
        }
    }
    next();
});

// Language (English or Arabic) for the shared layout, chosen via the /lang/:code toggle
const { languageMiddleware, setLanguage } = require("./utils/i18n");
app.use(languageMiddleware);
app.get('/lang/:code', setLanguage);

// Sign out clears the session cookie
app.post('/logout', (req, res) => {
    res.clearCookie('access_token', { path: '/' });
    res.redirect('/app/');
});

// Getting routes
const patients = require('./routes/patient.route');
const specialties = require('./routes/specialty.route');
const doctors = require("./routes/doctor.route");
const addresses = require("./routes/address.route");
const doctor_specialties = require("./routes/doctor_specialties.route");
const appointments = require("./routes/appointment.route");
const reviews = require("./routes/review.route");
const medicalRecords = require("./routes/medicalRecord.route");
const bookings = require("./routes/booking.route");
const publicApi = require("./routes/public.route");
const authApi = require("./routes/auth.route");
const adminApi = require("./routes/adminApi.route");

// API routes
app.use('/api/auth', authApi);
app.use('/api/patients', patients);
app.use('/api/specialties', specialties);
app.use("/api/doctors", doctors);
app.use("/api/addresses", addresses);
app.use("/api/doctorSpecialties", doctor_specialties);
app.use("/api/appointments", appointments);
app.use("/api/reviews", reviews);
app.use("/api/records", medicalRecords);
app.use("/api/public", publicApi);
app.use('/api/admin', adminApi);

// Public booking pages
app.use('/book', bookings);

// Old HTML page URLs now go to the React app
app.get('/index', (req, res) => {
    res.redirect('/app/');
});
app.get('/admin', (req, res) => {
    res.redirect('/app/admin');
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