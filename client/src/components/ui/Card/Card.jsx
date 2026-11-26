import React from 'react';
import styles from './Card.module.css';

export default function Card({
  children,
  className = '',
  padded    = true,
  hoverable = false,
  onClick,
  style,
}) {
  return (
    <div
      className={[
        styles.card,
        padded    ? styles.padded    : '',
        hoverable ? styles.hoverable : '',
        className,
      ].filter(Boolean).join(' ')}
      onClick={onClick}
      style={style}>
      {children}
    </div>
  );
}
