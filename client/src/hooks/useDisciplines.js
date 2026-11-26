import { useState, useEffect } from 'react';
import { disciplineService } from '../services/disciplineService';
import { useAuth }           from '../context/AuthContext';

export function useDisciplines() {
  const [disciplines, setDisciplines] = useState([]);

  useEffect(() => {
    disciplineService.getAll()
      .then(setDisciplines)
      .catch(console.error);
  }, []);

  return disciplines;
}

export function useDisciplineTeacher(disciplineId) {
  const [teacher, setTeacher] = useState('');

  useEffect(() => {
    if (!disciplineId) { setTeacher(''); return; }
    disciplineService.getTeacher(disciplineId)
      .then(data => setTeacher(data?.full_name || 'Не назначен'))
      .catch(() => setTeacher(''));
  }, [disciplineId]);

  return teacher;
}
