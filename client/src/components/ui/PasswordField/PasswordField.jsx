import React, { useState } from 'react';
import styles from './PasswordField.module.css';

export default function PasswordField({ value, onChange, onKeyDown, error, placeholder = 'Минимум 8 символов', label, required }) {
  const [show, setShow] = useState(false);

  return (
    <div>
      {label && (
        <label className={styles.label}>
          {label}{required && <span className={styles.required}> *</span>}
        </label>
      )}
      <div className={styles.wrap}>
        <input
          className={`${styles.input} ${error ? styles.inputError : ''}`}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
        />
        <button
          type="button"
          className={styles.eyeBtn}
          onClick={() => setShow(v => !v)}
          title={show ? 'Скрыть пароль' : 'Показать пароль'}
        >
          {show ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
              <line x1="3" y1="3" x2="21" y2="21" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}