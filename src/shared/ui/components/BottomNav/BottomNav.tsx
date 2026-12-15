import { NavLink } from 'react-router-dom';
import { Camera, Leaf, MessageCircle, Sun } from 'lucide-react';

const LINK = 'flex h-14 flex-col items-center justify-center gap-1 text-nav transition-colors duration-100';

type Props = {
  /** Центральная кнопка: проверить растение или добавить новое по фото. */
  onPhoto: () => void;
};

/**
 * Мобильная навигация: четыре подписанных пункта. Профиль — аватар на экране
 * «Сегодня», календарь и вишлист — в профиле (раньше были отдельными вкладками,
 * а чат был недоступен совсем).
 */
export const BottomNav = ({ onPhoto }: Props) => {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `${LINK} ${isActive ? 'text-accent' : 'text-text-muted'}`;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-[var(--z-nav)] grid grid-cols-4 border-t border-surface-glass-border bg-[var(--color-tab-bar)] pt-1 pb-[max(8px,env(safe-area-inset-bottom))] desktop:hidden">
      <NavLink to="/" end className={linkClass}>
        <Sun size={22} />
        Сегодня
      </NavLink>
      <NavLink to="/collection" className={linkClass}>
        <Leaf size={22} />
        Растения
      </NavLink>
      <button type="button" onClick={onPhoto} className={`${LINK} cursor-pointer text-text-secondary`}>
        <span className="flex h-8 w-11 items-center justify-center rounded-xl bg-accent text-text-inverse">
          <Camera size={20} />
        </span>
        Фото
      </button>
      <NavLink to="/chat" className={linkClass}>
        <MessageCircle size={22} />
        Помощник
      </NavLink>
    </nav>
  );
};
