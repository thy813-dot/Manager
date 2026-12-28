import type { ReactNode } from 'react';

import Icon from './Icon';

export default function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="auth-page">
      <section className="auth-shell">
        <aside className="auth-aside">
          <div className="auth-brand">
            <span className="brand-mark"><Icon name="activity" /></span>
            <div>
              <strong>Engenharia Clínica</strong>
              <small>Gestão de equipamentos</small>
            </div>
          </div>
          <div className="auth-aside-content">
            <p className="eyebrow">Controle em um só lugar</p>
            <h2>Tecnologia a serviço do cuidado.</h2>
            <p>Organize o parque tecnológico e facilite a rotina de quem cuida dos equipamentos.</p>
            <ul className="auth-benefits">
              <li><span><Icon name="equipment" /></span>Inventário completo</li>
              <li><span><Icon name="maintenance" /></span>Manutenções organizadas</li>
              <li><span><Icon name="inspection" /></span>Inspeções e não conformidades</li>
            </ul>
          </div>
          <p className="auth-aside-footer">Hospitais e clínicas</p>
        </aside>
        <div className="auth-card">
          <div className="auth-heading">
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
