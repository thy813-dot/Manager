import type { ReactNode } from 'react';

import { statusLabel } from '../utils';
import Icon from './Icon';

export function PageHeader({
  title,
  description,
  actions,
  eyebrow = 'Engenharia Clínica',
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="page-header">
      <div className="page-title-group">
        <p className="page-kicker">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={`badge badge-${value}`}>
      <span className="badge-dot" aria-hidden="true" />
      {statusLabel(value)}
    </span>
  );
}

export function Loading({ label = 'Carregando...', fullPage = false }: { label?: string; fullPage?: boolean }) {
  return (
    <div className={fullPage ? 'loading loading-full' : 'loading'} role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ErrorAlert({ message }: { message: string }) {
  if (!message) return null;
  return <div className="alert alert-error" role="alert"><Icon name="alert" /><span>{message}</span></div>;
}

export function SuccessAlert({ message }: { message: string }) {
  if (!message) return null;
  return <div className="alert alert-success" role="status"><Icon name="check" /><span>{message}</span></div>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon name="clipboard" /></div>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  required = false,
  children,
  className = '',
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`field ${className}`.trim()}>
      <label htmlFor={htmlFor}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
    </div>
  );
}
