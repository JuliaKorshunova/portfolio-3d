import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portfolioService } from '../../services/portfolioService';
import { ROUTES } from '../../constants/routes';

export function usePortfolioForm(portfolioId = null, initialDisciplineId = null) {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [disciplineId, setDisciplineId] = useState(
    initialDisciplineId ? String(initialDisciplineId) : ''
  );
  const [teacherId, setTeacherId] = useState('');
  const [modelFile, setModelFileRaw] = useState(null);
  const [modelObjectUrl, setModelObjectUrl] = useState(null);
  const [previewBlob, setPreviewBlob] = useState(null);
  const [newMaterials, setNewMaterials] = useState([]);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const setModelFile = (file) => {
    if (modelObjectUrl) URL.revokeObjectURL(modelObjectUrl);
    if (file) {
      setModelObjectUrl(URL.createObjectURL(file));
    } else {
      setModelObjectUrl(null);
    }
    setModelFileRaw(file);
    setPreviewBlob(null);
  };

  const init = (data) => {
    if (!data) return;
    setTitle(data.title || '');
    setDescription(data.description || '');
    if (!initialDisciplineId) {
      setDisciplineId(data.discipline_id ? String(data.discipline_id) : '');
    }
    setTeacherId(data.teacher_id ? String(data.teacher_id) : '');
  };

  const validate = () => {
    const e = {};
    if (!title.trim()) e.title = 'Поле обязательно для заполнения';
    if (!disciplineId) e.discipline = 'Поле обязательно для заполнения';
    if (!portfolioId && !modelFile) e.model = 'Загрузите 3D-модель';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (existingModelName) => {
    if (!validate()) return;
    setSubmitting(true);
    setErrors({});

    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('description', description || '');
      if (disciplineId) fd.append('discipline_id', disciplineId);
      if (teacherId) fd.append('teacher_id', teacherId);
      if (modelFile) fd.append('model', modelFile);

      newMaterials
        .filter(item => !item.error)
        .forEach(item => fd.append('materials', item.file));

      if (portfolioId) {
        const result = await portfolioService.update(portfolioId, fd);
        if (result?.modelStats) {
          const { sizeBefore, sizeAfter, reduction, elapsed } = result.modelStats;
          const fmt = b => b >= 1024 * 1024
            ? (b / 1024 / 1024).toFixed(2) + ' МБ'
            : (b / 1024).toFixed(1) + ' КБ';
          console.log('Оптимизация модели:');
          console.log('  До:     ' + fmt(sizeBefore));
          console.log('  После:  ' + fmt(sizeAfter));
          console.log('  Сжатие: ' + reduction + '%');
          console.log('  Время:  ' + elapsed + ' сек');
        }

        if (previewBlob) {
          try {
            await portfolioService.uploadPreview(portfolioId, previewBlob);
          } catch (e) {
            console.warn('Preview upload failed:', e.message);
          }
        }

        setSuccessMsg('Изменения сохранены');
        setTimeout(() => {
          navigate(ROUTES.PORTFOLIO_VIEW(portfolioId), { replace: true });
        }, 1500);

      } else {
        const created = await portfolioService.create(fd);
        if (created?.modelStats) {
          const { sizeBefore, sizeAfter, reduction, elapsed } = created.modelStats;
          const fmt = b => b >= 1024 * 1024
            ? (b / 1024 / 1024).toFixed(2) + ' МБ'
            : (b / 1024).toFixed(1) + ' КБ';
          console.log('Оптимизация модели:');
          console.log('  До:     ' + fmt(sizeBefore));
          console.log('  После:  ' + fmt(sizeAfter));
          console.log('  Сжатие: ' + reduction + '%');
          console.log('  Время:  ' + elapsed + ' сек');
        }

        if (previewBlob) {
          try {
            await portfolioService.uploadPreview(created.id, previewBlob);
          } catch (e) {
            console.warn('Preview upload failed:', e.message);
          }
        }

        navigate(ROUTES.PORTFOLIO_VIEW(created.id), { replace: true });
      }
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return {
    fields: { title, description, disciplineId, teacherId },
    setters: { setTitle, setDescription, setDisciplineId, setTeacherId },
    files: { modelFile, setModelFile, modelObjectUrl, newMaterials, setNewMaterials, previewBlob, setPreviewBlob },
    state: { errors, submitting, successMsg },
    init,
    submit,
  };
}
