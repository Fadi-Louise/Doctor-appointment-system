const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');

const IMAGE_EXTENSIONS = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
};

const IMAGE_MIME_TYPES = {
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
};

// Random file names so uploads cannot collide or be guessed from the original name
const imageUpload = (folder, fieldName = 'photo') => {
    const dir = path.join(UPLOADS_ROOT, folder);
    fs.mkdirSync(dir, { recursive: true });

    const upload = multer({
        storage: multer.diskStorage({
            destination: dir,
            filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + IMAGE_EXTENSIONS[file.mimetype]),
        }),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
            if (!IMAGE_EXTENSIONS[file.mimetype]) {
                return cb(new Error('Only JPEG, PNG or WebP images are allowed'));
            }
            cb(null, true);
        },
    });

    // Runs after the route's auth checks, and maps upload errors to a 400 JSON response
    return (req, res, next) => upload.single(fieldName)(req, res, (error) => {
        if (error) {
            const message = error.code === 'LIMIT_FILE_SIZE' ? 'Image is larger than 5 MB' : error.message;
            return res.status(400).json({ error: message });
        }
        next();
    });
};

const removeUploadedFile = (folder, storedName) => {
    if (!storedName) return Promise.resolve();
    return fs.promises.unlink(path.join(UPLOADS_ROOT, folder, path.basename(storedName))).catch(() => {});
};

const imagePath = (folder, storedName) => path.join(UPLOADS_ROOT, folder, path.basename(storedName));

const imageMimeType = (storedName) => IMAGE_MIME_TYPES[path.extname(storedName).toLowerCase()] || 'application/octet-stream';

module.exports = { imageUpload, removeUploadedFile, imagePath, imageMimeType, UPLOADS_ROOT };
