import React, { useRef } from 'react';
import { portfolioService } from '../../services/portfolioService';
import { MATERIAL_ACCEPT, ALLOWED_MATERIAL_EXTENSIONS, getFileType } from '../../constants/fileTypes';
import { formatSize } from '../../utils/formatters';
import styles from './MaterialsUpload.module.css';

export default function MaterialsUpload({
  newMaterials = [],
  setNewMaterials,
  existingFiles = [],
  portfolioId = null,
  onFileDeleted = null,
}) {
  const inputRef = useRef();
  const safeNewMaterials = Array.isArray(newMaterials) ? newMaterials : [];
  const safeExisting = Array.isArray(existingFiles) ? existingFiles : [];

  const handleFiles = (e) => {
    const files = Array.from(e.target.files);
    const items = files.map(f => {
      const ext = '.' + f.name.split('.').pop().toLowerCase();
      return ALLOWED_MATERIAL_EXTENSIONS.includes(ext)
        ? { file: f, error: null }
        : { file: f, error: 'Формат не поддерживается. Используйте JPEG, PNG, GIF, WebP, MP4, WebM или MOV' };
    });
    setNewMaterials(prev => [...(prev || []), ...items]);
    e.target.value = '';
  };

  const removeExisting = async (fileId) => {
    try {
      await portfolioService.deleteFile(portfolioId, fileId);
      onFileDeleted?.(fileId);
    } catch (err) {
      alert(err.message);
    }
  };

  const removeNew = (idx) => {
    setNewMaterials(prev => prev.filter((_, i) => i !== idx));
  };

  const getIcon = (type) => {
    if (type === 'image') return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
    );
    if (type === 'video') return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
      </svg>
    );
    if (type === 'document') return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      </svg>
    );
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
      </svg>
    );
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div className={styles.title}>
          Дополнительные материалы
        </div>
        <div className={styles.subtitle}>Изображения и видео</div>
      </div>

      {/* Существующие файлы */}
      {safeExisting.map(f => (
        <div key={f.id} className={styles.fileRow}>
          <div className={`${styles.fileIcon} ${styles[f.file_type]}`}>
            {getIcon(f.file_type)}
          </div>
          <div className={styles.fileMeta}>
            <div className={styles.fileName}>{f.original_name}</div>
            <div className={styles.fileSub}>
              {f.file_size ? formatSize(f.file_size) : f.file_type?.toUpperCase()}
            </div>
          </div>
          <button
            className={styles.removeBtn}
            onClick={() => removeExisting(f.id)}
            title="Удалить файл">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}

      {/* Новые файлы */}
      {safeNewMaterials.map((item, i) => (
        <div key={i}
          className={`${styles.fileRow} ${item.error ? styles.fileRowError : ''}`}>
          <div className={`${styles.fileIcon} ${item.error ? styles.iconError : styles[getFileType(item.file?.name)]}`}>
            {getIcon(getFileType(item.file?.name))}
          </div>
          <div className={styles.fileMeta}>
            <div className={styles.fileName}>{item.file?.name}</div>
            {item.error
              ? <div className={styles.fileError}>{item.error}</div>
              : <div className={styles.fileSub}>{formatSize(item.file?.size)}</div>
            }
          </div>
          <button
            className={styles.removeBtn}
            onClick={() => removeNew(i)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}

      {/* Кнопка добавления */}
      <button
        className={styles.addBtn}
        onClick={() => inputRef.current?.click()}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Добавить файл
      </button>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={MATERIAL_ACCEPT}
        style={{ display: 'none' }}
        onChange={handleFiles}
      />
    </div>
  );
}
