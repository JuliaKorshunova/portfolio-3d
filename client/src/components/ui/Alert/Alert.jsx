import React from 'react';
import styles from './Alert.module.css';

export default function Alert({ children, variant = 'error' }) {
  if (!children) return null;
  return <div className={`${styles.alert} ${styles[variant]}`}>{children}</div>;
}
