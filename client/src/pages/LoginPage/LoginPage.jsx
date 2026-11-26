import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../constants/routes';
import Input from '../../components/ui/Input/Input';
import PasswordField from '../../components/ui/PasswordField/PasswordField';
import Button from '../../components/ui/Button/Button';
import Alert from '../../components/ui/Alert/Alert';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');

    if (!email.trim()) {
      setError('Введите email');
      return;
    }

    if (!password) {
      setError('Введите пароль');
      return;
    }

    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      console.error('Login error:', err);

      const message = (err?.message || '').toLowerCase();

      if (
        message.includes('user not found') ||
        message.includes('email not found') ||
        message.includes('пользователь не найден')
      ) {
        setError('Неверный email');
      }
      else if (
        message.includes('wrong password') ||
        message.includes('invalid password') ||
        message.includes('неверный пароль')
      ) {
        setError('Неверный пароль');
      }
      else if (
        message.includes('invalid credentials') ||
        message.includes('неверный email или пароль')
      ) {
        setError('Неверный email или пароль');
      }
      else if (
        message.includes('invalid email') ||
        message.includes('неверный формат email')
      ) {
        setError('Неверный формат email');
      }
      else if (
        message.includes('too many requests')
      ) {
        setError('Слишком много попыток. Попробуйте позже');
      }
      else if (
        message.includes('network')
      ) {
        setError('Ошибка сети. Проверьте подключение');
      }
      else {
        setError(err?.message || 'Ошибка входа');
      }
    }
    finally {
      setLoading(false);
    }
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (error) setError('');
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (error) setError('');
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
          <div className={styles.title}>Вход в систему</div>

          {error && <Alert variant="error">{error}</Alert>}

          <div className={styles.field}>
            <Input
              label="Электронная почта"
              required
              type="email"
              value={email}
              onChange={handleEmailChange}
              placeholder="Введите email"
            />
          </div>

          <div className={styles.field}>
            <PasswordField
              label="Пароль"
              required
              value={password}
              onChange={handlePasswordChange}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="Введите пароль"
            />
            <div className={styles.forgotRow}>
              <button className={styles.forgotLink}
                onClick={() => navigate(ROUTES.FORGOT_PASSWORD)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2">
                  <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Забыли пароль?
              </button>
            </div>
          </div>

          <Button
            type="button"
            size="lg"
            onClick={handleSubmit}
            disabled={loading}
            className={styles.submitBtn}
          >
            {loading ? 'Вход...' : 'Войти'}
          </Button>
        </div>
      </div>
    </div>
  );
}