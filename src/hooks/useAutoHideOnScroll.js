import { useEffect, useRef, useState } from 'react';

export function useAutoHideOnScroll(resetKey) {
  const [visible, setVisible] = useState(true);
  const lastYRef = useRef(0);
  const tickingRef = useRef(false);

  useEffect(() => {
    setVisible(true);
    lastYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
  }, [resetKey]);

  useEffect(() => {
    lastYRef.current = window.scrollY;

    const handleScroll = () => {
      if (tickingRef.current) return;
      tickingRef.current = true;
      window.requestAnimationFrame(() => {
        const y = Math.max(0, window.scrollY);
        const delta = y - lastYRef.current;
        const nearBottom =
          window.innerHeight + y >= document.documentElement.scrollHeight - 24;

        if (y <= 48 || nearBottom) {
          setVisible(true);
          lastYRef.current = y;
        } else if (delta > 8 && y > 72) {
          setVisible(false);
          lastYRef.current = y;
        } else if (delta < -6) {
          setVisible(true);
          lastYRef.current = y;
        }
        tickingRef.current = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return visible;
}
