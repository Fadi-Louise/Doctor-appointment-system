const QRCode = require('qrcode');
const jwt = require('jsonwebtoken');
const { getSecret } = require('./auth');

const VERIFY_PURPOSE = 'appointment-verify';

const qrPng = (text) => QRCode.toBuffer(text, { type: 'png', width: 320, margin: 2 });
const qrSvg = (text) => QRCode.toString(text, { type: 'svg', width: 320, margin: 2 });

// Signed token for an appointment. It expires when the appointment time passes.
const signVerificationToken = (appointment) => jwt.sign(
  {
    appointment_id: appointment.id,
    purpose: VERIFY_PURPOSE,
    exp: Math.floor(new Date(appointment.appointment_datetime).getTime() / 1000),
  },
  getSecret()
);

// Throws if the token is invalid, tampered with, expired, or for another purpose
const readVerificationToken = (token) => {
  const payload = jwt.verify(token, getSecret());
  if (payload.purpose !== VERIFY_PURPOSE) {
    throw new jwt.JsonWebTokenError('wrong token purpose');
  }
  return payload;
};

module.exports = { qrPng, qrSvg, signVerificationToken, readVerificationToken };
