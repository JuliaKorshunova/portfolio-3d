import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { portfolioService } from '../../../services/portfolioService';
import PortfolioForm from '../../../components/portfolio-form/PortfolioForm';
import Spinner from '../../../components/ui/Spinner/Spinner';

export default function PortfolioEdit() {
  const { id } = useParams();
  const [portfolio, setPortfolio] = useState(null);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    portfolioService.getById(id)
      .then(setPortfolio)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleFileDeleted = (fileId) => {
    setPortfolio(prev => ({
      ...prev,
      files: prev.files.filter(f => f.id !== fileId)
    }));
  };

  if (loading) return <div className="loading-center"><Spinner /></div>;
  if (!portfolio) return <div style={{ padding: 32 }}>Портфолио не найдено</div>;

  return (
    <PortfolioForm
      initialData={portfolio}
      portfolioId={id}
      onFileDeleted={handleFileDeleted}
    />
  );
}
