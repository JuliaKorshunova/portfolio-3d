import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { portfolioService } from '../../../services/portfolioService';
import { ROUTES } from '../../../constants/routes';
import { formatDate } from '../../../utils/formatters';
import Spinner from '../../../components/ui/Spinner/Spinner';
import EmptyState from '../../../components/ui/EmptyState/EmptyState';
import styles from './StudentPortfolio.module.css';

export default function StudentPortfolio() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Декодируем название дисциплины из URL (было закодировано через encodeURIComponent)
  const rawDiscipline = searchParams.get('discipline') || '';
  const disciplineName = rawDiscipline ? decodeURIComponent(rawDiscipline) : '';
  
  // Приведение типа: из строки в число
  const disciplineId = searchParams.get('discipline_id')
    ? Number(searchParams.get('discipline_id'))
    : null;

  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [studentName, setStudentName] = useState('');

  useEffect(() => {
    const params = { student_id: studentId };
    // Фильтруем по дисциплине если передана (теперь disciplineId - число)
    if (disciplineId) params.discipline_id = disciplineId;

    console.log('StudentPortfolio params:', params);

    portfolioService.getCatalog(params)
      .then(data => {
        setPortfolios(data);
        if (data.length) setStudentName(data[0].student_name || '');
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [studentId, disciplineId]);

  // Очистка поиска
  const clearSearch = () => {
    setSearch('');
  };

  const filtered = portfolios.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="loading-center"><Spinner /></div>;

  return (
    <>
      <button className={styles.breadcrumb} onClick={() => navigate(ROUTES.CATALOG)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Назад в каталог
      </button>

      <div className={styles.header}>
        <h1 className={styles.title}>{studentName || 'Студент'}</h1>
        {disciplineName && (
          <div className={styles.subtitle}>{disciplineName}</div>
        )}
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <svg className={styles.searchIcon} width="16" height="16" fill="none"
            viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            className={styles.searchInput}
            placeholder="Поиск по названию"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              className={styles.clearBtn}
              onClick={clearSearch}
              title="Очистить поиск"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState 
          icon={
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
            </svg>
          }
          title="Работы не найдены" 
        />
      ) : (
        <div className={styles.grid}>
          {filtered.map(p => (
            <div key={p.id} className={styles.card}
              onClick={() => navigate(ROUTES.PORTFOLIO_VIEW(p.id))}>
              <div className={styles.thumb}>
                {p.preview_path ? (
                  <img
                    src={`/uploads/${p.preview_path}`}
                    alt={p.title}
                    className={styles.thumbImg}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      if (e.target.parentElement) {
                        const placeholder = e.target.parentElement.querySelector('.thumbPlaceholder');
                        if (placeholder) placeholder.style.display = 'flex';
                      }
                    }}
                  />
                ) : null}
                <div
                  className={styles.thumbPlaceholder}
                  style={{ display: p.preview_path ? 'none' : 'flex' }}
                >
                  📦
                </div>
              </div>
              <div className={styles.body}>
                <div className={styles.cardTitle}>{p.title}</div>
                <hr className={styles.divider} />
                <div className={styles.cardDate}>{formatDate(p.created_at)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
