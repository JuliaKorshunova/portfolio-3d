import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../services/authService';
import { ROUTES } from '../../constants/routes';
import Input from '../../components/ui/Input/Input';
import styles from './ForgotPassword.module.css';

// Иконки Heroicons
const Icons = {
  ArrowLeft: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  ),
  CheckCircle: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  Key: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15.75 9V5.25a2.25 2.25 0 00-2.25-2.25h-1.5a2.25 2.25 0 00-2.25 2.25v3.75M9 12h6m-6 4.5h6m-6 4.5h6" />
      <rect x="3" y="9" width="18" height="12" rx="2" />
    </svg>
  ),
};

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');

  const handleSubmit = async () => {
    if (!email.trim()) { setError('Введите email'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await authService.forgotPassword(email);
      setSentTo(res.email);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setLoading(true);
    try {
      await authService.forgotPassword(sentTo || email);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <nav className={styles.navbar}>
        <div className={styles.navLogo} onClick={() => navigate('/')}>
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
          {sentTo ? (
            <>
              <div className={styles.successIcon}>
                <Icons.CheckCircle />
              </div>
              <div className={styles.successTitle}>Письмо отправлено</div>
              <div className={styles.successDesc}>
                Ссылка для восстановления пароля отправлена на {sentTo}.
                Перейдите по ссылке в письме
              </div>
              <button className={styles.backBtn} onClick={() => navigate(ROUTES.LOGIN)}>
                Вернуться ко входу
              </button>
              <div className={styles.resendRow}>
                Не получили письмо?{' '}
                <button className={styles.resendLink} onClick={handleResend} disabled={loading}>
                  Отправить ещё раз
                </button>
              </div>
            </>
          ) : (
            <>
              <button className={styles.back} onClick={() => navigate(ROUTES.LOGIN)}>
                <Icons.ArrowLeft />
                Назад ко входу
              </button>
              <div className={styles.title}>Восстановление пароля</div>

              {error && <div className={styles.alertError}>{error}</div>}

              <div className={styles.field}>
                <Input
                  label="Электронная почта" required
                  type="email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                  placeholder="Введите email"
                />
              </div>

              <button
                className={styles.submitBtn}
                onClick={handleSubmit}
                disabled={loading}>
                {loading ? 'Отправка...' : 'Отправить ссылку'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
