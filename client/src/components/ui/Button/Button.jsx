import React from 'react';
import styles from './Button.module.css';

export default function Button({
  children, onClick, variant = 'primary',
  size, icon, disabled, type = 'button', style, className
}) {
  const cls = [
    styles.btn,
    styles[variant],
    size   ? styles[size]  : '',
    icon   ? styles.icon   : '',
    className || '',
  ].filter(Boolean).join(' ');

  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled} style={style}>
      {children}
    </button>
  );
}
