import { useEffect, useRef, useCallback } from 'react';

const IDLE_TIMEOUT = 30 * 60 * 1000; // 30 минут
const WARNING_TIME = 60 * 1000;      // предупреждение за 1 минуту

export function useIdleTimer({ onIdle, onWarning }) {
  const idleTimer   = useRef(null);
  const warnTimer   = useRef(null);

  const reset = useCallback(() => {
    clearTimeout(idleTimer.current);
    clearTimeout(warnTimer.current);

    // Предупреждение за 1 минуту до выхода
    warnTimer.current = setTimeout(() => {
      onWarning?.();
    }, IDLE_TIMEOUT - WARNING_TIME);

    // Выход через 30 минут
    idleTimer.current = setTimeout(() => {
      onIdle?.();
    }, IDLE_TIMEOUT);
  }, [onIdle, onWarning]);

  useEffect(() => {
    const events = [
      'mousedown', 'mousemove', 'keydown',
      'scroll', 'touchstart', 'click', 'keypress',
    ];

    events.forEach(e => window.addEventListener(e, reset, { passive: true }));
    reset(); // Запускаем таймер при монтировании

    return () => {
      events.forEach(e => window.removeEventListener(e, reset));
      clearTimeout(idleTimer.current);
      clearTimeout(warnTimer.current);
    };
  }, [reset]);
}
