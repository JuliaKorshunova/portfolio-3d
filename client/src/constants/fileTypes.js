export const ALLOWED_MODEL_EXTENSIONS = ['.glb'];

export const ALLOWED_MATERIAL_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.gif', '.webp',
  '.mp4', '.webm', '.mov',
];

// Лимиты только для моделей. Совпадает с server/config/limits.js
export const MODEL_LIMITS = {
  '.glb': { max: 100, label: '100 MB' },
};

export const MODEL_ACCEPT = ALLOWED_MODEL_EXTENSIONS.join(',');
export const MATERIAL_ACCEPT = ALLOWED_MATERIAL_EXTENSIONS.join(',');

export function getFileType(filename) {
  if (!filename) return 'other';
  const ext = '.' + filename.split('.').pop()?.toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) return 'image';
  if (['.mp4', '.webm', '.mov'].includes(ext))                  return 'video';
  return 'other';
}
