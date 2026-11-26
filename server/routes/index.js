const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const { authenticate, authorize } = require('../middleware/auth');
const { UPLOAD_DIR } = require('../middleware/upload');

const AuthController = require('../controllers/AuthController');
const PortfolioController = require('../controllers/PortfolioController');
const UserController = require('../controllers/UserController');
const DisciplineController = require('../controllers/DisciplineController');
const PasswordResetController = require('../controllers/PasswordResetController');
const { query } = require('../config/db');

// ── LTI ──────────────────────────────────────────────────────
const ltiRoutes = require('./lti');
router.use('/lti', ltiRoutes);

// ============================================
// НАСТРОЙКИ РАЗМЕРОВ ФАЙЛОВ
// ============================================
const {
  MODEL_MAX_SIZE,
  MATERIAL_MAX_SIZE,
  ALLOWED_MATERIAL_EXTENSIONS,
} = require('../config/limits');

// ============================================
// UPLOAD MIDDLEWARE
// ============================================
const storage = multer.diskStorage({
  destination: (req, file, done) => {
    const subdir = file.fieldname === 'model'
      ? path.join(UPLOAD_DIR, 'models')
      : path.join(UPLOAD_DIR, 'materials');
    if (!fs.existsSync(subdir)) fs.mkdirSync(subdir, { recursive: true });
    done(null, subdir);
  },
  filename: (req, file, done) => {
    if (file.fieldname === 'model') {
    done(null, `${uuidv4()}${path.extname(file.originalname).toLowerCase()}`);
  } else {
    const ext = path.extname(file.originalname).toLowerCase();
    const nameOnly = path.basename(file.originalname, path.extname(file.originalname));
    const safeName = nameOnly.replace(/[^\w\u0400-\u04FF\s.-]/g, '').trim();
    const suffix = Date.now().toString().slice(-6);
    done(null, `${safeName}_${suffix}${ext}`);
  }
},
});

const portfolioUpload = multer({
  storage,
  limits: {
    fileSize: 200 * 1024 * 1024, // 200 MB для видео и материалов
    files: 21,
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'model') {
      const ext = path.extname(file.originalname).toLowerCase();
      if (ext !== '.glb') {
        return cb(new Error('Недопустимый формат файла. Допустимый формат: GLB.'));
      }
      cb(null, true);
    } else if (file.fieldname === 'materials') {
      const ext = path.extname(file.originalname).toLowerCase();
      const allowed = ALLOWED_MATERIAL_EXTENSIONS;
      if (!allowed.includes(ext)) {
        return cb(new Error(`Недопустимый формат файла. Допустимые форматы: JPEG, PNG, GIF, WebP, MP4, WebM, MOV`));
      }
      cb(null, true);
    } else {
      cb(null, true);
    }
  },
}).fields([
  { name: 'model', maxCount: 1 },
  { name: 'materials', maxCount: 20 },
]);

// ============================================
// ПРОВЕРКА РАЗМЕРОВ ФАЙЛОВ ПОСЛЕ ЗАГРУЗКИ
// ============================================
function checkFileSizes(req, res, next) {
  const modelFile = req.files?.model?.[0];
  if (modelFile) {
    const sizeMB = modelFile.size / 1024 / 1024;
    if (modelFile.size > MODEL_MAX_SIZE) {
      if (fs.existsSync(modelFile.path)) fs.unlinkSync(modelFile.path);
      return res.status(400).json({
        error: `Файл модели слишком большой: ${sizeMB.toFixed(1)} MB. Максимальный размер: 100 MB.`
      });
    }
    if (modelFile.size > 50 * 1024 * 1024) {
      console.log(`Большая модель: ${sizeMB.toFixed(1)} MB - обработка может занять время`);
    }
  }
  next();
}

// ============================================
// ОБРАБОТЧИК ОШИБОК MULTER
// ============================================
function handleMulterError(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Файл слишком большой. Максимальный размер: 200 MB.' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Слишком много файлов. Максимум: 1 модель + 20 материалов.' });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
}

function uploadMiddleware(req, res, next) {
  portfolioUpload(req, res, (err) => {
    if (err) return handleMulterError(err, req, res, next);
    if (req.files) {
      Object.values(req.files).flat().forEach(file => {
        file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
      });
    }
    next();
  });
}

// ============================================
// PREVIEW UPLOAD (с оптимизацией через sharp)
// ============================================
const previewUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
}).single('preview');

router.post('/portfolios/:id/preview', authenticate, (req, res) => {
  previewUpload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
    try {
      const previewDir = path.join(UPLOAD_DIR, 'previews');
      if (!fs.existsSync(previewDir)) fs.mkdirSync(previewDir, { recursive: true });
      const filename = `preview_${req.params.id}.jpg`;
      const outputPath = path.join(previewDir, filename);
      const sizeBefore = req.file.buffer.length;
      await sharp(req.file.buffer)
        .resize(600, 400, { fit: 'cover', position: 'center', withoutEnlargement: true })
        .jpeg({ quality: 82, mozjpeg: true, progressive: true })
        .toFile(outputPath);
      const sizeAfter = fs.statSync(outputPath).size;
      const reduction = (((sizeBefore - sizeAfter) / sizeBefore) * 100).toFixed(1);
      console.log(`Preview saved: ${filename} | ${(sizeBefore/1024).toFixed(0)} KB -> ${(sizeAfter/1024).toFixed(0)} KB (-${reduction}%)`);
      const previewPath = `previews/${filename}`;
      await query(`UPDATE portfolios SET preview_path = $1 WHERE id = $2`, [previewPath, req.params.id]);
      res.json({ preview_path: previewPath });
    } catch (err) {
      console.error('Preview save error:', err.message);
      res.status(500).json({ error: err.message });
    }
  });
});

// ============================================
// AUTH
// ============================================
router.post('/auth/login', AuthController.login.bind(AuthController));
router.get('/auth/me', authenticate, AuthController.getMe.bind(AuthController));
router.patch('/auth/profile', authenticate, AuthController.updateProfile.bind(AuthController));

// ============================================
// ВОССТАНОВЛЕНИЕ ПАРОЛЯ
// ============================================
router.post('/auth/forgot-password', PasswordResetController.request.bind(PasswordResetController));
router.get('/auth/reset-password/validate', PasswordResetController.validate.bind(PasswordResetController));
router.post('/auth/reset-password', PasswordResetController.reset.bind(PasswordResetController));

// ============================================
// PORTFOLIOS
// ============================================
router.get('/portfolios/students', authenticate, authorize('teacher', 'admin'), PortfolioController.getStudents.bind(PortfolioController));
router.get('/portfolios/catalog', authenticate, authorize('teacher', 'admin'), PortfolioController.getCatalog.bind(PortfolioController));
router.get('/portfolios/my', authenticate, authorize('student'), PortfolioController.getMy.bind(PortfolioController));
router.get('/portfolios/:id', authenticate, PortfolioController.getById.bind(PortfolioController));
router.post('/portfolios', authenticate, authorize('student'), uploadMiddleware, checkFileSizes, PortfolioController.create.bind(PortfolioController));
router.put('/portfolios/:id', authenticate, authorize('student'), uploadMiddleware, checkFileSizes, PortfolioController.update.bind(PortfolioController));
router.delete('/portfolios/:id/files/:fileId', authenticate, authorize('student'), PortfolioController.deleteFile.bind(PortfolioController));
router.delete('/portfolios/:id', authenticate, PortfolioController.delete.bind(PortfolioController));

// ============================================
// USERS
// ============================================
router.get('/users/meta', authenticate, UserController.getMeta.bind(UserController));
router.get('/users/:id', authenticate, authorize('admin'), UserController.getById.bind(UserController));
router.get('/users', authenticate, authorize('admin'), UserController.getAll.bind(UserController));
router.post('/users', authenticate, authorize('admin'), UserController.create.bind(UserController));
router.put('/users/:id', authenticate, authorize('admin'), UserController.update.bind(UserController));
router.delete('/users/:id', authenticate, authorize('admin'), UserController.delete.bind(UserController));

// ============================================
// DISCIPLINES
// ============================================
router.get('/disciplines', authenticate, DisciplineController.getAll.bind(DisciplineController));

router.get('/disciplines/:id/teacher', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT u.id, u.full_name FROM users u JOIN teacher_disciplines td ON td.teacher_id = u.id WHERE td.discipline_id = $1 ORDER BY u.full_name`,
      [req.params.id]
    );
    res.json(result.rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/disciplines/:id/teachers', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT u.id, u.full_name FROM users u JOIN teacher_disciplines td ON u.id = td.teacher_id WHERE td.discipline_id = $1 AND u.role = 'teacher' AND u.status = 'active' ORDER BY u.full_name`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// GROUPS
// ============================================
router.get('/groups', authenticate, async (req, res) => {
  try {
    const result = await query('SELECT id, name FROM groups ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/groups/:id/disciplines', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT d.id, d.name, COALESCE(STRING_AGG(u.full_name, ', ' ORDER BY u.full_name), '—') AS teacher_names
       FROM disciplines d JOIN group_disciplines gd ON gd.discipline_id = d.id
       LEFT JOIN teacher_disciplines td ON td.discipline_id = d.id
       LEFT JOIN users u ON u.id = td.teacher_id
       WHERE gd.group_id = $1 GROUP BY d.id, d.name ORDER BY d.name`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/groups/:id/disciplines', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { discipline_id } = req.body;
    await query(`INSERT INTO group_disciplines (group_id, discipline_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [req.params.id, discipline_id]);
    res.json({ message: 'Дисциплина добавлена' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/groups/:groupId/disciplines/:disciplineId', authenticate, authorize('admin'), async (req, res) => {
  try {
    await query(`DELETE FROM group_disciplines WHERE group_id = $1 AND discipline_id = $2`, [req.params.groupId, req.params.disciplineId]);
    res.json({ message: 'Дисциплина удалена' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/users/:id/disciplines', authenticate, authorize('admin'), async (req, res) => {
  try {
    const result = await query(
      `SELECT d.id, d.name FROM disciplines d JOIN teacher_disciplines td ON td.discipline_id = d.id WHERE td.teacher_id = $1 ORDER BY d.name`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// LTI — выбор группы студентом
// ============================================
router.post('/lti/select-group', authenticate, async (req, res) => {
  try {
    const { group_id } = req.body;
    const userId = req.user.id;
    await query(
      `UPDATE student_data SET group_id = $1 WHERE user_id = $2`,
      [group_id, userId]
    );
    res.json({ message: 'Группа сохранена' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;