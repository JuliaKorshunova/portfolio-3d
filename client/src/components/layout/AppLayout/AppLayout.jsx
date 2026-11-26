import React, { useState, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../Navbar/Navbar';
import Sidebar from '../Sidebar/Sidebar';
import styles from './AppLayout.module.css';
import { ROUTES } from '../../../constants/routes';

export default function AppLayout({ children, showSidebar = true }) {

  // Состояние выбранной дисциплины: восстанавливается из localStorage
  const [activeDiscipline, setActiveDiscipline] = useState(() => {
    const saved = localStorage.getItem('activeDiscipline');
    return saved ? Number(saved) : null;
  });

  // Флаг видимости боковой панели (для адаптивного режима)
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Текущий путь для определения главной страницы
  const location = useLocation();

  // Обновление активной дисциплины с сохранением в localStorage
  const handleSetActiveDiscipline = useCallback((value) => {
    const resolved =
      typeof value === 'function'
        ? value(activeDiscipline)
        : value;
    // Сохранение выбранной дисциплины в localStorage
    if (resolved) {
      localStorage.setItem(
        'activeDiscipline',
        String(resolved)
      );
    } else {
      // Удаление значения при отсутствии дисциплины
      localStorage.removeItem('activeDiscipline');
    }
    setActiveDiscipline(resolved);
  }, [activeDiscipline]);

  // Проверка, является ли текущий маршрут главной страницей
  const isHome = location.pathname === ROUTES.HOME;

  return (
    <div className={styles.layout}>
      {showSidebar && (
        <>
           {/* Затемнение фона при открытой боковой панели (только на мобильных устройствах) */}
          {sidebarOpen && (
            <div
              className={styles.overlay}
              onClick={() => setSidebarOpen(false)} // Закрытие панели после выбора дисциплины
            />
          )}
          <Sidebar
            activeDiscipline={activeDiscipline}
            onDisciplineChange={(id) => {
              // Изменение активной дисциплины
              handleSetActiveDiscipline(id);
              // Закрытие sidebar после выбора дисциплины
              setSidebarOpen(false);
            }}
            // Состояние отображения sidebar
            isOpen={sidebarOpen}
            // Закрытие sidebar
            onClose={() => setSidebarOpen(false)}
          />
        </>
      )}
      <Navbar
        // Переключение sidebar
        onMenuClick={() =>
          setSidebarOpen(v => !v)
        }
      />
      <main
        className={`
          ${styles.main}
          ${!showSidebar ? styles.mainFull : ''}
          ${isHome ? styles.mainNoPadding : ''}
        `}
      >
        {/* Отображение вложенных маршрутов */}
        {children || (
          <Outlet
            context={{
              // Передача текущей дисциплины
              activeDiscipline,
              // Передача функции изменения дисциплины
              setActiveDiscipline:
                handleSetActiveDiscipline,
            }}
          />
        )}
      </main>
    </div>
  );
}
