import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useOutletContext, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ROUTES } from './constants/routes';

import AppLayout from './components/layout/AppLayout/AppLayout';
import Spinner   from './components/ui/Spinner/Spinner';

import LandingPage    from './pages/LandingPage/LandingPage';
import LoginPage      from './pages/LoginPage/LoginPage';
import ForgotPassword from './pages/ForgotPassword/ForgotPassword';
import ResetPassword  from './pages/ResetPassword/ResetPassword';
import NotFound       from './pages/NotFound/NotFound';
import ProfilePage    from './pages/ProfilePage/ProfilePage';
import PortfolioView  from './pages/PortfolioView/PortfolioView';
import LtiLogin       from './pages/LtiLogin/LtiLogin';
import SelectGroup    from './pages/SelectGroup/SelectGroup';

import PortfolioList from './pages/student/PortfolioList/PortfolioList';
import PortfolioAdd  from './pages/student/PortfolioAdd/PortfolioAdd';
import PortfolioEdit from './pages/student/PortfolioEdit/PortfolioEdit';

import Catalog          from './pages/teacher/Catalog/Catalog';
import StudentPortfolio from './pages/teacher/StudentPortfolio/StudentPortfolio';

import Users      from './pages/admin/Users/Users';
import CreateUser from './pages/admin/CreateUser/CreateUser';
import EditUser   from './pages/admin/EditUser/EditUser';
import Groups     from './pages/admin/Groups/Groups';

// Глобальный обработчик токена восстановления пароля
function TokenRedirectHandler({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    
    if (
      token &&
      !location.pathname.includes('reset-password') &&
      !location.pathname.includes('lti-login') &&
      !location.pathname.includes('select-group')
    ) {
      navigate(`/reset-password?token=${token}`, { replace: true });
    }
  }, [location, navigate]);

  return children;
}

function PublicLanding() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><Spinner /></div>;
  if (user)    return <Navigate to={ROUTES.HOME} replace />;
  return <LandingPage />;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><Spinner /></div>;
  if (user)    return <Navigate to={ROUTES.HOME} replace />;
  return children;
}

function RequireAuth({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><Spinner /></div>;
  if (!user)   return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={ROUTES.HOME} replace />;
  }
  return children;
}

function SmartPortfolioList() {
  return (
    <RequireAuth roles={['student']}>
      <PortfolioList />
    </RequireAuth>
  );
}

function SmartCatalog() {
  const { user } = useAuth();
  const context  = useOutletContext() || {};
  const { activeDiscipline, setActiveDiscipline } = context;

  useEffect(() => {
    const disciplines = user?.disciplines || [];
    if (disciplines.length > 0 && setActiveDiscipline) {
      setActiveDiscipline(prev => prev ?? disciplines[0].id);
    }
  }, []);

  return (
    <RequireAuth roles={['teacher', 'admin']}>
      <Catalog />
    </RequireAuth>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TokenRedirectHandler>
          <Routes>
            {/* Публичная главная — / */}
            <Route path="/" element={<PublicLanding />} />

            {/* Публичные страницы */}
            <Route path="/login"           element={<PublicOnly><LoginPage /></PublicOnly>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password"  element={<ResetPassword />} />

            {/* LTI вход из Moodle */}
            <Route path="/lti-login"    element={<LtiLogin />} />
            <Route path="/select-group" element={<SelectGroup />} />

            {/* Все авторизованные маршруты внутри AppLayout */}
            <Route element={<RequireAuth><AppLayout /></RequireAuth>}>

              {/* Главная для авторизованных — /home */}
              <Route path={ROUTES.HOME} element={<LandingPage />} />

              {/* Общие */}
              <Route path={ROUTES.PROFILE}          element={<ProfilePage />} />
              <Route path={ROUTES.PORTFOLIO_VIEW()} element={<PortfolioView />} />

              {/* Студент */}
              <Route path={ROUTES.PORTFOLIO} element={<SmartPortfolioList />} />
              <Route path={ROUTES.PORTFOLIO_NEW} element={
                <RequireAuth roles={['student']}><PortfolioAdd /></RequireAuth>
              } />
              <Route path={ROUTES.PORTFOLIO_EDIT()} element={
                <RequireAuth roles={['student']}><PortfolioEdit /></RequireAuth>
              } />

              {/* Преподаватель + Администратор */}
              <Route path={ROUTES.CATALOG} element={<SmartCatalog />} />
              <Route path={ROUTES.STUDENT_PORTFOLIO()} element={
                <RequireAuth roles={['teacher','admin']}><StudentPortfolio /></RequireAuth>
              } />

              {/* Администратор */}
              <Route path={ROUTES.USERS} element={
                <RequireAuth roles={['admin']}><Users /></RequireAuth>
              } />
              <Route path={ROUTES.USERS_NEW} element={
                <RequireAuth roles={['admin']}><CreateUser /></RequireAuth>
              } />
              <Route path={ROUTES.USERS_EDIT()} element={
                <RequireAuth roles={['admin']}><EditUser /></RequireAuth>
              } />
              <Route path={ROUTES.GROUPS} element={
                <RequireAuth roles={['admin']}><Groups /></RequireAuth>
              } />

            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TokenRedirectHandler>
      </AuthProvider>
    </BrowserRouter>
  );
}