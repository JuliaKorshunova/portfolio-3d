import React, { useRef, useState } from 'react';
import { MODEL_ACCEPT } from '../../constants/fileTypes';
import { formatSize } from '../../utils/formatters';
import styles from './ModelUpload.module.css';

export default function ModelUpload({
  modelFile,
  existingName,
  existingSize,
  onFile,
  onReplace,
  error
}) {
  const inputRef = useRef();
  const [fileError, setFileError] = useState('');

  const handleFiles = (e) => {
    const f = e.target.files[0];
    if (!f) return;

    const ext = '.' + f.name.split('.').pop().toLowerCase();

    if (ext !== '.glb') {
      setFileError('Недопустимый формат файла. Допустимый формат: GLB.');
      e.target.value = '';
      return;
    }

    const sizeMB = f.size / 1024 / 1024;
    if (sizeMB > 100) {
      setFileError('Размер файла превышает допустимый предел. Максимум 100 МБ для 3D-модели.');
      e.target.value = '';
      return;
    }

    setFileError('');
    onFile(f);
    e.target.value = '';
  };

  if (existingName && !modelFile) {
    return (
      <>
        <div className={styles.existingRow}>
          <div className={styles.existingIconWrap}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="var(--color-primary)" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
            </svg>
          </div>
          <div className={styles.existingInfo}>
            <div className={styles.existingName}>{existingName}</div>
            {existingSize && (
              <div className={styles.existingSize}>{formatSize(existingSize)}</div>
            )}
          </div>
          <button
            className={styles.replaceBtn}
            onClick={() => inputRef.current?.click()}>
            Заменить
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={MODEL_ACCEPT}
          style={{ display: 'none' }}
          onChange={handleFiles}
        />
      </>
    );
  }

  return (
    <>
      {!modelFile ? (
        <div className={styles.dropzone} onClick={() => inputRef.current?.click()}>
          <div className={styles.dropzoneIcon}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
              stroke="var(--color-primary)" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
            </svg>
          </div>
          <div className={styles.dropzoneTitle}>3D-модель проекта *</div>
          <div className={styles.dropzoneHint}>GLB — до 100 МБ</div>
          <button
            className={styles.chooseBtn}
            onClick={e => { e.stopPropagation(); inputRef.current?.click(); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            Выбрать файл
          </button>
        </div>
      ) : (
        <div className={styles.fileRow}>
          <div className={styles.fileIcon}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="var(--color-primary)" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
            </svg>
          </div>
          <div style={{ flex: 1 }}>
            <div className={styles.fileName}>{modelFile.name}</div>
            <div className={styles.fileSize}>{formatSize(modelFile.size)}</div>
          </div>
          <button
            className={styles.removeBtn}
            onClick={() => { onFile(null); setFileError(''); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={MODEL_ACCEPT}
        style={{ display: 'none' }}
        onChange={handleFiles}
      />

      {fileError && (
        <div className={styles.fileErrorBlock}>{fileError}</div>
      )}

      {error && !fileError && (
        <p className={styles.errorMsg}>{error}</p>
      )}
    </>
  );
}
