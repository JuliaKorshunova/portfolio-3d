import React from 'react';
import styles from './EmptyState.module.css';

export default function EmptyState({ icon = '📭', title, subtitle, action }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.icon}>{icon}</div>
      {title    && <div className={styles.title}>{title}</div>}
      {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
      {action   && <div className={styles.action}>{action}</div>}
    </div>
  );
}
