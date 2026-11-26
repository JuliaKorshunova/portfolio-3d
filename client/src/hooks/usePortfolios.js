import { useState, useEffect } from 'react';
import { portfolioService } from '../services/portfolioService';

export function useMyPortfolios(params = null) {
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const paramsKey = params ? JSON.stringify(params) : null;

  const load = async () => {
    try {
      setLoading(true);
      // Если params = null, не делаем запрос
      if (!params) {
        setPortfolios([]);
        setLoading(false);
        return;
      }
      const data = await portfolioService.getMy(params);
      setPortfolios(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [paramsKey]);

  return { portfolios, setPortfolios, loading, error, reload: load };
}

export function useCatalog(params = null) {
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const paramsKey = params ? JSON.stringify(params) : null;

  const load = async () => {
    try {
      setLoading(true);
      if (!params) {
        setPortfolios([]);
        setLoading(false);
        return;
      }
      const data = await portfolioService.getCatalog(params);
      setPortfolios(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [paramsKey]);

  return { portfolios, loading, reload: load };
}
