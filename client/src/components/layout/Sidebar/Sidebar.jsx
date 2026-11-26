import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { ROLES } from '../../../constants/roles';
import { ROUTES } from '../../../constants/routes';
import styles from './Sidebar.module.css';

/* SVG иконки */
const ICONS = {
  discipline: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8">
      <polygon points="12 2 22 8.5 12 15 2 8.5" />
      <path d="M6 11.5V17c0 0 2.5 2.5 6 2.5s6-2.5 6-2.5v-5.5" />
      <line x1="22" y1="8.5" x2="22" y2="14" />
    </svg>
  ),

  users: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24"
      stroke="currentColor" strokeWidth="2">
      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4z" />
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
    </svg>
  ),

  groups: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24"
      stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
    </svg>
  )
};

/* Конфигурация навигации для администратора */
const ADMIN_NAV = [
  {
    label: 'Пользователи',
    route: ROUTES.USERS,
    icon: ICONS.users
  },
  {
    label: 'Группы и дисциплины',
    route: ROUTES.GROUPS,
    icon: ICONS.groups
  }
];

/* Sidebar — левое навигационное меню приложения */
export default function Sidebar({
  activeDiscipline,
  onDisciplineChange,
  isOpen,
  onClose
}) {

  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // проверка активного маршрута
  const isActive = (path) => location.pathname === path;

  // список дисциплин пользователя
  const disciplines = user?.disciplines || [];

  // активная дисциплина подсвечивается только в портфолио/каталоге
  const isPortfolioSection =
    location.pathname.startsWith('/portfolio') ||
    location.pathname.startsWith('/catalog');

  const activeDisciplineHighlight = isPortfolioSection
    ? activeDiscipline
    : null;

  return (
    <aside className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
      {/* Логотип и переход на главную страницу */}
      <div
        className={styles.logo}
        onClick={() => {
          navigate(ROUTES.HOME);
          onClose?.();
        }}
      >
        <div className={styles.logoIcon}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="white" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
          </svg>
        </div>
        <span className={styles.logoText}>3D-Портфолио</span>
      </div>
      <nav className={styles.nav}>
        {/* Раздел студента: список курсов */}
        {user?.role === ROLES.STUDENT && disciplines.length > 0 && (
          <>
            <div className={styles.sectionTitle}>Мои курсы</div>
            {disciplines.map(d => (
              <button
                key={d.id}
                className={`
                  ${styles.disciplineItem}
                  ${activeDisciplineHighlight === d.id ? styles.active : ''}
                `}
                onClick={() => {
                  onDisciplineChange?.(d.id);
                  navigate(ROUTES.PORTFOLIO);
                }}
              >
                <span className={styles.navIcon}>
                  {ICONS.discipline}
                </span>
                <span className={styles.navLabel}>{d.name}</span>
              </button>
            ))}
          </>
        )}
        {/* Раздел преподавателя: дисциплины */}
        {user?.role === ROLES.TEACHER && disciplines.length > 0 && (
          <>
            <div className={styles.sectionTitle}>Мои дисциплины</div>
            {disciplines.map(d => (
              <button
                key={d.id}
                className={`
                  ${styles.disciplineItem}
                  ${activeDisciplineHighlight === d.id ? styles.active : ''}
                `}
                onClick={() => {
                  onDisciplineChange?.(d.id);
                  navigate(ROUTES.CATALOG);
                }}
              >
                <span className={styles.navIcon}>
                  {ICONS.discipline}
                </span>
                <span className={styles.navLabel}>{d.name}</span>
              </button>
            ))}
          </>
        )}
        {/* Раздел администратора: системная навигация */}
        {user?.role === ROLES.ADMIN && (
          <>
            {ADMIN_NAV.map(item => (
              <button
                key={item.route}
                className={`
                  ${styles.navItem}
                  ${isActive(item.route) ? styles.active : ''}
                `}
                onClick={() => {
                  navigate(item.route);
                  onClose?.();
                }}
              >
                <span className={styles.navIcon}>
                  {item.icon}
                </span>
                <span className={styles.navLabel}>
                  {item.label}
                </span>
              </button>
            ))}
          </>
        )}
      </nav>
    </aside>
  );
}
