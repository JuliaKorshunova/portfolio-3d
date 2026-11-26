import React, { useState, useEffect } from 'react';
import { useUsers, useMeta } from '../../../hooks/useUsers';
import { userService } from '../../../services/userService';
import { ROLE_LABELS } from '../../../constants/roles';
import { ROUTES } from '../../../constants/routes';
import Spinner from '../../../components/ui/Spinner/Spinner';
import EmptyState from '../../../components/ui/EmptyState/EmptyState';
import Button from '../../../components/ui/Button/Button';
import SearchBar from '../../../components/ui/SearchBar/SearchBar';
import styles from './Users.module.css';
import { useNavigate, useLocation } from 'react-router-dom';

const ROLE_CLASS = {
  student: styles.roleStudent,
  teacher: styles.roleTeacher,
  admin: styles.roleAdmin,
};

const STATUS_CLASS = {
  active: styles.statusActive,
  blocked: styles.statusBlocked,
};

const STATUS_LABELS = {
  active: 'Активна',
  blocked: 'Заблокирована',
};

const ROLE_OPTIONS = [
  { value: 'student', label: 'Студент' },
  { value: 'teacher', label: 'Преподаватель' },
  { value: 'admin', label: 'Администратор' },
];

const FilterIcon = () => (
  <svg width="14" height="14" fill="none" viewBox="0 0 24 24"
    stroke="currentColor" strokeWidth="2">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4v16m8-8H4" />
  </svg>
);

const UsersIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
    stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
  </svg>
);

export default function Users() {
  const navigate = useNavigate();
  const meta = useMeta();

  const location = useLocation();

  useEffect(() => {
    if (location.state?.reload) {
      reload();
    }
  }, [location.state]);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [pendingRoles, setPendingRoles] = useState([]);
  const [pendingCourses, setPendingCourses] = useState([]);
  const [pendingGroups, setPendingGroups] = useState([]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const params = {};
  if (debouncedSearch) params.search = debouncedSearch;
  if (selectedRoles.length === 1) params.role = selectedRoles[0];
  if (selectedCourses.length === 1) params.course_id = selectedCourses[0];
  if (selectedGroups.length === 1) params.group_id = selectedGroups[0];

  const { users, loading, reload } = useUsers(params);

  const openFilters = () => {
    setPendingRoles([...selectedRoles]);
    setPendingCourses([...selectedCourses]);
    setPendingGroups([...selectedGroups]);
    setShowFilters(v => !v);
  };

  const applyFilters = () => {
    setSelectedRoles(pendingRoles);
    setSelectedCourses(pendingCourses);
    setSelectedGroups(pendingGroups);
    setShowFilters(false);
  };

  const toggleRole = v => setPendingRoles(p => p.includes(v) ? p.filter(x => x !== v) : [...p, v]);
  const toggleCourse = v => setPendingCourses(p => p.includes(v) ? p.filter(x => x !== v) : [...p, v]);
  const toggleGroup = v => setPendingGroups(p => p.includes(v) ? p.filter(x => x !== v) : [...p, v]);

  const handleDelete = async (id) => {
    if (!confirm('Удалить учётную запись?')) return;
    try { await userService.delete(id); reload(); }
    catch (err) { alert(err.message); }
  };

  const sortedCourses = [...(meta.courses || [])].sort((a, b) => a.number - b.number);
  const sortedGroups = [...(meta.groups || [])].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <div className={styles.header}>
        <h1 className={styles.title}>Пользователи</h1>
        <Button className={styles.createBtn} onClick={() => navigate(ROUTES.USERS_NEW)}>
          <PlusIcon />
          <span>Создать учетную запись</span>
        </Button>
      </div>

      <div className={styles.toolbar}>
        <SearchBar value={search} onChange={setSearch} placeholder="Поиск по ФИО" />
        <Button variant={showFilters ? 'primary' : 'secondary'} onClick={openFilters}>
          <FilterIcon /> Фильтры
        </Button>
      </div>

      {showFilters && (
        <div className={styles.filterPanel}>
          <div className={styles.filterHeader}>
            <span className={styles.filterTitle}>Параметры фильтрации</span>
            <button className={styles.resetAll}
              onClick={() => { setPendingRoles([]); setPendingCourses([]); setPendingGroups([]); }}>
              Сбросить все
            </button>
          </div>

          <div className={styles.filterGrid}>
            <div className={styles.filterRow}>
              <div className={styles.filterCol}>
                <div className={styles.filterLabel}>Роль</div>
                <div className={styles.chips}>
                  <button
                    className={`${styles.chip} ${pendingRoles.length === 0 ? styles.active : ''}`}
                    onClick={() => setPendingRoles([])}>
                    Все роли
                  </button>
                  {ROLE_OPTIONS.map(o => (
                    <button key={o.value}
                      className={`${styles.chip} ${pendingRoles.includes(o.value) ? styles.active : ''}`}
                      onClick={() => toggleRole(o.value)}>
                      {o.label}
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
                    Все курсы
                  </button>
                  {sortedCourses.map(c => (
                    <button key={c.id}
                      className={`${styles.chip} ${pendingCourses.includes(c.id) ? styles.active : ''}`}
                      onClick={() => toggleCourse(c.id)}>
                      {c.number} курс
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className={styles.filterLabel}>Учебная группа</div>
              <div className={styles.chips}>
                <button
                  className={`${styles.chip} ${pendingGroups.length === 0 ? styles.active : ''}`}
                  onClick={() => setPendingGroups([])}>
                  Все группы
                </button>
                {sortedGroups.map(g => (
                  <button key={g.id}
                    className={`${styles.chip} ${pendingGroups.includes(g.id) ? styles.active : ''}`}
                    onClick={() => toggleGroup(g.id)}>
                    {g.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.filterActions}>
            <Button variant="secondary" onClick={() => setShowFilters(false)}>Отмена</Button>
            <Button onClick={applyFilters}>Применить фильтры</Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className={styles.tableCard}>
          <div className="loading-center"><Spinner /></div>
        </div>
      ) : users.length === 0 ? (
        <EmptyState icon={<UsersIcon />} title="Пользователи не найдены" />
      ) : (
        <div className={styles.tableCard}>
          <table>
            <thead>
              <tr>
                <th>ФИО</th>
                <th>E-mail</th>
                <th>Телефон</th>
                <th>Роль</th>
                <th>Статус</th>
                <th>Дисциплина</th>
                <th>Группа</th>
                <th>Курс</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td data-label="ФИО" style={{ fontWeight: 500 }}>{u.full_name}</td>
                  <td data-label="E-mail">{u.email}</td>
                  <td data-label="Телефон">{u.phone || '—'}</td>
                  <td data-label="Роль">
                    <span className={`${styles.roleBadge} ${ROLE_CLASS[u.role]}`}>
                      {ROLE_LABELS[u.role]}
                    </span>
                  </td>
                  <td data-label="Статус">
                    <span className={`${styles.statusBadge} ${STATUS_CLASS[u.status] || styles.statusActive}`}>
                      {STATUS_LABELS[u.status] || 'Активна'}
                    </span>
                  </td>
                  <td data-label="Дисциплина">
                    {u.discipline_names && u.discipline_names !== '-' ? u.discipline_names : '—'}
                  </td>
                  <td data-label="Группа">{u.group_name || '—'}</td>
                  <td data-label="Курс">{u.course_number ? `${u.course_number} курс` : '—'}</td>
                  <td data-label="Действия">
                    <div className={styles.actions}>
                      <span className={styles.editIcon}
                        onClick={() => navigate(ROUTES.USERS_EDIT(u.id))}
                        title="Изменить">
                        <svg width="16" height="16" fill="none" viewBox="0 0 24 24"
                          stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </span>
                      <span className={styles.deleteIcon}
                        onClick={() => handleDelete(u.id)}
                        title="Удалить">
                        <svg width="16" height="16" fill="none" viewBox="0 0 24 24"
                          stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                          <path d="M10 11v6M14 11v6" />
                          <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                        </svg>
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}