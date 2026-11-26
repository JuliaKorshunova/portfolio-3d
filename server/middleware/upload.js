const path = require('path');
const fs   = require('fs');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

// Создаём папки если не существуют
const dirs = ['models', 'materials'];
dirs.forEach(d => {
  const dir = path.join(UPLOAD_DIR, d);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

module.exports = { UPLOAD_DIR };