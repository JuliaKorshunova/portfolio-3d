import React from 'react';
import styles from './Select.module.css';

export default function Select({ label, required, error, children, value, onChange, ...props }) {
  return (
    <div className={styles.field}>
      {label && (
        <label className={styles.label}>
          {label}{required && <span className={styles.required}> *</span>}
        </label>
      )}
      <select
        className={`${styles.select} ${error ? styles.selectError : ''}`}
        value={value}
        onChange={onChange}
        {...props}>
        {children}
      </select>
      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
}
