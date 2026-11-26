module.exports = {
  MODEL_MAX_SIZE: 100 * 1024 * 1024, // 100 MB

  MATERIAL_MAX_SIZE: 200 * 1024 * 1024, // 200 MB для видео и картинок

  ALLOWED_MODEL_EXTENSIONS: ['.glb'],
  ALLOWED_MATERIAL_EXTENSIONS: [
    '.jpg', '.jpeg', '.png', '.gif', '.webp',
    '.mp4', '.webm', '.mov',
  ],
};