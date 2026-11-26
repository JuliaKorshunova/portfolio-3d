import React, { useState, useEffect } from 'react';
import { groupService } from '../../../services/groupService';
import { disciplineService } from '../../../services/disciplineService';
import Spinner from '../../../components/ui/Spinner/Spinner';
import styles from './Groups.module.css';

// Иконки Heroicons
const Icons = {
  Users: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  BookOpen: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  ),
  Plus: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4v16m8-8H4" />
    </svg>
  ),
  FolderPlus: () => (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 10.5v6m3-3H9m4.06-7.19-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44Z" />
    </svg>
  ),
  ChevronRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  ),
  // Новая иконка для состояния "Все добавлено"
  CheckBadge: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12.5L11 15.5L16 9" />
    </svg>
  ),
};

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupDiscs, setGroupDiscs] = useState([]);
  const [allDiscs, setAllDiscs] = useState([]);
  const [addDiscId, setAddDiscId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingDiscs, setLoadingDiscs] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    Promise.all([
      groupService.getAll(),
      disciplineService.getAll(),
    ]).then(([g, d]) => {
      setGroups(g);
      setAllDiscs(d);
      if (g.length) setSelectedGroup(g[0]);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedGroup) return;
    loadGroupDiscs();
  }, [selectedGroup]);

  const loadGroupDiscs = async () => {
    if (!selectedGroup) return;
    setLoadingDiscs(true);
    setAddDiscId('');
    try {
      const data = await groupService.getDisciplines(selectedGroup.id);
      setGroupDiscs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDiscs(false);
    }
  };

  const handleAdd = async () => {
    if (!addDiscId || !selectedGroup) return;
    setAdding(true);
    try {
      await groupService.addDiscipline(selectedGroup.id, addDiscId);
      await loadGroupDiscs();
      setAddDiscId('');
    } catch (err) {
      alert(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (discId) => {
    if (!confirm('Убрать дисциплину из группы?')) return;
    try {
      await groupService.removeDiscipline(selectedGroup.id, discId);
      setGroupDiscs(prev => prev.filter(d => d.id !== discId));
    } catch (err) {
      alert(err.message);
    }
  };

  const availableDiscs = allDiscs.filter(
    d => !groupDiscs.find(gd => gd.id === d.id)
  );

  if (loading) return <div className="loading-center"><Spinner /></div>;

  return (
    <>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Группы и дисциплины</h1>
        </div>
      </div>

      <div className={styles.layout}>
        {/* Список групп */}
        <div className={styles.groupCard}>
          <div className={styles.groupCardHeader}>
            <Icons.Users />
            <span>Список групп</span>
          </div>
          <div className={styles.groupList}>
            {groups.map(g => (
              <button
                key={g.id}
                className={`${styles.groupItem} ${selectedGroup?.id === g.id ? styles.active : ''}`}
                onClick={() => setSelectedGroup(g)}>
                <span className={styles.groupName}>{g.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Правая панель */}
        <div className={styles.discCard}>
          {selectedGroup ? (
            <>
              <div className={styles.discCardHeader}>
                <div className={styles.discCardTitle}>
                  <Icons.BookOpen />
                  <div>
                    <h2>Дисциплины группы</h2>
                    <p className={styles.discCardSubtitle}>{selectedGroup.name}</p>
                  </div>
                </div>
              </div>

              {loadingDiscs ? (
                <div className="loading-center"><Spinner /></div>
              ) : (
                <>
                  <div className={styles.discBody}>
                    {groupDiscs.length === 0 ? (
                      <div className={styles.empty}>
                        <div className={styles.emptyIcon}>
                          <Icons.FolderPlus />
                        </div>
                        <h3>Нет привязанных дисциплин</h3>
                        <p>Добавьте дисциплины, чтобы студенты могли их видеть</p>
                      </div>
                    ) : (
                      <div className={styles.discList}>
                        {groupDiscs.map(d => (
                          <div key={d.id} className={styles.discItem}>
                            <div className={styles.discItemContent}>
                              <div className={styles.discItemTitle}>{d.name}</div>
                              {d.teacher_names && d.teacher_names !== '—' && (
                                <div className={styles.discItemTeacher}>
                                  {d.teacher_names}
                                </div>
                              )}
                            </div>
                            <button
                              className={styles.removeBtn}
                              onClick={() => handleRemove(d.id)}
                              title="Удалить дисциплину">
                              <svg width="16" height="16" fill="none" viewBox="0 0 24 24"
                                stroke="currentColor" strokeWidth="2">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                                <path d="M10 11v6M14 11v6" />
                                <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Панель добавления */}
                  <div className={styles.addPanel}>
                    {availableDiscs.length === 0 ? (
                      <div className={styles.allAddedMessage}>
                        <Icons.CheckBadge />
                        <p>Все дисциплины уже добавлены в эту группу</p>
                      </div>
                    ) : (
                      <div className={styles.addRow}>
                        <select
                          className={styles.addSelect}
                          value={addDiscId}
                          onChange={e => setAddDiscId(e.target.value)}>
                          <option value="">Выберите дисциплину</option>
                          {availableDiscs.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                              {d.teachers?.length > 0
                                ? ` — ${d.teachers.map(t => t.full_name).join(', ')}`
                                : ' — преподаватель не назначен'}
                            </option>
                          ))}
                        </select>
                        <button
                          className={styles.addBtn}
                          onClick={handleAdd}
                          disabled={!addDiscId || adding}>
                          <Icons.Plus />
                          {adding ? 'Добавление...' : 'Добавить'}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                <Icons.Users />
              </div>
              <h3>Группа не выбрана</h3>
              <p>Выберите группу из списка слева</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}