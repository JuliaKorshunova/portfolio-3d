import React, { useState, useEffect } from 'react';
import { useDisciplines, useDisciplineTeacher } from '../../hooks/useDisciplines';
import { disciplineService } from '../../services/disciplineService';
import styles from './PortfolioInfoFields.module.css';

function Field({ label, required, error, children }) {
  return (
    <div className={styles.field}>
      <label className={styles.label}>
        {label}{required && <span className={styles.required}> *</span>}
      </label>
      {children}
      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
}

export default function PortfolioInfoFields({
  title, setTitle,
  description, setDescription,
  disciplineId, setDisciplineId,
  teacherId, setTeacherId,
  errors = {},
  isEdit = false,
}) {
  const disciplines = useDisciplines();
  const [teachers, setTeachers] = useState([]);

  useEffect(() => {
    if (!disciplineId) {
      setTeachers([]);
      setTeacherId?.('');
      return;
    }
    disciplineService.getTeachers(disciplineId)
      .then(data => {
        setTeachers(data || []);
        if (data?.length === 1) {
          setTeacherId?.(String(data[0].id));
        }
      })
      .catch(console.error);
  }, [disciplineId, setTeacherId]);

  const disciplineName = disciplines.find(
    d => String(d.id) === String(disciplineId)
  )?.name || '';

  return (
    <>
      <Field label="Название проекта" required error={errors.title}>
        <input
          className={`${styles.input} ${errors.title ? styles.inputError : ''}`}
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Название работы"
        />
      </Field>

      <Field label="Описание">
        <textarea
          className={styles.textarea}
          rows={4}
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Краткое описание проекта"
        />
      </Field>

      {/* Дисциплина — серое поле, нельзя редактировать */}
      <Field label="Дисциплина" required error={errors.discipline}>
        <input
          className={`${styles.input} ${styles.disabledField}`}
          value={disciplineName}
          readOnly
          disabled
        />
      </Field>

      {/* Преподаватель — выбор если несколько */}
      {teachers.length > 1 && (
        <Field label="Преподаватель" required error={errors.teacher}>
          <select
            className={`${styles.select} ${errors.teacher ? styles.inputError : ''}`}
            value={teacherId || ''}
            onChange={e => setTeacherId?.(e.target.value)}>
            <option value="">Выберите преподавателя</option>
            {teachers.map(t => (
              <option key={t.id} value={t.id}>{t.full_name}</option>
            ))}
          </select>
        </Field>
      )}

      {/* Преподаватель — серое поле если один */}
      {teachers.length === 1 && (
        <Field label="Преподаватель">
          <input
            className={`${styles.input} ${styles.disabledField}`}
            value={teachers[0].full_name}
            readOnly
            disabled
          />
        </Field>
      )}

      {teachers.length === 0 && disciplineId && (
        <Field label="Преподаватель">
          <input
            className={`${styles.input} ${styles.disabledField}`}
            value="Преподаватель не назначен"
            readOnly
            disabled
          />
        </Field>
      )}
    </>
  );
}
