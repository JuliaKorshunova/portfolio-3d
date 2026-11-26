import React, { useRef, useState } from 'react';
import styles from './Dropzone.module.css';

export default function Dropzone({
  icon        = '📎',
  title       = 'Перетащите файл',
  hint        = '',
  accept      = '*',
  multiple    = false,
  onFiles,
  buttonLabel = 'Выбрать файл',
}) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    if (!files?.length) return;
    onFiles?.(Array.from(files));
  };

  return (
    <div
      className={`${styles.zone} ${dragging ? styles.dragging : ''}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={e  => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e      => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}>
      <div className={styles.icon}>{icon}</div>
      <div className={styles.title}>{title}</div>
      {hint && <div className={styles.hint}>{hint}</div>}
      <button
        type="button"
        className={styles.btn}
        onClick={e => { e.stopPropagation(); inputRef.current?.click(); }}>
        {buttonLabel}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        style={{ display: 'none' }}
        onChange={e => handleFiles(e.target.files)}
      />
    </div>
  );
}
