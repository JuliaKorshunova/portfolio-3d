import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import styles from './SelectGroup.module.css';

export default function SelectGroup() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const discipline = searchParams.get('discipline') || '';

  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/groups', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(r => r.json())
      .then(data => { setGroups(data); setLoading(false); })
      .catch(() => { setError('Не удалось загрузить список групп'); setLoading(false); });
  }, []);

  const handleSubmit = async () => {
    if (!selectedGroup) { setError('Выберите группу'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/lti/select-group', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ group_id: parseInt(selectedGroup) })
      });
      if (!res.ok) throw new Error('Ошибка сохранения');
      navigate('/home', { replace: true });
    } catch (err) {
      setError('Не удалось сохранить группу. Попробуйте ещё раз.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <nav className={styles.navbar}>
        <div className={styles.navLogo}>
          <div className={styles.navLogoIcon}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
            </svg>
          </div>
          <span className={styles.navLogoText}>3D-Портфолио</span>
        </div>
      </nav>

      <div className={styles.content}>
        <div className={styles.card}>
          <div className={styles.title}>Выберите вашу учебную группу</div>
          {discipline && (
            <div className={styles.subtitle}>
              Дисциплина: <strong>{discipline}</strong>
            </div>
          )}
          <div className={styles.subtitle}>
            Это нужно сделать один раз для корректной работы системы.
          </div>

          {loading ? (
            <div className={styles.loading}>Загрузка групп...</div>
          ) : (
            <div className={styles.field}>
              <select
                className={styles.select}
                value={selectedGroup}
                onChange={e => { setSelectedGroup(e.target.value); setError(''); }}
              >
                <option value="">— Выберите группу —</option>
                {groups.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
          )}

          {error && <div className={styles.error}>{error}</div>}

          <button
            className={styles.submitBtn}
            onClick={handleSubmit}
            disabled={saving || loading || !selectedGroup}
          >
            {saving ? 'Сохранение...' : 'Продолжить'}
          </button>
        </div>
      </div>
    </div>
  );
}