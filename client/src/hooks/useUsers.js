import { useState, useEffect, useRef } from 'react';
import { userService } from '../services/userService';

export function useUsers(params = {}) {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const isFirstLoad = useRef(true);
  const paramsKey   = JSON.stringify(params);

  const load = async (showSpinner = false) => {
    try {
      // Спиннер только при первой загрузке или явном требовании
      if (showSpinner || isFirstLoad.current) {
        setLoading(true);
      }
      const data = await userService.getAll(params);
      setUsers(data);
      isFirstLoad.current = false;
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(isFirstLoad.current);
  }, [paramsKey]);

  return { users, setUsers, loading, reload: () => load(true) };
}

export function useMeta() {
  const [meta, setMeta] = useState({
    groups:      [],
    courses:     [],
    disciplines: [],
  });

  useEffect(() => {
    userService.getMeta()
      .then(setMeta)
      .catch(console.error);
  }, []);

  return meta;
}
