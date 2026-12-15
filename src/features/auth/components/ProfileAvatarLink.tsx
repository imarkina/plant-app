import { Link } from 'react-router-dom';
import { deriveDisplayName } from '../../../shared/helpers';
import { useAuthContext } from '../hooks/useAuthContext';

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

/**
 * Вход в профиль на мобильном: в нижней навигации профиля нет, поэтому аватар стоит
 * в заголовке каждой вкладки. На десктопе профиль внизу боковой панели.
 */
export const ProfileAvatarLink = () => {
  const { user } = useAuthContext();

  return (
    <Link
      to="/profile"
      aria-label="Профиль"
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-glow text-body font-bold text-accent desktop:hidden"
    >
      {initials(deriveDisplayName(user?.email ?? null))}
    </Link>
  );
};
