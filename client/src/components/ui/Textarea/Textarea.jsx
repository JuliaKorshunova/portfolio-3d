import React from 'react';
import styles from './Textarea.module.css';

export default function Textarea({ label, rows = 4, ...props }) {
  return (
    <div className={styles.wrapper}>
      {label && <label className={styles.label}>{label}</label>}
      <textarea className={styles.textarea} rows={rows} {...props} />
    </div>
  );
}
