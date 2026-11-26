import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService } from '../../../services/userService';
import { useMeta } from '../../../hooks/useUsers';
import { ROLE_LABELS } from '../../../constants/roles';
import { ROUTES } from '../../../constants/routes';
import styles from './CreateUser.module.css';
import Button from '../../../components/ui/Button/Button';
import Alert from '../../../components/ui/Alert/Alert';
import PasswordField from '../../../components/ui/PasswordField/PasswordField';
import { validateEmail, validatePhone, validatePassword } from '../../../utils/validators';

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

export default function CreateUser() {
  const navigate = useNavigate();
  const meta = useMeta();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'student',
    group_id: '',
    course_id: '',
    discipline_ids: [],
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  const set = (key, val) => {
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

  const toggleDisc = (id) => {
    const numId = Number(id);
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
    const pwdErr = validatePassword(form.password);
    if (pwdErr) e.password_error = pwdErr;
    if (form.role === 'student' && !form.group_id) {
      e.group_id = 'Выберите учебную группу';
    }
    // ⭐ УБРАЛИ проверку на обязательность дисциплин для преподавателя
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await userService.create({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
        group_id: form.role === 'student' ? (form.group_id || null) : null,
        course_id: form.role === 'student' ? (form.course_id || null) : null,
        discipline_ids: form.role === 'teacher' ? form.discipline_ids : [],
      });
      setSuccess('Учетная запись успешно создана');
      setTimeout(() => navigate(ROUTES.USERS), 2000);
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setLoading(false);
    }
  };

  const getCourseDisplayValue = () => {
    if (!form.group_id) return '';
    if (!form.course_id) return 'Не определяется';
    const course = meta.courses.find(c => String(c.id) === String(form.course_id));
    return course ? `${course.number} курс` : 'Не определяется';
  };

  return (
    <>
      <button className={styles.breadcrumb} onClick={() => navigate(ROUTES.USERS)}>
        <ArrowLeftIcon /> Назад к пользователям
      </button>

      <h1 className={styles.title}>Создание учетной записи</h1>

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
            onChange={e => set('full_name', e.target.value)}
            placeholder="Иванов Иван Иванович"
          />
        </Field>

        <div className={styles.grid2}>
          <Field label="Электронная почта" required error={errors.email}>
            <input
              className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
              type="email"
              value={form.email}
              onChange={e => set('email', e.target.value)}
              placeholder="example@mail.ru"
            />
          </Field>
          <Field label="Номер телефона" error={errors.phone}>
            <input
              className={`${styles.input} ${errors.phone ? styles.inputError : ''}`}
              value={form.phone}
              onChange={e => set('phone', e.target.value)}
              placeholder="+7 (___) ___-__-__"
            />
          </Field>
        </div>

        <div className={styles.grid2}>
          <Field label="Роль" required>
            <select
              className={styles.select}
              value={form.role}
              onChange={e => set('role', e.target.value)}>
              {Object.entries(ROLE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="Пароль" required error={errors.password_error}>
            <PasswordField
              value={form.password}
              onChange={e => set('password', e.target.value)}
              error={errors.password_error}
            />
          </Field>
        </div>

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
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? 'Создание...' : 'Создать учетную запись'}
          </Button>
          <Button variant="secondary" onClick={() => navigate(ROUTES.USERS)}>Отмена</Button>
        </div>
      </div>
    </>
  );
}