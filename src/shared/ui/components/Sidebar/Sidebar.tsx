import { NavLink } from 'react-router-dom';
import { Camera, Leaf, MessageCircle, Sun, User } from 'lucide-react';
import { useAuthContext } from '../../../../features/auth';
import { deriveDisplayName } from '../../../helpers';

const items = [
  { to: '/', label: 'Сегодня', icon: Sun, end: true },
  { to: '/collection', label: 'Растения', icon: Leaf, end: false },
  { to: '/chat', label: 'Помощник', icon: MessageCircle, end: false },
];

type Props = {
  onPhoto: () => void;
};

/** Левая навигация на десктопе (≥1024px) — те же пункты, что в BottomNav, плюс профиль. */
export const Sidebar = ({ onPhoto }: Props) => {
  const { user } = useAuthContext();

  return (
    <aside className="fixed top-0 bottom-0 left-0 z-[var(--z-nav)] hidden w-60 flex-col gap-2 overflow-y-auto border-r border-surface-glass-border bg-bg-secondary px-4 py-6 desktop:flex">
      <div className="mb-4 flex items-center gap-2 px-2 text-accent">
        <Leaf size={22} />
        <span className="text-h4 text-text-primary">Plant Parent</span>
      </div>

      <nav className="flex flex-col gap-1">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-body font-semibold transition-colors duration-100 ${
                isActive ? 'bg-accent-glow text-accent' : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary'
              }`
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        onClick={onPhoto}
        className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-3 py-3 text-body font-semibold text-text-inverse"
      >
        <Camera size={18} /> Фото растения
      </button>

      <NavLink
        to="/profile"
        className={({ isActive }) =>
          `mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors duration-100 ${
            isActive ? 'bg-accent-glow' : 'hover:bg-bg-tertiary'
          }`
        }
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-bg-tertiary text-accent">
          <User size={18} />
        </span>
        <span className="truncate text-body font-semibold text-text-primary">
          {deriveDisplayName(user?.email ?? null)}
        </span>
      </NavLink>
    </aside>
  );
};
