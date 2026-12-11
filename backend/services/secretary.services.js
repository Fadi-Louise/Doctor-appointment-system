const Address = require('../models/address');
const Appointment = require('../models/appointment');
const Doctor = require('../models/doctor');
const DoctorSpecialty = require('../models/doctor_specialties');
const Patient = require('../models/patient');
const Specialty = require('../models/specialty');
const SurgeryType = require('../models/surgeryType');
const { audit } = require('../utils/audit');
const { canTransition, statusForDecision } = require('../utils/appointmentRules');
const { httpError, reserveSlot } = require('./appointment.services');

const getSecretaryOverview = async (req, res) => {
  try {
    const [doctors, specialties, patients, appointments, surgeryTypes] = await Promise.all([
      Doctor.findAll({
        attributes: ['id', 'first_name', 'last_name', 'first_name_ar', 'last_name_ar', 'slug', 'clinic_address_id'],
        include: [{ model: Address, attributes: ['id', 'street_address', 'city', 'country'] }],
        order: [['last_name', 'ASC'], ['first_name', 'ASC']],
      }),
      Specialty.findAll({ attributes: ['id', 'name', 'name_ar'], order: [['name', 'ASC']] }),
      Patient.findAll({
        attributes: ['id', 'first_name', 'last_name', 'email', 'phone_number', 'date_of_birth'],
        order: [['last_name', 'ASC'], ['first_name', 'ASC']],
      }),
      Appointment.findAll({
        attributes: ['id', 'doctor_id', 'patient_id', 'appointment_datetime', 'status', 'type', 'surgery_type_id'],
        include: [
          { model: Doctor, attributes: ['id', 'first_name', 'last_name', 'first_name_ar', 'last_name_ar', 'clinic_address_id'], include: [{ model: Address, attributes: ['id', 'street_address', 'city', 'country'] }] },
          { model: Patient, attributes: ['id', 'first_name', 'last_name', 'email', 'phone_number', 'date_of_birth'] },
          { model: SurgeryType, attributes: ['id', 'name_en', 'name_ar'] },
        ],
        order: [['appointment_datetime', 'DESC']],
      }),
      SurgeryType.findAll({
        attributes: ['id', 'specialty_id', 'name_en', 'name_ar'],
        include: [{ model: Specialty, attributes: ['id', 'name', 'name_ar'] }],
        order: [['name_en', 'ASC']],
      }),
    ]);

    const links = await DoctorSpecialty.findAll({ attributes: ['doctor_id', 'specialty_id'] });
    const specialtyIdsByDoctor = new Map();
    links.forEach(({ doctor_id, specialty_id }) => {
      const ids = specialtyIdsByDoctor.get(doctor_id) || [];
      ids.push(specialty_id);
      specialtyIdsByDoctor.set(doctor_id, ids);
    });

    res.json({
      doctors: doctors.map((doctor) => ({
        ...doctor.toJSON(),
        specialty_ids: specialtyIdsByDoctor.get(doctor.id) || [],
      })),
      specialties,
      patients,
      appointments,
      surgeryTypes,
    });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const createSecretaryAppointment = async (req, res) => {
  const { doctor_id, patient_id, patient, appointment_datetime } = req.body;
  const doctorId = Number(doctor_id);
  const hasExistingPatient = patient_id !== undefined && patient_id !== null && String(patient_id) !== '';
  const existingPatientId = patient_id ? Number(patient_id) : null;
  const surgeryTypeId = req.body.type === 'surgery' ? Number(req.body.surgery_type_id) : null;

  if (!Number.isInteger(doctorId) || doctorId < 1) {
    return res.status(400).json({ error: 'A valid doctor is required' });
  }
  if (!appointment_datetime || Number.isNaN(new Date(appointment_datetime).getTime())) {
    return res.status(400).json({ error: 'A valid appointment time is required' });
  }
  if (req.body.type !== 'consultation' && req.body.type !== 'surgery') {
    return res.status(400).json({ error: 'Appointment type must be consultation or surgery' });
  }
  if (hasExistingPatient && (!Number.isInteger(existingPatientId) || existingPatientId < 1)) {
    return res.status(400).json({ error: 'A valid patient is required' });
  }
  if (req.body.type === 'surgery' && (!Number.isInteger(surgeryTypeId) || surgeryTypeId < 1)) {
    return res.status(400).json({ error: 'A valid procedure is required' });
  }
  if (!hasExistingPatient) {
    const firstName = String(patient?.first_name ?? '').trim();
    const lastName = String(patient?.last_name ?? '').trim();
    const phone = String(patient?.phone_number ?? '').trim();
    const dateOfBirth = String(patient?.date_of_birth ?? '').trim();
    if (!firstName || !lastName || !phone || !dateOfBirth || Number.isNaN(new Date(dateOfBirth).getTime())) {
      return res.status(400).json({ error: 'New patient name, phone number, and valid date of birth are required' });
    }
    if (firstName.length > 200 || lastName.length > 200 || phone.length > 20) {
      return res.status(400).json({ error: 'Patient information exceeds the allowed length' });
    }
    if (patient.email && String(patient.email).length > 150) {
      return res.status(400).json({ error: 'Patient email exceeds the allowed length' });
    }
  }

  try {
    const appointment = await Appointment.sequelize.transaction(async (transaction) => {
      let patientId = existingPatientId;
      if (hasExistingPatient) {
        const foundPatient = await Patient.findByPk(patientId, { transaction, lock: true });
        if (!foundPatient) throw httpError(404, 'Patient not found');
      } else {
        const newPatient = await Patient.create({
          first_name: String(patient.first_name).trim(),
          last_name: String(patient.last_name).trim(),
          email: patient.email ? String(patient.email).trim() : null,
          phone_number: String(patient.phone_number).trim(),
          date_of_birth: String(patient.date_of_birth).trim(),
        }, { transaction });
        patientId = newPatient.id;
      }

      if (surgeryTypeId) {
        if (!Number.isInteger(surgeryTypeId) || surgeryTypeId < 1) {
          throw httpError(400, 'A valid procedure is required');
        }
        const procedure = await SurgeryType.findByPk(surgeryTypeId, { transaction });
        if (!procedure) throw httpError(404, 'Procedure not found');
        const doctorHasSpecialty = await DoctorSpecialty.findOne({
          where: { doctor_id: doctorId, specialty_id: procedure.specialty_id },
          transaction,
        });
        if (!doctorHasSpecialty) throw httpError(400, 'The selected doctor does not offer this procedure');
      }

      return reserveSlot(transaction, {
        doctor_id: doctorId,
        patient_id: patientId,
        appointment_datetime,
        status: 'scheduled',
        requireOpenSlot: true,
        surgery_type_id: surgeryTypeId,
      });
    });

    await audit(req, 'secretary.appointment.create', {
      actor: req.user,
      target: { type: 'appointment', id: appointment.id },
    });
    res.status(201).json({ id: appointment.id });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'Patient information is invalid or conflicts with an existing record' });
    }
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const decideSecretaryAppointment = async (req, res) => {
  const appointmentId = Number(req.params.id);
  const status = statusForDecision(req.body.decision);
  if (!Number.isInteger(appointmentId) || appointmentId < 1) {
    return res.status(400).json({ error: 'A valid appointment id is required' });
  }
  if (!status) return res.status(400).json({ error: 'decision must be accept or decline' });

  try {
    await Appointment.sequelize.transaction(async (transaction) => {
      const appointment = await Appointment.findByPk(appointmentId, { transaction, lock: true });
      if (!appointment) throw httpError(404, 'Appointment not found');
      if (appointment.status !== 'pending') {
        throw httpError(409, `Only pending requests can be decided, this one is ${appointment.status}`);
      }
      if (!canTransition(appointment.status, status)) {
        throw httpError(409, `An appointment cannot change from ${appointment.status} to ${status}`);
      }
      await appointment.update({ status }, { transaction });
    });

    await audit(req, 'secretary.appointment.decision', {
      actor: req.user,
      target: { type: 'appointment', id: appointmentId },
    });
    res.json({ id: appointmentId, status });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getSecretaryOverview,
  createSecretaryAppointment,
  decideSecretaryAppointment,
};
