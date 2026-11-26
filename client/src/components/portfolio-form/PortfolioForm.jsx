import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortfolioForm } from './usePortfolioForm';
import PortfolioInfoFields from './PortfolioInfoFields';
import ModelUpload from './ModelUpload';
import MaterialsUpload from './MaterialsUpload';
import ModelViewer from '../model-viewer/ModelViewer';
import styles from './PortfolioForm.module.css';

// Иконка для успешного уведомления (check-circle)
const CheckCircleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
  </svg>
);

// Иконка для сообщения об ошибке (x-circle)
const XCircleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
  </svg>
);

export default function PortfolioForm({
  initialData = null,
  portfolioId = null,
  initialDisciplineId = null,
  onFileDeleted = null,
}) {
  const navigate = useNavigate();

  const {
    fields: { title, description, disciplineId, teacherId },
    setters: { setTitle, setDescription, setDisciplineId, setTeacherId },
    files: {
      modelFile,
      setModelFile,
      modelObjectUrl,
      newMaterials,
      setNewMaterials,
      previewBlob,
      setPreviewBlob,
    },
    state: { errors, submitting, successMsg },
    init,
    submit,
  } = usePortfolioForm(portfolioId, initialDisciplineId);

  useEffect(() => {
    if (initialData) init(initialData);
  }, [initialData]);

  return (
    <div className={styles.page}>
      <button className={styles.back} onClick={() => navigate(-1)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Назад к портфолио
      </button>

      <h1 className={styles.title}>
        {portfolioId ? 'Редактировать работу' : 'Добавить материал в портфолио'}
      </h1>

      {/* Уведомление об ошибке с иконкой и обёрткой */}
      {errors.submit && (
        <div className={styles.alertWrapper}>
          <div className={styles.alertError}>
            <XCircleIcon />
            <span>{errors.submit}</span>
          </div>
        </div>
      )}

      {/* Уведомление об успехе с иконкой и обёрткой */}
      {successMsg && (
        <div className={styles.alertWrapper}>
          <div className={styles.alertSuccess}>
            <CheckCircleIcon />
            <span>{successMsg}</span>
          </div>
        </div>
      )}

      <div className={styles.layout}>
        <div className={styles.left}>
          <ModelUpload
            modelFile={modelFile}
            onFile={setModelFile}
            existingName={initialData?.model_filename}
            existingSize={initialData?.model_size}
            error={errors.model}
          />

          {modelObjectUrl && (
            <div style={{
              position: 'absolute',
              width: 0,
              height: 0,
              overflow: 'hidden',
              pointerEvents: 'none',
            }}>
              <ModelViewer
                key={modelObjectUrl}
                modelUrl={modelObjectUrl}
                style={{ width: 600, height: 420 }}
                onPreviewReady={(blob) => setPreviewBlob(blob)}
              />
            </div>
          )}

          <MaterialsUpload
            newMaterials={newMaterials || []}
            setNewMaterials={setNewMaterials}
            existingFiles={initialData?.files || []}
            portfolioId={portfolioId}
            onFileDeleted={onFileDeleted}
          />
        </div>

        <div className={styles.right}>
          <PortfolioInfoFields
            title={title}
            setTitle={setTitle}
            description={description}
            setDescription={setDescription}
            disciplineId={disciplineId}
            setDisciplineId={setDisciplineId}
            teacherId={teacherId}
            setTeacherId={setTeacherId}
            errors={errors}
            isEdit={!!portfolioId}
          />
        </div>
      </div>

      <div className={styles.actions}>
        <button
          className={styles.submitBtn}
          onClick={() => submit(initialData?.model_filename)}
          disabled={submitting}>
          {submitting
            ? 'Публикация...'
            : portfolioId
              ? 'Сохранить изменения'
              : 'Опубликовать в портфолио'}
        </button>
        <button
          className={styles.cancelBtn}
          onClick={() => navigate(-1)}
          disabled={submitting}>
          Отмена
        </button>
      </div>
    </div>
  );
}