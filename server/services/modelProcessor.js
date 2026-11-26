const sharp = require('sharp');
const fs    = require('fs');
const path  = require('path');
const gltfPipeline = require('gltf-pipeline');

// ── Подсчёт полигонов ────────────────────────────────────────
function countPolygons(gltf) {
  let count = 0;
  const meshes = gltf.meshes || [];
  meshes.forEach(mesh => {
    (mesh.primitives || []).forEach(prim => {
      if (prim.indices !== undefined) {
        const accessor = gltf.accessors[prim.indices];
        if (accessor) count += accessor.count / 3;
      }
    });
  });
  return Math.round(count);
}

// ── Draco сжатие GLB ────────────────────────────────────────

async function processModel(inputPath, outputPath) {
  const ext      = path.extname(inputPath).toLowerCase();
  const inputSize = fs.statSync(inputPath).size;
  const inputMB   = (inputSize / 1024 / 1024).toFixed(2);

  console.log('-'.repeat(50));
  console.log(`Обработка модели: ${path.basename(inputPath)}`);
  console.log(`   Формат:    ${ext}`);
  console.log(`   Размер до: ${inputMB} MB`);

  const startTime = Date.now();

  if (ext !== '.glb') {
    throw new Error(`Формат ${ext} не поддерживается. Загрузите файл в формате GLB.`);
  }

  try {
    // Читаем GLB
    const readStart = Date.now();
    const inputBuffer = fs.readFileSync(inputPath);
    console.log(`   Чтение файла: ${((Date.now() - readStart) / 1000).toFixed(2)} сек`);

    // ─── Шаг 1: Распаковка GLB → GLTF ──────────────────────────
    const t1 = Date.now();
    const gltfResult = await gltfPipeline.glbToGltf(inputBuffer);
    const gltf = gltfResult.gltf;
    console.log(`   Шаг 1 (glbToGltf): ${((Date.now() - t1) / 1000).toFixed(2)} сек`);

    // Подсчёт полигонов до обработки
    const polysBefore = countPolygons(gltf);
    console.log(`   Полигонов до обработки: ${polysBefore.toLocaleString()}`);

    // ─── Шаг 2: Сжатие текстур ─────────────────────────────────
    const t2 = Date.now();
    if (gltf.images && gltf.images.length > 0) {
      console.log(`   Текстуры: найдено ${gltf.images.length}`);
      
      let textureCount = 0;
      let totalReduction = 0;

      for (let i = 0; i < gltf.images.length; i++) {
        const img = gltf.images[i];
        if (!img.uri || !img.uri.startsWith('data:image')) continue;

        const textureStart = Date.now();
        try {
          const base64Data = img.uri.split(',')[1];
          const mimeType   = img.uri.split(';')[0].split(':')[1];
          const buffer     = Buffer.from(base64Data, 'base64');
          const sizeBefore = buffer.length;

          let compressed;
          if (mimeType === 'image/png') {
            compressed = await sharp(buffer)
              .resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
              .png({ quality: 80, compressionLevel: 9 })
              .toBuffer();
          } else if (mimeType === 'image/jpeg') {
            compressed = await sharp(buffer)
              .resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
              .jpeg({ quality: 80, mozjpeg: true })
              .toBuffer();
          } else {
            compressed = await sharp(buffer)
              .resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
              .webp({ quality: 80 })
              .toBuffer();
          }

          if (compressed.length < sizeBefore) {
            const reduction = (((sizeBefore - compressed.length) / sizeBefore) * 100).toFixed(1);
            const timeSec = ((Date.now() - textureStart) / 1000).toFixed(2);
            console.log(`   Текстура ${i + 1}: ${(sizeBefore/1024).toFixed(0)} KB → ${(compressed.length/1024).toFixed(0)} KB (-${reduction}%) [${timeSec} сек]`);
            gltf.images[i].uri = `data:${mimeType};base64,${compressed.toString('base64')}`;
            textureCount++;
            totalReduction += parseFloat(reduction);
          }
        } catch (err) {
          console.log(`   Текстура ${i + 1}: ошибка сжатия — ${err.message}`);
        }
      }
      
      if (textureCount > 0) {
        const avgReduction = (totalReduction / textureCount).toFixed(1);
        console.log(`   Итого: сжато ${textureCount} текстур, среднее сжатие ${avgReduction}%`);
      }
    } else {
      console.log(`   Текстуры: нет встроенных текстур`);
    }
    console.log(`   Шаг 2 (текстуры): ${((Date.now() - t2) / 1000).toFixed(2)} сек`);

    // ─── Шаг 3: Draco сжатие и конвертация обратно в GLB ────────
    const t3 = Date.now();
    console.log(`   Запуск Draco сжатия (compressionLevel: 7)...`);
    
    const processed = await gltfPipeline.processGltf(gltf, {
      dracoOptions: { compressionLevel: 7 },
    });
    const dracoTime = ((Date.now() - t3) / 1000).toFixed(2);
    console.log(`   Draco сжатие завершено за ${dracoTime} сек`);

    // Подсчёт полигонов после обработки
    const polysAfter = countPolygons(processed.gltf);
    console.log(`   Полигонов после обработки: ${polysAfter.toLocaleString()}`);
    
    const t4 = Date.now();
    const glbResult = await gltfPipeline.gltfToGlb(processed.gltf);
    console.log(`   Конвертация GLTF → GLB: ${((Date.now() - t4) / 1000).toFixed(2)} сек`);
    
    const t5 = Date.now();
    fs.writeFileSync(outputPath, glbResult.glb);
    console.log(`   Запись файла: ${((Date.now() - t5) / 1000).toFixed(2)} сек`);
    
    console.log(`   Шаг 3 (Draco + конвертация): ${((Date.now() - t3) / 1000).toFixed(2)} сек`);

    // Логирование результата
    const elapsed    = ((Date.now() - startTime) / 1000).toFixed(1);
    const outputSize = fs.statSync(outputPath).size;
    const outputMB   = (outputSize / 1024 / 1024).toFixed(2);
    const reduction  = (((inputSize - outputSize) / inputSize) * 100).toFixed(1);

    console.log(`   Размер после: ${outputMB} MB`);
    console.log(`   Сжатие:       ${reduction}%`);
    console.log(`   Время:        ${elapsed} сек`);

    if      (outputSize > 20 * 1024 * 1024) console.log(`   ВНИМАНИЕ: больше 20 MB`);
    else if (outputSize > 10 * 1024 * 1024) console.log(`   10-20 MB — медленно на мобильных`);
    else if (outputSize > 5  * 1024 * 1024) console.log(`   5-10 MB — нормально`);
    else                                    console.log(`   Размер оптимален`);
    console.log('-'.repeat(50));

    return {
      sizeBefore:  inputSize,
      sizeAfter:   outputSize,
      reduction:   parseFloat(reduction),
      elapsed:     parseFloat(elapsed),
      polysBefore,
      polysAfter,
    };

  } catch (err) {
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`   Ошибка (${elapsed} сек): ${err.message}`);
    console.log('-'.repeat(50));
    throw new Error(`Не удалось обработать модель: ${err.message}`);
  }
}

module.exports = { processModel };