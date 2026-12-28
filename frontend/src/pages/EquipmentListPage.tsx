import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { api } from '../api';
import Icon from '../components/Icon';
import { EmptyState, ErrorAlert, Loading, PageHeader, StatusBadge } from '../components/UI';
import type { Equipment } from '../types';
import { getErrorMessage } from '../utils';

export default function EquipmentListPage() {
  const [items, setItems] = useState<Equipment[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      api<Equipment[]>(`/equipment?${params.toString()}`)
        .then((data) => {
          if (!active) return;
          setItems(data);
          setError('');
        })
        .catch((requestError) => {
          if (active) setError(getErrorMessage(requestError));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [search, status]);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Inventário"
        title="Equipamentos"
        description="Inventário e situação atual do parque tecnológico."
        actions={<Link className="button" to="/equipment/new"><Icon name="plus" />Novo equipamento</Link>}
      />
      <div className="filters">
        <div className="field field-grow">
          <label htmlFor="search">Buscar</label>
          <input
            id="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nome, patrimônio ou número de série"
          />
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Todos</option>
            <option value="operational">Operacional</option>
            <option value="maintenance">Em manutenção</option>
            <option value="out_of_service">Fora de serviço</option>
          </select>
        </div>
      </div>
      <ErrorAlert message={error} />
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhum equipamento encontrado"
          description="Cadastre o primeiro equipamento ou ajuste os filtros da lista."
          action={<Link className="button" to="/equipment/new">Cadastrar equipamento</Link>}
        />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Equipamento</th>
                <th>Localização</th>
                <th>Departamento</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td data-label="Equipamento">
                    <div className="entity-cell">
                      <span className="entity-avatar" aria-hidden="true">{item.name.charAt(0).toUpperCase()}</span>
                      <div>
                        <strong>{item.name}</strong>
                        <small>{item.asset_tag}{item.serial_number ? ` · ${item.serial_number}` : ''}</small>
                      </div>
                    </div>
                  </td>
                  <td data-label="Localização">{item.location}</td>
                  <td data-label="Departamento">{item.department}</td>
                  <td data-label="Status"><StatusBadge value={item.status} /></td>
                  <td data-label="Ações" className="table-actions">
                    <Link className="button button-small button-secondary" to={`/equipment/${item.id}`}>Abrir</Link>
                    <Link className="button button-small button-ghost" to={`/equipment/${item.id}/edit`}>Editar</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
