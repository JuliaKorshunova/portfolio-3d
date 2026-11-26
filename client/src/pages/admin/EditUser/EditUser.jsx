import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { userService } from '../../../services/userService';
import { useMeta } from '../../../hooks/useUsers';
import { ROLE_LABELS } from '../../../constants/roles';
import { ROUTES } from '../../../constants/routes';
import Spinner from '../../../components/ui/Spinner/Spinner';
import Button from '../../../components/ui/Button/Button';
import Alert from '../../../components/ui/Alert/Alert';
import PasswordField from '../../../components/ui/PasswordField/PasswordField';
import { validateEmail, validatePhone, validatePassword } from '../../../utils/validators';
import styles from './EditUser.module.css';

const ArrowLeftIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
  </svg>
);

const CheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const XMarkIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 18 18 6M6 6l12 12" />
  </svg>
);

const KeyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
  </svg>
);

function getCourseFromGroup(groupName) {
  if (!groupName) return null;
  if (groupName.startsWith('М')) {
    const match = groupName.match(/^М(\d{2})/);
    if (!match) return null;
    const n = parseInt(match[1], 10);
    if (n === 24) return 2;
    if (n === 25) return 1;
    return null;
  }
  const match = groupName.match(/^(\d{2})/);
  if (!match) return null;
  const n = parseInt(match[1], 10);
  if (n === 22) return 4;
  if (n === 23) return 3;
  if (n === 24) return 2;
  if (n === 25) return 1;
  return null;
}

function Field({ label, required, error, children }) {
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel}>
        {label}{required && <span className={styles.required}> *</span>}
      </label>
      {children}
      {error && <div className={styles.errorMsg}>{error}</div>}
    </div>
  );
}

export default function EditUser() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meta = useMeta();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'student',
    status: 'active',
    group_id: '',
    course_id: '',
    discipline_ids: [],
    password: '',
    passwordConfirm: '',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const user = await userService.getById(id);
        setForm({
          full_name: user.full_name || '',
          email: user.email || '',
          phone: user.phone || '',
          role: user.role || 'student',
          status: user.status || 'active',
          group_id: user.group_id ? String(user.group_id) : '',
          course_id: user.course_id ? String(user.course_id) : '',
          discipline_ids: user.discipline_ids || [],
          password: '',
          passwordConfirm: '',
        });
      } catch (err) {
        setErrors({ submit: err.message });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const setField = (key, val) => {
    setForm(f => ({ ...f, [key]: val }));
    setErrors(e => ({ ...e, [key]: null, password_error: null, submit: null }));
  };

  const handleGroupChange = (groupId) => {
    const selectedGroup = meta.groups.find(g => String(g.id) === String(groupId));
    let courseId = null;
    if (selectedGroup?.name) {
      const n = getCourseFromGroup(selectedGroup.name);
      if (n) {
        const course = meta.courses.find(c => c.number === n);
        if (course) courseId = String(course.id);
      }
    }
    setForm(f => ({ ...f, group_id: groupId, course_id: courseId || '' }));
  };

  const toggleDisc = (discId) => {
    const numId = Number(discId);
    setForm(f => ({
      ...f,
      discipline_ids: f.discipline_ids.includes(numId)
        ? f.discipline_ids.filter(x => x !== numId)
        : [...f.discipline_ids, numId],
    }));
  };

  const validate = () => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = 'Поле обязательно для заполнения';
    const emailErr = validateEmail(form.email);
    if (emailErr) e.email = emailErr;
    
    if (form.password) {
      const pwdErr = validatePassword(form.password);
      if (pwdErr) e.password_error = pwdErr;
      if (form.password !== form.passwordConfirm) {
        e.passwordConfirm = 'Пароли не совпадают';
      }
    }
    
    if (form.role === 'student' && !form.group_id) {
      e.group_id = 'Выберите учебную группу';
    }
    // ⭐ УБРАЛИ проверку на обязательность дисциплин для преподавателя
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
        status: form.status,
        group_id: form.role === 'student' ? (form.group_id || null) : null,
        course_id: form.role === 'student' ? (form.course_id || null) : null,
        discipline_ids: form.role === 'teacher' ? form.discipline_ids : [],
      };
      
      if (form.password) {
        payload.password = form.password;
      }
      
      await userService.update(id, payload);
      setSuccess('Учетная запись успешно обновлена');
      setTimeout(() => navigate(ROUTES.USERS, { state: { reload: true } }), 2000);
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setSaving(false);
    }
  };

  const getCourseDisplayValue = () => {
    if (!form.group_id) return '';
    if (!form.course_id) return 'Не определяется';
    const course = meta.courses.find(c => String(c.id) === String(form.course_id));
    return course ? `${course.number} курс` : 'Не определяется';
  };

  if (loading) return <div className="loading-center"><Spinner /></div>;

  return (
    <>
      <button className={styles.breadcrumb} onClick={() => navigate(ROUTES.USERS)}>
        <ArrowLeftIcon /> Назад к пользователям
      </button>

      <h1 className={styles.title}>Изменение учетной записи</h1>

      {success && (
        <div className={styles.alertWrapper}>
          <Alert variant="success">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckIcon />
              <span>{success}</span>
            </div>
          </Alert>
        </div>
      )}

      {errors.submit && (
        <div className={styles.alertWrapper}>
          <Alert variant="error">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <XMarkIcon />
              <span>{errors.submit}</span>
            </div>
          </Alert>
        </div>
      )}

      <div className={styles.card}>
        <Field label="ФИО" required error={errors.full_name}>
          <input
            className={`${styles.input} ${errors.full_name ? styles.inputError : ''}`}
            value={form.full_name}
            onChange={e => setField('full_name', e.target.value)}
            placeholder="Иванов Иван Иванович"
          />
        </Field>

        <div className={styles.grid2}>
          <Field label="Электронная почта" required error={errors.email}>
            <input
              className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
              type="email"
              value={form.email}
              onChange={e => setField('email', e.target.value)}
              placeholder="example@mail.ru"
            />
          </Field>
          <Field label="Номер телефона" error={errors.phone}>
            <input
              className={`${styles.input} ${errors.phone ? styles.inputError : ''}`}
              value={form.phone}
              onChange={e => setField('phone', e.target.value)}
              placeholder="+7 (___) ___-__-__"
            />
          </Field>
        </div>

        <div className={styles.passwordBlock}>
          <div className={styles.passwordHeader}>
            <KeyIcon />
            <span className={styles.passwordTitle}>Смена пароля</span>
            <span className={styles.passwordHint}>Оставьте пустым, чтобы не менять</span>
          </div>
          <div className={styles.grid2}>
            <Field label="Новый пароль" error={errors.password_error}>
              <PasswordField
                value={form.password}
                onChange={e => setField('password', e.target.value)}
                error={errors.password_error}
              />
            </Field>
            <Field label="Подтверждение пароля" error={errors.passwordConfirm}>
              <PasswordField
                value={form.passwordConfirm}
                onChange={e => setField('passwordConfirm', e.target.value)}
                error={errors.passwordConfirm}
              />
            </Field>
          </div>
        </div>

        <Field label="Роль">
          <input
            className={`${styles.input} ${styles.courseDisabled}`}
            value={ROLE_LABELS[form.role] || form.role}
            disabled
            readOnly
          />
        </Field>

        <Field label="Статус учётной записи">
          <select
            className={styles.select}
            value={form.status}
            onChange={e => setField('status', e.target.value)}>
            <option value="active">Активна</option>
            <option value="blocked">Заблокирована</option>
          </select>
        </Field>

        {form.role === 'student' && (
          <div className={styles.extraBlock}>
            <div className={styles.extraTitle}>Дополнительные данные студента</div>
            <div className={styles.grid2}>
              <Field label="Учебная группа" required error={errors.group_id}>
                <select
                  className={`${styles.select} ${errors.group_id ? styles.inputError : ''}`}
                  value={form.group_id}
                  onChange={e => handleGroupChange(e.target.value)}>
                  <option value="">Выберите группу</option>
                  {meta.groups.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </Field>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Курс</label>
                <input
                  type="text"
                  className={`${styles.input} ${styles.courseDisabled}`}
                  value={getCourseDisplayValue()}
                  disabled readOnly
                  placeholder={!form.group_id ? 'Не выбран' : ''}
                />
              </div>
            </div>
          </div>
        )}

        {form.role === 'teacher' && (
          <div className={styles.extraBlock}>
            <div className={styles.extraTitle}>Дополнительные данные преподавателя</div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>
                Дисциплины 
              </label>
              {meta.disciplines.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                  Нет доступных дисциплин
                </div>
              ) : (
                <div className={styles.discList}>
                  {meta.disciplines.map(d => (
                    <label key={d.id} className={styles.discItem}>
                      <input type="checkbox"
                        checked={form.discipline_ids.includes(Number(d.id))}
                        onChange={() => toggleDisc(d.id)} />
                      <span>{d.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            {errors.discipline_ids && (
              <div className={styles.errorMsg} style={{ marginTop: 8 }}>
                {errors.discipline_ids}
              </div>
            )}
          </div>
        )}

        <div className={styles.actions}>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? 'Сохранение...' : 'Изменить учетную запись'}
          </Button>
          <Button variant="secondary" onClick={() => navigate(ROUTES.USERS)}>Отмена</Button>
        </div>
      </div>
    </>
  );
}