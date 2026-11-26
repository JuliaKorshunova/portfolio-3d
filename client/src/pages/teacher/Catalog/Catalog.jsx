import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { portfolioService } from '../../../services/portfolioService';
import { useMeta } from '../../../hooks/useUsers';
import { useAuth } from '../../../context/AuthContext';
import { ROUTES } from '../../../constants/routes';
import Spinner from '../../../components/ui/Spinner/Spinner';
import EmptyState from '../../../components/ui/EmptyState/EmptyState';
import Button from '../../../components/ui/Button/Button';
import SearchBar from '../../../components/ui/SearchBar/SearchBar';
import styles from './Catalog.module.css';

const FilterIcon = () => (
  <svg width="14" height="14" fill="none" viewBox="0 0 24 24"
    stroke="currentColor" strokeWidth="2">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2">
    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
  </svg>
);

const UsersIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
    stroke="#cbd5e1" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round"
      d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
  </svg>
);

export default function Catalog() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeDiscipline } = useOutletContext() || {};
  const meta = useMeta();

  const [search,          setSearch]          = useState('');
  const [showFilters,     setShowFilters]     = useState(false);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [selectedGroups,  setSelectedGroups]  = useState([]);
  const [pendingCourses,  setPendingCourses]  = useState([]);
  const [pendingGroups,   setPendingGroups]   = useState([]);
  const [allStudents,     setAllStudents]     = useState([]);
  const [students,        setStudents]        = useState([]);
  const [loading,         setLoading]         = useState(true);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const params = {};
      if (activeDiscipline) params.discipline_id = activeDiscipline;
      if (selectedGroups.length) params.group_id = selectedGroups[0];

      if (selectedCourses.length === 1) {
        params.course_id = selectedCourses[0];
        const data = await portfolioService.getStudents(params);
        setAllStudents(data); setStudents(data);
      } else if (selectedCourses.length > 1) {
        const results = await Promise.all(
          selectedCourses.map(cid =>
            portfolioService.getStudents({ ...params, course_id: cid })
          )
        );
        const map = new Map();
        results.flat().forEach(s => map.set(s.student_id, s));
        const data = Array.from(map.values());
        setAllStudents(data); setStudents(data);
      } else {
        const data = await portfolioService.getStudents(params);
        setAllStudents(data); setStudents(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!search.trim()) setStudents(allStudents);
    else setStudents(
      allStudents.filter(s =>
        s.student_name?.toLowerCase().includes(search.toLowerCase())
      )
    );
  }, [search, allStudents]);

  useEffect(() => { loadStudents(); }, [activeDiscipline, selectedGroups, selectedCourses]);
  useEffect(() => { setSearch(''); }, [activeDiscipline]);

  const openFilters = () => {
    setPendingCourses([...selectedCourses]);
    setPendingGroups([...selectedGroups]);
    setShowFilters(v => !v);
  };

  const applyFilters = () => {
    setSelectedCourses(pendingCourses);
    setSelectedGroups(pendingGroups);
    setShowFilters(false);
  };

  const toggleGroup  = id => setPendingGroups(p  => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const toggleCourse = id => setPendingCourses(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  const activeDisciplineName =
    user?.disciplines?.find(d => d.id === activeDiscipline)?.name || '';

  const handleCardClick = (student) => {
    const params = new URLSearchParams();
    if (activeDiscipline)     params.set('discipline_id', activeDiscipline);
    if (activeDisciplineName) params.set('discipline',    activeDisciplineName);
    navigate(`${ROUTES.STUDENT_PORTFOLIO(student.student_id)}?${params.toString()}`);
  };

  return (
    <>
      <div className={styles.header}>
        <h1 className={styles.title}>Каталог студенческих портфолио</h1>
        {activeDisciplineName && (
          <div className={styles.disciplineSubtitle}>{activeDisciplineName}</div>
        )}
      </div>

      <div className={styles.searchRow}>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Поиск по ФИО студента"
        />
        <Button
          variant={showFilters ? 'primary' : 'secondary'}
          onClick={openFilters}
        >
          <FilterIcon /> Фильтры
        </Button>
      </div>

      {showFilters && (
        <div className={styles.filterPanel}>
          <div className={styles.filterHeader}>
            <span className={styles.filterTitle}>Параметры фильтрации</span>
            <button className={styles.resetAll}
              onClick={() => { setPendingCourses([]); setPendingGroups([]); }}>
              Сбросить все
            </button>
          </div>

          <div className={styles.filterGrid}>
            <div className={styles.filterRow}>
              <div className={styles.filterCol}>
                <div className={styles.filterLabel}>Учебная группа</div>
                <div className={styles.chips}>
                  <button
                    className={`${styles.chip} ${pendingGroups.length === 0 ? styles.active : ''}`}
                    onClick={() => setPendingGroups([])}>
                    <span className={styles.chipIcon}>
                      {pendingGroups.length === 0 && <CheckIcon />}
                    </span>
                    Все группы
                  </button>
                  {meta.groups.map(g => (
                    <button key={g.id}
                      className={`${styles.chip} ${pendingGroups.includes(g.id) ? styles.active : ''}`}
                      onClick={() => toggleGroup(g.id)}>
                      <span className={styles.chipIcon}>
                        {pendingGroups.includes(g.id) && <CheckIcon />}
                      </span>
                      {g.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.filterCol}>
                <div className={styles.filterLabel}>Курс</div>
                <div className={styles.chips}>
                  <button
                    className={`${styles.chip} ${pendingCourses.length === 0 ? styles.active : ''}`}
                    onClick={() => setPendingCourses([])}>
                    <span className={styles.chipIcon}>
                      {pendingCourses.length === 0 && <CheckIcon />}
                    </span>
                    Все курсы
                  </button>
                  {meta.courses.map(c => (
                    <button key={c.id}
                      className={`${styles.chip} ${pendingCourses.includes(c.id) ? styles.active : ''}`}
                      onClick={() => toggleCourse(c.id)}>
                      <span className={styles.chipIcon}>
                        {pendingCourses.includes(c.id) && <CheckIcon />}
                      </span>
                      {c.number} курс
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className={styles.filterActions}>
            <Button variant="secondary" onClick={() => setShowFilters(false)}>Отмена</Button>
            <Button onClick={applyFilters}>Применить фильтры</Button>
          </div>
        </div>
      )}

      <div className={styles.gridContainer}>
        {loading ? (
          <div className="loading-center"><Spinner /></div>
        ) : students.length === 0 ? (
          <div style={{ marginTop: 20 }}>
            <EmptyState icon={<UsersIcon />} title="Студенты не найдены" />
          </div>
        ) : (
          <div className={styles.grid}>
            {students.map(p => (
              <div key={p.student_id} className={styles.card}
                onClick={() => handleCardClick(p)}>
                <div className={styles.thumb}>
                  {p.preview_path ? (
                    <img src={`/uploads/${p.preview_path}`} alt=""
                      className={styles.thumbImg}
                      onError={e => { e.target.style.display = 'none'; }} />
                  ) : null}
                  <div className={styles.thumbPlaceholder}
                    style={{ display: p.preview_path ? 'none' : 'flex' }}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none"
                      stroke="rgba(255,255,255,0.3)" strokeWidth="1">
                      <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                      <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
                    </svg>
                  </div>
                </div>
                <div className={styles.body}>
                  <div className={styles.studentRow}>
                    <div className={styles.avatar}>
                      {p.student_name
                        ?.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()}
                    </div>
                    <div className={styles.studentInfo}>
                      <div className={styles.studentName}>{p.student_name}</div>
                      <div className={styles.studentMeta}>{p.group_name}</div>
                    </div>
                    {p.course_number && (
                      <span className={styles.courseBadge}>{p.course_number} курс</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
