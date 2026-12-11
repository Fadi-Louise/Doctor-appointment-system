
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
    ADMIN_USERNAME=admin
    ADMIN_EMAIL=admin@example.com
    ADMIN_PASSWORD_HASH=bcrypt-hash-of-admin-password
    SECRETARY_USERNAME=secretary
    SECRETARY_PASSWORD_HASH=bcrypt-hash-of-secretary-password
    ```

    The server will not start without `JWT_SECRET`. Create the database by importing `database/hospital_booking.sql`. Set `DB_SYNC=true` only if you want Sequelize to create missing tables from the models instead (it is off by default, because the SQL file already defines the schema).

4. If your database was created before the hospital update, run the one-time migration once from `backend/`: `node db/migrate-hospital.js`. It drops the old `reviews` table, adds the doctor profile and photo columns, creates the hospital gallery and log tables, merges duplicate specialties, and adds the missing unique keys. It stops without changing anything if two doctors share an email, so fix those first. It is safe to run again.
5. If your database was created before doctors could set their own hours, run `node db/migrate-availability.js` once from `backend/`. It creates the `doctor_availability` table and gives doctors who have no hours Monday to Friday, 09:00 to 17:00 (30-minute visits) as a starting point. It is safe to run again.
6. If your database was created before surgery booking, run `node db/migrate-surgery.js` once from `backend/`. It creates the `surgery_types` table, adds `type` and `surgery_type_id` to `appointments`, and loads the catalog of 9 surgeries (English and Arabic). It is safe to run again.
6a. If your database was created before username sign-in, run `node db/migrate-username.js` once from `backend/` (in Docker: `docker compose exec -T backend node db/migrate-username.js`). It adds `doctors.username` (unique) and fills it from each doctor's name, for example `john.doe`. It is safe to run again.
6b. If your database was created before Arabic names, run `node db/migrate-arabic-names.js` once from `backend/` (in Docker: `docker compose exec -T backend node db/migrate-arabic-names.js`). It adds the optional Arabic columns for doctor names, degrees and bio and for specialty names, and fills them for the two sample doctors and three sample specialties. It is safe to run again.
6c. If your database was created before the expanded department directory, run `node db/migrate-specialties.js` once from `backend/` (in Docker: `docker compose exec -T backend node db/migrate-specialties.js`). It adds the hospital's listed departments without creating procedure offerings. It is safe to run again.
6d. If your database was created before manager-created secretary accounts, run `node db/migrate-secretaries.js` once from `backend/` (in Docker: `docker compose run --rm backend node db/migrate-secretaries.js`). It creates the secretary account table. It is safe to run again.
7. Start the server from `backend/` with `npm start`.

## Authentication and Access Control

- Doctor login (`/api/doctors/login`) sets an httpOnly `access_token` cookie. Doctors sign in with a **username** (default `first.last`, editable by the admin; the email is still accepted) and cannot sign up; their accounts are created by the creator. The admin resets a doctor's password in Admin → Doctors → **Reset password** (it can generate a strong one). API clients can instead send `Authorization: Bearer <token>`. Patients have no accounts: they book on the public site.
- Admin login uses the same login endpoint with `ADMIN_USERNAME` (default `admin`; `ADMIN_EMAIL` also works) and the password that matches `ADMIN_PASSWORD_HASH`. It redirects to the admin dashboard at `http://localhost:8080/app/admin`; an **Admin** link also appears in the navigation once signed in as admin. The admin has no database row, so it cannot be used as a patient or doctor.
- Secretary login uses the same endpoint with `SECRETARY_USERNAME` (default `secretary`) and the password matching `SECRETARY_PASSWORD_HASH`. The secretary account is disabled until a hash is configured; it redirects to `/app/secretary`. The secretary dashboard can review appointment contact/scheduling details across clinics, book open slots for existing or new patients, and accept or decline pending requests. It does not expose medical records or appointment reasons.
- The hospital manager creates secretary profiles in Admin → **Secretaries** with a name, username and password. Passwords are stored as bcrypt hashes; the manager can edit the profile, reset its password, or remove it. The environment-configured secretary login remains available as a fallback.
- Admin dashboard (`/app/admin`, admin only, backed by `GET /api/admin/overview`) has tabs for:
  - **Doctors:** create accounts with a temporary password, reset passwords, edit name, phone and clinic, remove doctors, and manage specialties and clinics.
  - **Appointments:** see every appointment, change its status, delete it.
  - **Patients:** search, edit, delete (blocked while a patient still has appointments).
  - **Surgeries:** edit names, summaries, duration and hospital stay.
  - **Photos:** upload or delete hospital gallery photos (`/api/admin/hospital-photos`).
  - **Logs:** the latest WhatsApp notices and audit log (`GET /api/admin/logs`).
  - Other endpoints: `PUT /api/admin/doctors/:id`, `PUT`/`DELETE /api/admin/patients/:id`, `PUT /api/admin/appointments/:id/status`, `DELETE /api/admin/appointments/:id`, `PUT /api/admin/surgery-types/:id`.
- Doctor booking alerts: signed-in doctors and the admin see a bell in the header with the number of pending requests, a dropdown listing them, and a banner under the header when a new one arrives. The check runs every 15 seconds for doctors and every 30 seconds for the admin. With **Enable sound** on (in the bell or on the doctor dashboard), it plays a chime (use **Test sound** to check it), and **Enable pop-ups** adds a desktop notification. Alerts only work while the platform is open in a browser tab, and browsers require a click to allow sound, so the toggle starts off on every page load.
- Arabic names: in Arabic mode the site shows each doctor's Arabic name, degrees, bio and the Arabic specialty name when they exist, and falls back to the English value otherwise. Admins enter Arabic names when creating or editing a doctor and Arabic specialty names in the specialty manager; doctors enter Arabic degrees and bio in their profile. Patient names are shown exactly as typed.
- Doctors edit their own degrees, bio and profile photo (`PUT /api/doctors/account/:id/profile`, `POST /api/doctors/account/:id/photo`). Doctors also upload medical records (images, PDF and Word files) for their appointments.
- Doctors set the days and times they are open in the dashboard's **Opening hours** panel (`GET`/`PUT /api/doctors/account/:id/availability`): several periods per weekday and a visit length (10 to 120 minutes). Patients only see those times, and the server rejects bookings outside them.
- Roles:
  - **Public:** doctor directory with degrees, bio and photo, specialties, each doctor's open and taken times per day, hospital gallery, and public booking.
  - **Owner or admin:** a doctor's own account, profile, photo, dashboard and records.
  - **Admin only:** creating or deleting doctors, specialty, address, and doctor-specialty changes, appointment deletes, and hospital gallery changes.
  - **Secretary only:** read-only patient and appointment scheduling information, booking into a doctor's published open slots, and deciding pending requests. Medical records and clinical appointment reasons are excluded.
- Unauthenticated requests get `401`. Requests from the wrong role or a non-owner get `403`.
- Login failures return the same `401 Invalid email or password` for unknown emails and wrong passwords, so accounts cannot be enumerated.
- Security headers come from `helmet` with a Content Security Policy that allows only this app and the listed CDNs. State-changing requests whose `Origin` host differs from `Host` get `403`.
- Login and guest booking are rate limited per IP (20 login attempts and 60 submissions per 15 minutes). Behind a proxy, set `TRUST_PROXY`.
- Security events (logins, booking creation, appointment changes and deletes, QR verification, photo changes) are written to the `audit_logs` table with ids, role, action and IP only. Patient names and medical details are never logged or put in URLs, QR codes or WhatsApp messages.
- Public booking (`/book/:slug`) needs no account. Booked times are shown in red as taken, so two patients cannot book the same slot.

## User Interface

- Luxury React frontend: `frontend/web/` (React 18 + Vite + react-router) is served at `/app/`. Every page is React and reads JSON from the API. It has an English/Arabic switch (Arabic is right-to-left), a mobile-first layout, and the design lives in `frontend/web/src/styles.css`.
- Pages: home, doctor directory, public booking (`/app/book/:slug`), sign in and patient signup, patient and doctor dashboards, appointment details (with a review form for completed visits), the creator dashboard (`/app/admin`), and check-in verification (`/app/verify/:token`, opened by the appointment QR for doctors).
- The backend only returns JSON. Login and signup responses include a `redirect` path that the React app follows.
- Develop the React app with `npm install` then `npm run dev` in `frontend/web/` (Vite proxies `/api` to `localhost:3001`). Build with `npm run build`. The Docker frontend image builds it in a first stage and copies `dist` to `/usr/share/nginx/html/app/`.

## Testing

- Run `npm test` in `backend/`. It uses Node's built-in test runner (`node:test`, Node 18+), so no extra packages are needed.
- Tests in `backend/tests/` cover the appointment status rules, WhatsApp phone normalization and links, and JWT token reading and verification. They do not need MySQL.
- Double-booking and the database-backed flows are not covered by `npm test`. Check them against a running server with the database.

## Docker and Deployment

The project is split into three folders:

- `backend/`: the Express JSON API (`index.js`, routes, services, models, tests) and its `Dockerfile`. Its `db/configSqlz.js` holds the Sequelize connection.
- `frontend/`: `web/` (the React app) plus `nginx.conf` and its `Dockerfile`.
- `database/`: `hospital_booking.sql`, the schema and seed data.

The stack has three services, defined in `docker-compose.yml`:

- `mysql`: MySQL 8.0. On first start with an empty volume it imports `database/hospital_booking.sql`. It is published on `127.0.0.1:3307` only, so MySQL Workbench can connect with host `127.0.0.1`, port `3307`, user `root` and `MYSQL_ROOT_PASSWORD`. A separate local MySQL on port 3306 is a different database.
- `backend`: the Express app (`backend/Dockerfile`), port 3001 inside the network only.
- `frontend`: nginx (`frontend/Dockerfile`, `frontend/nginx.conf`). It serves the React build under `/app/` and proxies all other requests to the backend. Published on `HTTP_PORT` (default 8080).

Run it:

1. Create `.env` in the project root (or export the variables) with at least:
   - `MYSQL_ROOT_PASSWORD`
   - `DB_PASS` (password for the app MySQL user)
   - `JWT_SECRET` (32+ characters)
   - Optional: `DB_USER` (default `appuser`), `HTTP_PORT`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `DEFAULT_COUNTRY_CODE`, `HOSPITAL_TZ` (default `Asia/Damascus`, the timezone used for booking times)
2. Run `docker compose up -d --build`. The project is named `medsync-hospital`, so it appears as one group in Docker Desktop. A local `.env` with working values is git-ignored.
3. Open `http://localhost:8080/app` (admin login: `ADMIN_USERNAME` and the password you hashed into `ADMIN_PASSWORD_HASH`).
4. Stop with `docker compose down`. Add `-v` to also delete the MySQL volume, which makes the next start re-import the dump.

Notes:

- `NODE_ENV` defaults to `development`. The login cookie is `secure` only when `NODE_ENV=production`. Set it to `production` only when the site is served over HTTPS, otherwise browsers will not send the cookie.
- The backend sets `TRUST_PROXY=1`, so it reads the client IP and protocol from nginx's `X-Forwarded-*` headers. Do not expose port 3001 directly.
- The dump is only imported into an empty volume. Later schema changes need a migration in `backend/db/`.

### CI/CD

`.github/workflows/ci.yml` runs on pushes to `main`, on pull requests, and manually:

1. **test**: `npm ci` and `npm test` in `backend/`.
2. **smoke** (after test): builds and starts the compose stack, checks that `/api/public/doctors` returns 200 through nginx and that static assets are served, then runs `docker compose down -v`.
3. **publish** (`main` pushes only, after both jobs pass): builds and pushes `ghcr.io/<owner>/<repo>/backend` (from `backend/`) and `.../frontend` (from `frontend/`), tagged with the commit SHA and `latest`. It uses the built-in `GITHUB_TOKEN`, so no extra secret is needed. The package must be visible to the deployment target.

## Used Technologies and Libraries

- [Node.js](https://nodejs.org/)
- [Express.js](https://expressjs.com/)
- [MySQL](https://www.mysql.com/) with [Sequelize](https://sequelize.org/) and [mysql2](https://www.npmjs.com/package/mysql2)
- [React](https://react.dev/) with [Vite](https://vitejs.dev/) and [react-router](https://reactrouter.com/) for the user interface
- [JWT](https://jwt.io/)
- [bcrypt](https://www.npmjs.com/package/bcrypt)
- [express-validator](https://express-validator.github.io/docs/)
- [qrcode](https://www.npmjs.com/package/qrcode) for booking and check-in QR codes
- [dotenv](https://www.npmjs.com/package/dotenv)

## Known Limitations

- `routes/appointment.route.js` has a duplicate `module.exports`.
- `/book/:slug` has no CSRF protection or rate limiting. A `409` on a registered email reveals that an account exists.
- The WhatsApp default country code (`DEFAULT_COUNTRY_CODE`) must be set for your hospital. Numbers are not checked against WhatsApp.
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
- Book: `POST /book/:slug` (public) with `first_name`, `last_name`, `email`, `phone_number` (international format, e.g. `+963 949273589`), `date_of_birth`, `appointment_datetime` (future, local time) and an optional `reason`. The appointment is created as `pending` for the hospital to confirm.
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
- Doctor accounts are created only by the creator in the dashboard: `POST /api/admin/doctors` (admin, DoctorValidator; requires `clinic_address_id`, optional `specialty`). There is no public doctor signup.
- Login: `POST /api/doctors/login` with `{ "username", "password" }` (redirects to the doctor dashboard on success)
- Booking QR: `GET /api/doctors/booking-qr/:id` (owner doctor or admin). Returns a PNG of the `/book/:slug` link to print or share. Add `?format=svg` for SVG.
- Doctor Dashboard: `GET /api/doctors/dashboard/:id` (owner doctor or admin). Shows today's counts (pending, scheduled, completed, excluding canceled), today's appointments, the next 20 upcoming pending or scheduled appointments, and all surgery bookings.
- My patients: `GET /api/doctors/account/:id/patients` (owner doctor or admin). Lists every patient the doctor has an appointment with, with age, visit and surgery counts, and last and next visit.
- Patient file: `GET /api/doctors/account/:id/patients/:patientId` (owner doctor or admin). Patient data, appointment history with surgery and records, and the WhatsApp message log. Returns 404 if the doctor has no appointment with that patient.
- Report: `GET /api/doctors/account/:id/report?period=day|week|month&date=YYYY-MM-DD` (owner doctor or admin). Totals by status and type, unique and new patients, busiest day, appointments per day, surgeries by type, and the appointment rows. Weeks run Monday to Sunday. The dashboard can print it (save as PDF) or download it as CSV.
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

- WhatsApp draft: `GET /api/appointments/:id/whatsapp-draft?decision=accept|decline` (doctor or admin). Returns the default message as `{en, ar}`.
- Custom WhatsApp: `POST /api/appointments/:id/whatsapp` (doctor or admin, multipart). Fields `message_en`, `message_ar`, and optionally an `image` file or a `gallery_photo_id`. Returns a `wa.me` link whose text has the Arabic message, the English message, and the image link. The link is logged.
- Surgeries: `GET /api/public/surgeries` (public) lists the catalog with the surgeons of each specialty. A surgery booking is a normal public booking with `surgery_type_id`; the doctor must have the matching specialty.
- Availability: `GET /api/public/doctors/:slug/availability?date=` returns `slots`, `booked`, `passed` (times that already passed today) and `next_date` (the next day with a free slot).

WhatsApp notes:
- Uses the existing `phone_number` of the doctor or patient. No API is called.
- `wa.me` links cannot attach files, so an image is sent as a link in the message. The patient can only open it if the site is reachable from the internet. Set `PUBLIC_BASE_URL` (for example `https://hospital.example.com`) so the link does not point to `localhost`.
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

