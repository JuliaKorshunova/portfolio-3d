require('dotenv').config();

// Принудительно IPv4 для всего приложения
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Trust proxy (для туннелей localtunnel/cloudflare) ─────────
app.set('trust proxy', true);

// ── Middleware ────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// ⭐ УВЕЛИЧИВАЕМ ЛИМИТЫ ДЛЯ ВИДЕО (200 MB)
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ extended: true, limit: '200mb' }));

// ── Обход капчи localtunnel ───────────────────────────────────
app.use((req, res, next) => {
  res.setHeader('bypass-tunnel-reminder', 'true');
  next();
});

// ── Статика для загруженных файлов (без maxAge, только ETag) ──
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use('/uploads', express.static(UPLOAD_DIR, {
  etag: true,           // Генерирует ETag на основе содержимого файла
  lastModified: true,   // Отправляет Last-Modified заголовок
  acceptRanges: true,   // Поддержка частичных запросов (для стриминга)
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.glb')) {
      res.setHeader('Content-Type', 'model/gltf-binary');
      res.setHeader('Cache-Control', 'no-cache');
    }
    if (filePath.endsWith('.mp4')) {
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Cache-Control', 'public, max-age=31536000');
    }
    if (filePath.endsWith('.mov')) {
      res.setHeader('Content-Type', 'video/quicktime');
    }
    if (filePath.endsWith('.webm')) {
      res.setHeader('Content-Type', 'video/webm');
    }
  }
}));

// ── Маршруты API ──────────────────────────────────────────────
const routes = require('./routes');
app.use('/api', routes);

// ── Раздача React-билда ───────────────────────────────────────
const CLIENT_BUILD = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(CLIENT_BUILD)) {
  app.use(express.static(CLIENT_BUILD));
  app.use((req, res) => {
    res.sendFile(path.join(CLIENT_BUILD, 'index.html'));
  });
}

// ── Запуск ────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Uploads: ETag + LastModified enabled (conditional caching)`);
});

// ── Проверка SMTP (не блокирует запуск) ──────────────────────
try {
  const { transporter } = require('./config/mailer');
  transporter.verify((err) => {
    if (err) console.error('SMTP error:', err.message);
    else     console.log('SMTP connected');
  });
} catch (err) {
  console.warn('SMTP not configured:', err.message);
}