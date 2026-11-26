import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../../services/authService';
import { ROUTES } from '../../constants/routes';
import PasswordField from '../../components/ui/PasswordField/PasswordField';
import Spinner from '../../components/ui/Spinner/Spinner';
import styles from './ResetPassword.module.css';

const REQUIREMENTS = [
  { id: 'length', label: 'Минимум 8 символов', check: p => p.length >= 8 },
  { id: 'upper', label: 'Хотя бы 1 заглавная буква латинского алфавита', check: p => /[A-Z]/.test(p) },
  { id: 'lower', label: 'Хотя бы 1 строчная буква латинского алфавита', check: p => /[a-z]/.test(p) },
  { id: 'digit', label: 'Не менее 1 цифры', check: p => /\d/.test(p) },
];

const Icons = {
  CheckCircle: ({ met }) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" 
      stroke={met ? "currentColor" : "#CBD5E1"} 
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {met ? (
        <>
          <path d="M9 12.75L11.25 15 15 9.75" />
          <path d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
        </>
      ) : (
        <path d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
      )}
    </svg>
  ),
  ExclamationTriangle: () => (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  ),
  CheckCircleSuccess: () => (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
};

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();          // ← исправление
  const token = searchParams.get('token');           // ← исправление (было window.location.search)

  const [validating, setValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenEmail, setTokenEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setValidating(false);
      return;
    }

    authService.validateToken(token)
      .then(data => {
        setTokenValid(true);
        setTokenEmail(data.email || '');
      })
      .catch(err => {
        console.error('Token validation error:', err.message);
        setTokenValid(false);
      })
      .finally(() => setValidating(false));
  }, [token]);

  const requirements = REQUIREMENTS.map(r => ({ ...r, met: r.check(password) }));
  const allMet = requirements.every(r => r.met);

  const handleSubmit = async () => {
    if (!allMet) { setError('Пароль не соответствует требованиям'); return; }
    if (password !== confirm) { setError('Пароли не совпадают'); return; }
    setLoading(true);
    setError('');
    try {
      await authService.resetPassword(token, password);
      setSuccess(true);
      setTimeout(() => navigate(ROUTES.LOGIN, { replace: true }), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNavigateToForgot = () => {
    navigate(ROUTES.FORGOT_PASSWORD, { replace: true });
  };

  const handleNavigateToLogin = () => {
    navigate(ROUTES.LOGIN, { replace: true });
  };

  const handleNavigateToHome = () => {
    navigate('/', { replace: true });
  };

  return (
    <div className={styles.page}>
      <nav className={styles.navbar}>
        <div className={styles.navLogo} onClick={handleNavigateToHome}>
          <div className={styles.navLogoIcon}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="white" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
            </svg>
          </div>
          <span className={styles.navLogoText}>3D-Портфолио</span>
        </div>
      </nav>

      <div className={styles.content}>
        <div className={styles.card}>
          {validating ? (
            <div className="loading-center"><Spinner /></div>
          ) : !tokenValid ? (
            <div className={styles.invalidToken}>
              <div className={styles.invalidIcon}>
                <Icons.ExclamationTriangle />
              </div>
              <div className={styles.invalidTitle}>Ссылка недействительна</div>
              <div className={styles.invalidDesc}>
                Ссылка истекла или уже была использована.
                Запросите новую ссылку для восстановления пароля.
              </div>
              <button className={styles.submitBtn} onClick={handleNavigateToForgot}>
                Запросить новую ссылку
              </button>
            </div>
          ) : success ? (
            <div className={styles.successContainer}>
              <div className={styles.successIcon}>
                <Icons.CheckCircleSuccess />
              </div>
              <div className={styles.successTitle}>Пароль изменён</div>
              <button className={styles.submitBtn} onClick={handleNavigateToLogin}>
                Войти
              </button>
            </div>
          ) : (
            <>
              <div className={styles.title}>Создание нового пароля</div>
              <div className={styles.subtitle}>
                Придумайте надежный пароль для входа в систему
              </div>

              <div className={styles.requirements}>
                {requirements.map(r => (
                  <div key={r.id}
                    className={`${styles.reqItem} ${r.met ? styles.met : ''}`}>
                    <span className={styles.reqIcon}>
                      <Icons.CheckCircle met={r.met} />
                    </span>
                    {r.label}
                  </div>
                ))}
              </div>

              {error && <div className={styles.alertError}>{error}</div>}

              <div className={styles.field}>
                <PasswordField
                  label="Новый пароль"
                  required
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(''); }}
                  placeholder="Введите новый пароль"
                />
              </div>

              <div className={styles.field}>
                <PasswordField
                  label="Повторите пароль"
                  required
                  value={confirm}
                  onChange={e => { setConfirm(e.target.value); setError(''); }}
                  placeholder="Повторите пароль"
                  error={confirm && password !== confirm ? 'Пароли не совпадают' : ''}
                />
              </div>

              <button
                className={styles.submitBtn}
                onClick={handleSubmit}
                disabled={loading || !allMet}>
                {loading ? 'Сохранение...' : 'Сохранить новый пароль'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}