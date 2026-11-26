/**
 * Форматирует дату в читаемый вид
 * Пример: "12 апреля 2026, 04:03"
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString('ru-RU', {
      day:    'numeric',
      month:  'long',
      year:   'numeric',
      hour:   '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

/**
 * Форматирует размер файла
 * Пример: "1.4 МБ"
 */
export function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024)           return `${bytes} Б`;
  if (bytes < 1024 * 1024)    return `${(bytes / 1024).toFixed(1)} КБ`;
  if (bytes < 1024 ** 3)      return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
  return `${(bytes / 1024 ** 3).toFixed(1)} ГБ`;
}

/**
 * Определяет тип файла по расширению
 */
export function getFileType(filename) {
  if (!filename) return 'other';
  const ext = filename.split('.').pop()?.toLowerCase();
  if (['jpg','jpeg','png','gif','webp','bmp','svg'].includes(ext)) return 'image';
  if (['mp4','webm','mov','avi','mkv'].includes(ext))              return 'video';
  if (['pdf','doc','docx','xls','xlsx','ppt','pptx','txt'].includes(ext)) return 'document';
  return 'other';
}
