import React from 'react';
import { useOutletContext } from 'react-router-dom';
import PortfolioForm from '../../../components/portfolio-form/PortfolioForm';

export default function PortfolioAdd() {
  const { activeDiscipline } = useOutletContext() || {};
  return <PortfolioForm initialDisciplineId={activeDiscipline} />;
}
