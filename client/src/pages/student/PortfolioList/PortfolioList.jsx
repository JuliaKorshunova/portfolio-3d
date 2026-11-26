import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useMyPortfolios } from '../../../hooks/usePortfolios';
import { useAuth } from '../../../context/AuthContext';
import { ROUTES } from '../../../constants/routes';
import { formatDate } from '../../../utils/formatters';
import Spinner from '../../../components/ui/Spinner/Spinner';
import EmptyState from '../../../components/ui/EmptyState/EmptyState';
import Button from '../../../components/ui/Button/Button';
import SearchBar from '../../../components/ui/SearchBar/SearchBar';
import styles from './PortfolioList.module.css';

const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4v16m8-8H4" />
  </svg>
);

const FolderPlusIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
    stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 10.5v6m3-3H9m4.06-7.19-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
  </svg>
);

export default function PortfolioList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeDiscipline, setActiveDiscipline } = useOutletContext() || {};
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!activeDiscipline) {
      const saved = localStorage.getItem('activeDiscipline');
      const disciplines = user?.disciplines || [];
      if (saved && disciplines.find(d => d.id === Number(saved))) {
        setActiveDiscipline?.(Number(saved));
      } else if (disciplines.length > 0) {
        setActiveDiscipline?.(disciplines[0].id);
      }
    }
  }, [activeDiscipline]);

  useEffect(() => { setSearch(''); }, [activeDiscipline]);

  const params = activeDiscipline ? { discipline_id: activeDiscipline } : null;
  const { portfolios, loading, reload } = useMyPortfolios(params);

  if (!activeDiscipline) return <div className="loading-center"><Spinner /></div>;

  const activeDisciplineName =
    user?.disciplines?.find(d => d.id === activeDiscipline)?.name;

  const filtered = portfolios.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="loading-center"><Spinner /></div>;

  return (
    <>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>Мое портфолио</h1>
          {activeDisciplineName && (
            <div className={styles.subtitle}>{activeDisciplineName}</div>
          )}
        </div>
        <Button onClick={() => navigate(ROUTES.PORTFOLIO_NEW)}>
          <PlusIcon /> Добавить материал
        </Button>
      </div>

      <div className={styles.toolbar}>
        <SearchBar value={search} onChange={setSearch} placeholder="Поиск по названию" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderPlusIcon />}
          title="Портфолио пустое"
          subtitle="Добавьте первую 3D-работу"
        />
      ) : (
        <div className={styles.grid}>
          {filtered.map(p => (
            <div key={p.id} className={styles.card}
              onClick={() => navigate(ROUTES.PORTFOLIO_VIEW(p.id))}>
              <div className={styles.thumb}>
                {p.preview_path ? (
                  <img src={`/uploads/${p.preview_path}`} alt={p.title}
                    className={styles.thumbImg}
                    onError={e => { e.target.style.display = 'none'; }} />
                ) : null}
                <div className={styles.thumbIcon}
                  style={{ display: p.preview_path ? 'none' : 'flex' }}>
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none"
                    stroke="rgba(255,255,255,0.3)" strokeWidth="1">
                    <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                    <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
                  </svg>
                </div>
              </div>
              <div className={styles.body}>
                <div className={styles.name}>{p.title}</div>
                <div className={styles.date}>{formatDate(p.created_at)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
