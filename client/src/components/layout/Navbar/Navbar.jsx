import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { ROLE_LABELS } from '../../../constants/roles';
import { ROUTES } from '../../../constants/routes';
import styles from './Navbar.module.css';

/* Иконки интерфейса */
const ICONS = {
  burger: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  ),

  logout: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),

  logo: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
    </svg>
  )
};

/* Верхняя панель навигации приложения */
export default function Navbar({ onMenuClick }) {
  // Данные пользователя и функция выхода
  const { user, logout } = useAuth();
  // Навигация по маршрутам
  const navigate = useNavigate();
  // Инициалы пользователя
  const initials =
    user?.full_name
      ?.split(' ')
      .slice(0, 2)
      .map(w => w[0])
      .join('')
      .toUpperCase() || '?';

  return (
    <header className={styles.navbar}>
      {/* Левая часть: меню и логотип */}
      <div className={styles.left}>
        <button className={styles.burgerBtn} onClick={onMenuClick}>
          {ICONS.burger}
        </button>
      </div>
      {/* Правая часть: пользователь */}
      <div className={styles.right}>
        {/* Переход в профиль */}
        <div
          className={styles.userInfo}
          onClick={() => navigate(ROUTES.PROFILE)}
        >
          <div className={styles.avatar}>{initials}</div>
          <span className={styles.userName}>
            {ROLE_LABELS[user?.role]}
          </span>
        </div>
        {/* Выход из системы */}
        <button className={styles.logoutBtn} onClick={logout}>
          {ICONS.logout}
          <span>Выйти</span>
        </button>
      </div>
    </header>
  );
}
