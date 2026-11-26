import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './PageHeader.module.css';

const ArrowLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
  </svg>
);

export default function PageHeader({ title, subtitle, backTo, backLabel = 'Назад', action }) {
  const navigate = useNavigate();

  return (
    <div className={styles.wrapper}>
      {backTo && (
        <button className={styles.back} onClick={() => navigate(backTo)}>
          <ArrowLeftIcon />
          {backLabel}
        </button>
      )}
      <div className={styles.row}>
        <div className={styles.left}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
        </div>
        {action && <div className={styles.right}>{action}</div>}
      </div>
    </div>
  );
}
