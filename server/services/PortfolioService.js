const path = require('path');
const fs = require('fs');

const PortfolioRepository = require('../repositories/PortfolioRepository');
const FileRepository = require('../repositories/FileRepository');
const { getClient } = require('../config/db');
const { UPLOAD_DIR } = require('../middleware/upload');
const { processModel } = require('./modelProcessor');

// ── Вспомогательные ─────────────────────────────────────────

function getFileType(originalname) {
    const ext = path.extname(originalname).toLowerCase().slice(1);
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'image';
    if (['mp4', 'webm', 'mov'].includes(ext)) return 'video';
    return 'other';
}

// ── PortfolioService ─────────────────────────────────────────

class PortfolioService {

    async getMy(userId, { discipline_id } = {}) {
        return PortfolioRepository.findByStudent(userId, { discipline_id });
    }

    async getCatalog(user, filters) {
        const teacherId = user.role === 'teacher' ? user.id : null;
        return PortfolioRepository.findCatalog({ ...filters, teacherId });
    }

    async getStudents(user, filters) {
        const teacherId = user.role === 'teacher' ? user.id : null;
        return PortfolioRepository.findStudents({ ...filters, teacherId });
    }

    async getById(id) {
        return PortfolioRepository.findById(id);
    }

    async create(userId, files = {}, body = {}) {
        const { title, description, discipline_id } = body;
        if (!title?.trim()) throw new Error('Название обязательно');

        const client = await getClient();
        try {
            await client.query('BEGIN');

            const portfolio = await PortfolioRepository.create(client, {
                student_id: userId,
                title: title.trim(),
                description: description || null,
                discipline_id: discipline_id || null,
            });

            let modelStats = null;
            if (files.model?.[0]) {
                modelStats = await this._saveModel(client, portfolio.id, files.model[0]);
            }

            if (files.materials?.length) {
                for (const file of files.materials) {
                    await FileRepository.create(client, {
                        portfolio_id: portfolio.id,
                        file_type: getFileType(file.originalname),
                        file_path: `materials/${path.basename(file.path)}`,
                        original_name: file.originalname,
                        file_size: file.size,
                    });
                }
            }

            await client.query('COMMIT');
            const result = await this.getById(portfolio.id);
            if (modelStats) result.modelStats = modelStats;
            return result;
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    async update(id, userId, files = {}, body = {}) {
        const client = await getClient();
        try {
            await client.query('BEGIN');

            const { title, description, discipline_id } = body;
            const updates = {};
            if (title !== undefined) updates.title = title.trim();
            if (description !== undefined) updates.description = description;
            if (discipline_id !== undefined) updates.discipline_id = discipline_id || null;

            if (Object.keys(updates).length) {
                await PortfolioRepository.update(client, id, updates);
            }

            let modelStats = null;
            if (files.model?.[0]) {
                modelStats = await this._saveModel(client, id, files.model[0]);
            }

            if (files.materials?.length) {
                for (const file of files.materials) {
                    await FileRepository.create(client, {
                        portfolio_id: id,
                        file_type: getFileType(file.originalname),
                        file_path: `materials/${path.basename(file.path)}`,
                        original_name: file.originalname,
                        file_size: file.size,
                    });
                }
            }

            await client.query('COMMIT');
            const result = await this.getById(id);
            if (modelStats) result.modelStats = modelStats;
            return result;
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    async delete(id, userId) {
        const portfolio = await PortfolioRepository.findById(id);
        if (!portfolio) throw new Error('Портфолио не найдено');

        console.log('Deleting portfolio:', id);
        console.log('model_path:', portfolio.model_path);
        console.log('preview_path:', portfolio.preview_path);
        console.log('files:', portfolio.files);

        // Удаляем файл модели
        if (portfolio.model_path) {
            const modelPath = path.join(UPLOAD_DIR, portfolio.model_path);
            console.log('Deleting model:', modelPath, 'exists:', fs.existsSync(modelPath));
            if (fs.existsSync(modelPath)) fs.unlinkSync(modelPath);
        }

        // Удаляем превью
        if (portfolio.preview_path) {
            const previewPath = path.join(UPLOAD_DIR, portfolio.preview_path);
            if (fs.existsSync(previewPath)) fs.unlinkSync(previewPath);
        }

        // Удаляем дополнительные материалы с диска
        if (portfolio.files && portfolio.files.length > 0) {
            portfolio.files.forEach(file => {
                const filePath = path.join(UPLOAD_DIR, file.file_path);
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            });
        }

        // Удаляем запись из БД (каскадно удалятся и файлы из таблицы files)
        await PortfolioRepository.delete(id);
    }

    async deleteFile(portfolioId, fileId, userId) {
        const file = await FileRepository.findById(fileId);
        if (!file) throw new Error('Файл не найден');
        const filePath = path.join(UPLOAD_DIR, file.file_path);
        await FileRepository.delete(fileId);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    async _saveModel(client, portfolioId, modelFile) {
        console.log(`[0] НАЧАЛО _saveModel: ${new Date().toISOString()}`);
        console.log(`[1] Файл получен сервером: ${(modelFile.size / 1024 / 1024).toFixed(2)} MB, путь: ${modelFile.path}`);
        const startTime = Date.now();

        const ext = path.extname(modelFile.originalname).toLowerCase();
        const processedFilename = `${portfolioId}_processed.glb`;
        const processedPath = path.join(UPLOAD_DIR, 'models', processedFilename);

        let finalModelPath;
        let finalModelFilename;
        let modelStats = null;

        try {
            console.log(`[2] Начинаем обработку модели: ${modelFile.path} -> ${processedPath}`);
            const processStart = Date.now();

            const stats = await processModel(modelFile.path, processedPath);

            console.log(`[3] Обработка ЗАВЕРШЕНА за: ${((Date.now() - processStart) / 1000).toFixed(2)} сек`);
            console.log(`[4] Статистика модели:`, stats);

            finalModelPath = `models/${processedFilename}`;
            finalModelFilename = modelFile.originalname;
            modelStats = stats;
            console.log(`[5] Модель сохранена (обработанная): ${processedFilename}`);

        } catch (err) {
            console.log(`[6] ОШИБКА обработки (прошло ${((Date.now() - startTime) / 1000).toFixed(2)} сек):`, err.message);
            console.log(`[7] Сохраняем оригинальный файл...`);

            const originalFilename = `${portfolioId}_original${ext}`;
            const originalPath = path.join(UPLOAD_DIR, 'models', originalFilename);

            const renameStart = Date.now();
            fs.renameSync(modelFile.path, originalPath);
            console.log(`[8] Перемещение файла заняло: ${((Date.now() - renameStart) / 1000).toFixed(2)} сек`);

            finalModelPath = `models/${originalFilename}`;
            finalModelFilename = modelFile.originalname;
            console.log(`[9] Оригинальный файл сохранен: ${originalFilename}`);
        }

        // Удаляем временный файл multer если он ещё существует
        if (fs.existsSync(modelFile.path)) {
            console.log(`[10] Удаляем временный файл: ${modelFile.path}`);
            fs.unlinkSync(modelFile.path);
        }

        console.log(`[11] Обновляем БД с данными:`, {
            model_filename: finalModelFilename,
            model_path: finalModelPath,
            model_size: modelFile.size
        });

        const dbStart = Date.now();
        await PortfolioRepository.updateModel(client, portfolioId, {
            model_filename: finalModelFilename,
            model_path: finalModelPath,
            model_original_path: null,
            model_size: modelFile.size,
        });
        console.log(`[12] Обновление БД заняло: ${((Date.now() - dbStart) / 1000).toFixed(2)} сек`);

        console.log(`[13] ВСЕГО _saveModel заняло: ${((Date.now() - startTime) / 1000).toFixed(2)} сек`);
        console.log(`[14] КОНЕЦ _saveModel: ${new Date().toISOString()}`);
        console.log('---');

        return modelStats;
    }
}

module.exports = new PortfolioService();