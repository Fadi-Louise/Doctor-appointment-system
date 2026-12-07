const HospitalPhoto = require('../models/hospitalPhoto');
const { removeUploadedFile } = require('../utils/uploads');
const { audit } = require('../utils/audit');

const HOSPITAL_PHOTO_FOLDER = 'hospital-photos';

const uploadHospitalPhoto = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Choose an image to upload' });
  }
  try {
    const caption = typeof req.body.caption === 'string' && req.body.caption.trim() ? req.body.caption.trim().slice(0, 200) : null;
    const photo = await HospitalPhoto.create({
      caption,
      stored_name: req.file.filename,
      mime_type: req.file.mimetype,
      size: req.file.size,
    });
    await audit(req, 'hospital_photo.upload', { actor: req.user, target: { type: 'hospital_photo', id: photo.id } });
    res.status(201).json({ id: photo.id, caption: photo.caption, url: `/api/public/hospital-photos/${photo.id}/file` });
  } catch (error) {
    console.error(error);
    await removeUploadedFile(HOSPITAL_PHOTO_FOLDER, req.file.filename);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteHospitalPhoto = async (req, res) => {
  try {
    const photo = await HospitalPhoto.findByPk(req.params.id);
    if (!photo) {
      return res.status(404).json({ error: 'Photo not found' });
    }
    const storedName = photo.stored_name;
    await photo.destroy();
    await removeUploadedFile(HOSPITAL_PHOTO_FOLDER, storedName);
    await audit(req, 'hospital_photo.delete', { actor: req.user, target: { type: 'hospital_photo', id: photo.id } });
    res.status(204).end();
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { uploadHospitalPhoto, deleteHospitalPhoto, HOSPITAL_PHOTO_FOLDER };
