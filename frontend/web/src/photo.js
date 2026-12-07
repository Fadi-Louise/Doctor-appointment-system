export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_ACCEPT = PHOTO_TYPES.join(',');

// Returns a translation key describing why the file cannot be uploaded, or null when it is fine
export function photoProblem(file) {
  if (!PHOTO_TYPES.includes(file.type)) return 'photo.typeError';
  if (file.size > PHOTO_MAX_BYTES) return 'photo.sizeError';
  return null;
}
