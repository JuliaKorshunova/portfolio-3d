import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { ROLE_LABELS, ROLES } from '../../constants/roles';
import Card from '../../components/ui/Card/Card';
import styles from './ProfilePage.module.css';

import Button from '../../components/ui/Button/Button';
import { validateEmail, validatePhone } from '../../utils/validators';

const Icons = {
  CheckCircle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
    </svg>
  ),
  XCircle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
    </svg>
  ),
};

function ReadonlyField({ label, value }) {
  return (
    <div className={styles.field}>
      <div className={styles.fieldLabel}>{label}</div>
      <div className={styles.readonlyInput}>{value || '—'}</div>
    </div>
  );
}

function EditableField({ label, value, onChange, error, type = 'text', required }) {
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel}>
        {label}
        {required && <span className={styles.required}> *</span>}
      </label>
      <div className={styles.editableWrap}>
        <input
          className={`${styles.editableInput} ${error ? styles.inputError : ''}`}
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
        />
        <span className={styles.editIcon}>
        </span>
      </div>
      {error && <div className={styles.errorMsg}>{error}</div>}
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';
  const isStudent = user?.role === 'student';

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const hint = isAdmin
    ? 'Все поля вы можете изменить самостоятельно'
    : isTeacher
      ? 'ФИО, роль и дисциплины изменяются администратором. Электронную почту и номер телефона вы можете изменить самостоятельно'
      : 'ФИО, роль, группа и курс изменяются администратором. Электронную почту и номер телефона вы можете изменить самостоятельно';

  const validate = () => {
    const e = {};
    
    if (isAdmin && !fullName.trim()) {
      e.full_name = 'Поле обязательно для заполнения';
    }
    
    const emailError = validateEmail(email);
    if (emailError) e.email = emailError;
    
    if (phone && phone.trim() !== '') {
      const phoneError = validatePhone(phone);
      if (phoneError) e.phone = phoneError;
    }
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    
    setSaving(true);
    setError('');
    setSuccess('');
    
    try {
      const payload = isAdmin
        ? { full_name: fullName, email, phone: phone || null }
        : { email, phone: phone || null };

      await authService.updateProfile(payload);
      updateUser(isAdmin
        ? { full_name: fullName, email, phone: phone || null }
        : { email, phone: phone || null }
      );
      setSuccess('Данные успешно сохранены');
      setErrors({});
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Произошла ошибка при сохранении');
      setTimeout(() => setError(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFullName(user?.full_name || '');
    setEmail(user?.email || '');
    setPhone(user?.phone || '');
    setErrors({});
  };

  return (
    <>
      <div className={styles.header}>
        <h1 className={styles.title}>Личный кабинет</h1>
      </div>

      <div className={styles.messagesWrapper}>
        {success && (
          <div className={styles.alertSuccess}>
            <Icons.CheckCircle />
            <span>{success}</span>
          </div>
        )}
        
        {error && (
          <div className={styles.alertError}>
            <Icons.XCircle />
            <span>{error}</span>
          </div>
        )}
      </div>

      <Card className={styles.card}>
        <div className={styles.hint}>{hint}</div>

        {isAdmin ? (
          <EditableField 
            label="ФИО" 
            value={fullName} 
            onChange={setFullName}
            error={errors.full_name}
            required
          />
        ) : (
          <ReadonlyField label="ФИО" value={user?.full_name} />
        )}

        <ReadonlyField label="Роль" value={ROLE_LABELS[user?.role]} />

        {isStudent && (
          <>
            <ReadonlyField label="Учебная группа" value={user?.group_name} />
            <ReadonlyField label="Курс" value={user?.course_number ? `${user.course_number} курс` : null} />
          </>
        )}

        {isTeacher && user?.disciplines?.length > 0 && (
          <ReadonlyField
            label="Дисциплина/ы"
            value={user.disciplines.map(d => d.name).join(', ')}
          />
        )}

        <EditableField
          label="Электронная почта"
          value={email}
          onChange={setEmail}
          error={errors.email}
          type="email"
          required
        />

        <EditableField
          label="Номер телефона"
          value={phone}
          onChange={setPhone}
          error={errors.phone}
        />

        <div className={styles.actions}>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Сохранение...' : 'Сохранить изменения'}
          </Button>
          <Button variant="secondary" onClick={handleCancel}>
            Отмена
          </Button>
        </div>
      </Card>
    </>
  );
}