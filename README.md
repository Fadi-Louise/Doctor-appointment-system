
# Doctors-Appointment-Booking-System

This is a Node.js project developed by Fadi Louise that provides a RESTful API for a healthcare system. It includes routes for managing patients, doctors, addresses, doctor specialties, appointments, and reviews.

## Table of Contents

- [Getting Started](#getting-started)
- [Authentication and Access Control](#authentication-and-access-control)
- [User Interface](#user-interface)
- [Testing](#testing)
- [Docker and Deployment](#docker-and-deployment)
- [Used Technologies and Libraries](#used-technologies-and-libraries)
- [Known Limitations](#known-limitations)
- [API Endpoints](#api-endpoints)
  - [Patients](#patients)
  - [Doctors](#doctors)
  - [Addresses](#addresses)
  - [Doctor Specialties](#doctor-specialties)
  - [Appointments](#appointments)
  - [Reviews](#reviews)
  - [Services](#services)
- [Entity Relationship Diagram](#entity-relationship-diagram)

## Getting Started

To use this API:

1. Clone the project repository.
2. Run `npm install` in the `backend/` folder.
3. Configure environment variables for database and authentication in `backend/.env`. Here's an example:

    Copy `.env.example` to `backend/.env` and fill in the values:

    ```
    PORT=3001
    DB_HOST=localhost
    DB_USER=your_db_user
    DB_PASS=your_db_password
    DB_PORT=3306
    DB_NAME=doctor_appointments
    JWT_SECRET=replace-with-at-least-32-random-characters
    JWT_EXPIRES_IN=2h
    ADMIN_EMAIL=admin@example.com
    ADMIN_PASSWORD_HASH=bcrypt-hash-of-admin-password
    ```

    The server will not start without `JWT_SECRET`. Create the database by importing `database/appointmens_booking.sql`. Set `DB_SYNC=true` only if you want Sequelize to create missing tables from the models instead (it is off by default, because the SQL dump already defines the schema).

4. If your database was created before the public booking feature, run the one-time migration once from `backend/`: `node db/migrate-guest-booking.js`. It adds `doctors.slug` (backfilled from each doctor's name), and makes `patients.password` and `patients.address_id` nullable. It is safe to run again.
5. Start the server from `backend/` with `npm start`.

## Authentication and Access Control

- Patient signup and login (`/api/patients/signup`, `/api/patients/login`) and doctor login (`/api/doctors/login`) set an httpOnly `access_token` cookie. Doctors cannot sign up; their accounts are created by the creator. API clients can instead send `Authorization: Bearer <token>`.
- Admin login uses the same login endpoints with `ADMIN_EMAIL` and the password that matches `ADMIN_PASSWORD_HASH`. It redirects to the creator dashboard at `/admin`. The dashboard is not linked from the navigation; the creator opens `/admin` directly.
- Creator dashboard (`/admin`, admin only): add doctor accounts with a temporary password, reset a doctor's password, remove doctors, and view and remove patients, appointments and specialties.
- Roles:
  - **Public:** patient signup and login, doctor login, doctor directory and search, specialties, addresses, and reviews by doctor.
  - **Owner or admin:** a patient's or doctor's own account, and appointments or reviews for that user.
  - **Admin only:** listing all patients, creating patients or doctors, deleting doctors, specialty, address, and doctor-specialty changes, and appointment deletes.
- Unauthenticated requests get `401`. Requests from the wrong role or a non-owner get `403`.
- Login failures return the same `401 Invalid email or password` for unknown emails and wrong passwords, so accounts cannot be enumerated.
- Security headers come from `helmet` with a Content Security Policy that allows only this app and the listed CDNs. State-changing requests whose `Origin` host differs from `Host` get `403`.
- Login, signup and guest booking are rate limited per IP (20 login attempts and 60 submissions per 15 minutes). Behind a proxy, set `TRUST_PROXY`.
- Security events (logins, booking creation, appointment changes and deletes, QR verification) are written to the `AuditLogs` table with ids, role, action and IP only. Patient names and medical details are never logged or put in URLs, QR codes or WhatsApp messages.
- Public booking (`/book/:slug`) needs no account. A guest patient record is created with no password, so guests cannot log in. If the email already belongs to a registered account, the booking is refused with `409` and the person is asked to log in.

## User Interface

- User-facing pages use Bootstrap 5.3.2 through the shared `backend/views/partials/head.ejs` and `foot.ejs`. Pass `title` to the head partial to set the page title.
- Shared styles are in `frontend/public/styles/custom.css`. Shared behavior is in `frontend/public/scripts/app.js`: while a form submits, its submit button is disabled and shows "Please wait...". Add `data-no-loading` to a form to opt out.
- Pages converted: home, patient and doctor login, creator dashboard, doctor dashboard, patient dashboard, public booking and confirmation, QR verification, and the doctor and patient appointment lists. Tables turn into cards on mobile. The appointment lists show an empty state when there are no appointments.
- Admin and CRUD pages (`create*`, `update*`, `detail*`, `header.ejs`, `menu.ejs`) are unchanged and still use Bootstrap 4.
- Language: English and Arabic are supported. The public pages (home, login, and the shared nav and footer) are translated. Arabic switches the page to right-to-left with Bootstrap RTL and the Cairo font. Strings live in `backend/locales/en.json` and `backend/locales/ar.json`. The `lang` cookie is set by `GET /lang/:code?next=<local path>` (see `backend/utils/i18n.js`). Other pages are still English.
- Luxury React frontend: `frontend/web/` (React 18 + Vite + react-router) is served at `/app/` beside the server-rendered pages. It has its own English/Arabic switch and is mobile-friendly. It reads only the public JSON endpoints `GET /api/public/doctors` (id and name only) and `GET /api/public/specialties`.
- Develop the React app with `npm install` then `npm run dev` in `frontend/web/` (Vite proxies `/api` to `localhost:3001`). Build with `npm run build`. The Docker frontend image builds it in a first stage and copies `dist` to `/usr/share/nginx/html/app/`.

## Testing

- Run `npm test` in `backend/`. It uses Node's built-in test runner (`node:test`, Node 18+), so no extra packages are needed.
- Tests in `backend/tests/` cover the appointment status rules, WhatsApp phone normalization and links, and JWT token reading and verification. They do not need MySQL.
- Double-booking and the database-backed flows are not covered by `npm test`. Check them against a running server with the database.

## Docker and Deployment

The project is split into three folders:

- `backend/`: the Express app (`index.js`, routes, services, models, EJS views, tests) and its `Dockerfile`. Its `db/configSqlz.js` holds the Sequelize connection.
- `frontend/`: static files in `frontend/public/` (CSS, JS, images), plus `nginx.conf` and its `Dockerfile`.
- `database/`: `appointmens_booking.sql`, the schema and seed data.

The stack has three services, defined in `docker-compose.yml`:

- `mysql`: MySQL 8.0. On first start with an empty volume it imports `database/appointmens_booking.sql`.
- `backend`: the Express app (`backend/Dockerfile`), port 3001 inside the network only.
- `frontend`: nginx (`frontend/Dockerfile`, `frontend/nginx.conf`). It serves `frontend/public/` directly and proxies all other requests to the backend. Published on `HTTP_PORT` (default 8080).

Run it:

1. Create `.env` in the project root (or export the variables) with at least:
   - `MYSQL_ROOT_PASSWORD`
   - `DB_PASS` (password for the app MySQL user)
   - `JWT_SECRET` (32+ characters)
   - Optional: `DB_USER` (default `appuser`), `HTTP_PORT`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `DEFAULT_COUNTRY_CODE`
2. Run `docker compose up -d --build`.
3. Open `http://localhost:8080`.
4. Stop with `docker compose down`. Add `-v` to also delete the MySQL volume, which makes the next start re-import the dump.

Notes:

- `NODE_ENV` defaults to `development`. The login cookie is `secure` only when `NODE_ENV=production`. Set it to `production` only when the site is served over HTTPS, otherwise browsers will not send the cookie.
- The backend sets `TRUST_PROXY=1`, so it reads the client IP and protocol from nginx's `X-Forwarded-*` headers. Do not expose port 3001 directly.
- The dump is only imported into an empty volume. Later schema changes need a migration in `backend/db/`.

### CI/CD

`.github/workflows/ci.yml` runs on pushes to `main`, on pull requests, and manually:

1. **test**: `npm ci` and `npm test` in `backend/`.
2. **smoke** (after test): builds and starts the compose stack, checks that `/api/doctors` returns 200 through nginx and that static assets are served, then runs `docker compose down -v`.
3. **publish** (`main` pushes only, after both jobs pass): builds and pushes `ghcr.io/<owner>/<repo>/backend` (from `backend/`) and `.../frontend` (from `frontend/`), tagged with the commit SHA and `latest`. It uses the built-in `GITHUB_TOKEN`, so no extra secret is needed. The package must be visible to the deployment target.

## Used Technologies and Libraries

- [Node.js](https://nodejs.org/)
- [Express.js](https://expressjs.com/)
- [MySQL](https://www.mysql.com/) with [Sequelize](https://sequelize.org/) and [mysql2](https://www.npmjs.com/package/mysql2)
- [EJS](https://ejs.co/) with [ejs-mate](https://www.npmjs.com/package/ejs-mate) for views
- [Bootstrap](https://getbootstrap.com/) 5.3.2 for user-facing pages
- [JWT](https://jwt.io/)
- [bcrypt](https://www.npmjs.com/package/bcrypt)
- [express-validator](https://express-validator.github.io/docs/)
- [qrcode](https://www.npmjs.com/package/qrcode) for booking and check-in QR codes
- [dotenv](https://www.npmjs.com/package/dotenv)

## Known Limitations

- `routes/appointment.route.js` has a duplicate `module.exports`.
- `/book/:slug` has no CSRF protection or rate limiting. A `409` on a registered email reveals that an account exists.
- The WhatsApp default country code (`DEFAULT_COUNTRY_CODE`) must be set for your clinic. Numbers are not checked against WhatsApp.
- Doctor and patient profile updates require the password to be re-sent.
- `npm audit` reports findings that have not been reviewed.

## API Endpoints

The API includes the following endpoints:

- `/api/patients`: for managing patients
- `/api/doctors`: for managing doctors
- `/api/addresses`: for managing addresses
- `/api/doctorSpecialties`: for managing doctor specialties
- `/api/appointments`: for managing appointments
- `/api/reviews`: for managing reviews

Access levels: "admin" means an admin session or token. "owner" means the patient or doctor whose id is in the path (or body), or an admin. Unauthenticated requests get 401; wrong-user requests get 403. Deletes also accept `POST /.../<delete-path>` for the HTML forms.

### Public Booking

- Booking page: `GET /book/:slug` (public). Each doctor has a slug such as `dr-john-doe` (a `-2`, `-3` suffix is added when the name is taken). Unknown slugs get `404`.
- Book: `POST /book/:slug` (public) with `first_name`, `last_name`, `email`, `phone_number` (8 digits), `date_of_birth`, `appointment_datetime` (future, local time) and an optional `reason`. The appointment is created as `pending` for the clinic to confirm.
- Errors: `400` for invalid input (the form is shown again with the values kept), `404` for an unknown doctor, `409` if the slot is taken or the email belongs to a registered account.

### Patients

- Retrieve All Patients: `GET /api/patients` (admin)
- Retrieve Patient by ID: `GET /api/patients/id/:id` (owner)
- Retrieve Patient by Name: `GET /api/patients/name/:first_name/:last_name` (admin)
- Retrieve Patient by Phone Number: `GET /api/patients/phone/:phone_number` (admin)
- Retrieve Patient by Email: `GET /api/patients/email/:email` (admin)
- Create a New Patient: `POST /api/patients/create` (admin, PatientValidator)
- Sign Up: `POST /api/patients/signup` (public, PatientValidator; requires an existing `address_id`)
- Login: `POST /api/patients/login` (redirects to the patient dashboard on success)
- Patient Dashboard: `GET /api/patients/dashboard/:id` (owner patient or admin). Shows upcoming counts, upcoming pending and scheduled appointments with the doctor's name and Update and Send WhatsApp links, and a past and canceled list.
- Update Patient: `POST /api/patients/updateAccount` (owner, PatientValidator; password must be re-sent)
- Delete Patient: `DELETE /api/patients/deleteAccount/:id` (owner); returns 409 if the patient has appointments

### Doctors

- Retrieve All Doctors: `GET /api/doctors` (public)
- Retrieve Doctor by ID: `GET /api/doctors/account/:id` (owner)
- Retrieve Doctor by Name: `GET /api/doctors/name/:first_name/:last_name` (public)
- Retrieve Doctor by Phone Number: `GET /api/doctors/phone/:phone_number` (public)
- Retrieve Doctor by Email: `GET /api/doctors/email/:email` (public)
- Create a New Doctor: `POST /api/doctors/create` (admin, DoctorValidator)
- Doctor accounts are created only by the creator in the dashboard: `POST /admin/doctors` (admin, DoctorValidator; requires `clinic_address_id`, optional `specialty`). There is no public doctor signup.
- Login: `POST /api/doctors/login` (redirects to the doctor dashboard on success)
- Booking QR: `GET /api/doctors/booking-qr/:id` (owner doctor or admin). Returns a PNG of the `/book/:slug` link to print or share. Add `?format=svg` for SVG.
- Doctor Dashboard: `GET /api/doctors/dashboard/:id` (owner doctor or admin). Shows today's counts (pending, scheduled, completed, excluding canceled), today's appointments, and the next 20 upcoming pending or scheduled appointments, with Update and Send WhatsApp links.
- Update Doctor: `PUT /api/doctors/account/:id` (owner, DoctorValidator; password must be re-sent)
- Delete Doctor: `DELETE /api/doctors/account/:id` (admin); returns 409 if the doctor has appointments

### Addresses

- Retrieve All Addresses: `GET /api/addresses` (public)
- Retrieve Address by ID: `GET /api/addresses/id/:id` (public)
- Retrieve Address by Street: `GET /api/addresses/street/:street_address` (public)
- Retrieve Address by City: `GET /api/addresses/city/:city` (public)
- Retrieve Address by Country: `GET /api/addresses/country/:country` (public)
- Create a New Address: `POST /api/addresses` (admin, AddressValidator)
- Update Address: `PUT /api/addresses/id/:id` (admin, AddressValidator)
- Delete Address: `DELETE /api/addresses/id/:id` (admin)

### Doctor Specialties

- Retrieve All Doctor Specialties: `GET /api/doctorSpecialties` (public)
- Retrieve Doctor Specialty by ID: `GET /api/doctorSpecialties/id/:id` (public)
- Retrieve Doctor Specialty by Doctor ID: `GET /api/doctorSpecialties/doctor/:doctor_id` (public)
- Retrieve Doctor Specialty by Specialty ID: `GET /api/doctorSpecialties/specialty/:specialty_id` (public)
- Create a New Doctor Specialty: `POST /api/doctorSpecialties` (admin)
- Update Doctor Specialty: `PUT /api/doctorSpecialties/id/:id` (admin)
- Delete Doctor Specialty: `DELETE /api/doctorSpecialties/id/:id` (admin)

### Specialties

- Retrieve All Specialties: `GET /api/specialties` (public)
- Retrieve Specialty by ID: `GET /api/specialties/id/:id` (public)
- Retrieve Specialty by Name: `GET /api/specialties/name/:name` (public)
- Create a New Specialty: `POST /api/specialties/create` (admin, SpecialtyValidator)
- Update Specialty: `PUT /api/specialties/update` (admin, SpecialtyValidator)
- Delete Specialty: `DELETE /api/specialties/id/:id` (admin)

### Appointments

- Retrieve All Appointments: `GET /api/appointments` (admin)
- Retrieve Appointment by ID: `GET /api/appointments/id/:id` (doctor or patient participant)
- Retrieve Appointment by Doctor ID: `GET /api/appointments/doctor/:doctor_id` (owner doctor)
- Retrieve Appointment by Patient ID: `GET /api/appointments/patient/:patient_id` (owner patient)
- Retrieve Appointment by Status: `GET /api/appointments/status/:status` (admin)
- Retrieve Appointment by Date: `GET /api/appointments/date/:appointment_datetime` (admin)
- Create a New Appointment (patient): `POST /api/appointments/create` (patient, AppointmentValidator)
- Create a New Appointment (doctor): `POST /api/appointments/drCreate` (doctor, AppointmentValidator)
- Update Appointment: `PUT /api/appointments/update` (doctor or patient participant, AppointmentValidator)
- Delete Appointment: `DELETE /api/appointments/delete/:id` (admin)
- Send WhatsApp: `GET /api/appointments/whatsapp/:id` (doctor or patient participant). Redirects to a prefilled `wa.me` link for the other participant; the user presses Send in their own WhatsApp. Admins must add `?to=doctor` or `?to=patient`. Each link is logged.
- WhatsApp log: `GET /api/appointments/notifications` (admin)
- Check-in QR: `GET /api/appointments/qr/:id` (doctor or patient participant). Returns a PNG of a link to the verify page. Add `?format=svg` for SVG.
- Verify appointment: `GET /api/appointments/verify/:token` (owner doctor or admin). Shows the appointment details for a signed token. Other doctors and patients get 403; a tampered, wrong-purpose, or expired token gets 400.

WhatsApp notes:
- Uses the existing `phone_number` of the doctor or patient. No API is called.
- Set `DEFAULT_COUNTRY_CODE` in `.env` so 8-digit local numbers become international. Numbers that cannot be normalized return 422.

Appointment rules:
- Statuses: `pending`, `scheduled`, `canceled`, `completed`. New appointments may only be created as `pending` or `scheduled` (default `pending`).
- Allowed transitions: `pending` → `scheduled` or `canceled`; `scheduled` → `completed` or `canceled`. `completed` and `canceled` are final. Invalid transitions return 409.
- Patients may only change their own appointment to `canceled` (other status changes return 403). Only doctors and admins can confirm or complete.
- A doctor cannot have two active (`pending` or `scheduled`) appointments at the same date and time. A conflicting create or update returns 409. Canceled or completed slots are free to rebook.
- Appointment times are matched exactly to the second; there is no fixed slot length.

QR code notes:
- Check-in QR codes link to a verify token signed with `JWT_SECRET`. The token has a `purpose` claim, so login tokens cannot be used to verify appointments.
- A verify token expires when the appointment time passes. After that the verify page returns 400.
- The QR link uses the request's protocol and host. Behind a reverse proxy, configure the proxy to pass the correct host.

### Reviews

- Retrieve All Reviews: `GET /api/reviews` (admin)
- Retrieve Review by ID: `GET /api/reviews/id/:id` (public)
- Retrieve Reviews by Doctor ID: `GET /api/reviews/doctor/:doctor_id` (public)
- Retrieve Reviews by Patient ID: `GET /api/reviews/patient/:patient_id` (owner patient)
- Retrieve Reviews by Doctor ID and Patient ID: `GET /api/reviews/doctor/:doctor_id/patient/:patient_id` (public)
- Retrieve Reviews by Rating: `GET /api/reviews/rating/:rating` (public)
- Create a New Review: `POST /api/reviews/createReview` (owner patient, reviewValidator)
- Update Review: `PUT /api/reviews/id/:id` (review author, reviewValidator)
- Delete Review: `DELETE /api/reviews/id/:id` (review author)

