import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth }  from '../../context/AuthContext';
import { ROUTES }   from '../../constants/routes';
import styles from './NotFound.module.css';

export default function NotFound() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Для неавторизованных — публичная главная '/', для авторизованных — /home
  const homeRoute = !user ? '/' : ROUTES.HOME;

  return (
    <div className={styles.page}>
      <nav className={styles.navbar}>
        <div className={styles.navLogo} onClick={() => navigate(user ? ROUTES.HOME : '/')}>
          <div className={styles.navLogoIcon}>🎓</div>
          <span className={styles.navLogoText}>3D-Портфолио</span>
        </div>
        {!user && (
          <button className={styles.navBtn} onClick={() => navigate(ROUTES.LOGIN)}>
            Войти
          </button>
        )}
      </nav>

      <div className={styles.breadcrumb}>404</div>

      <div className={styles.content}>
        <div className={styles.code}>404</div>
        <div className={styles.title}>Страница не найдена</div>
        <div className={styles.desc}>
          Возможно, страница была удалена, перемещена или вы перешли
          по неверной ссылке. Вернитесь на главную или воспользуйтесь поиском
        </div>
        <div className={styles.actions}>
          <button className={styles.btnSecondary} onClick={() => navigate(-1)}>
            Назад
          </button>
          <button className={styles.btnPrimary} onClick={() => navigate(homeRoute)}>
            На главную
          </button>
        </div>
      </div>
    </div>
  );
}
