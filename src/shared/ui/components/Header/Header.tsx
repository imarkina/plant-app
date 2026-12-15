import type { ReactNode } from 'react';

type Props = {
  title?: string;
  /** Подзаголовок под заголовком: дата, сводка. */
  subtitle?: ReactNode;
  /** Действие справа от заголовка (кнопка «Добавить», аватар профиля). */
  action?: ReactNode;
};

/**
 * Заголовок страницы. Переключатель темы отсюда убран: он дублировал профиль,
 * а по умолчанию тема и так следует системной.
 */
export const Header = ({ title, subtitle, action }: Props) => {
  if (!title && !action) {
    return null;
  }

  return (
    <header className="mb-5 flex items-start justify-between gap-3 pt-1">
      <div className="min-w-0">
        {title && <h1 className="text-h1 desktop:text-h1-lg text-text-primary">{title}</h1>}
        {subtitle && <div className="mt-1 text-body-sm text-text-muted">{subtitle}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
};
