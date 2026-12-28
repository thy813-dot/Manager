import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { api } from '../api';
import { EmptyState, ErrorAlert, Loading, PageHeader, StatusBadge } from '../components/UI';
import type { Equipment, ServiceOrder } from '../types';
import { formatDateTime, getEquipmentName, getErrorMessage, statusLabel } from '../utils';

export default function ServiceOrderListPage() {
  const [items, setItems] = useState<ServiceOrder[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set('status', status);

    Promise.all([
      api<ServiceOrder[]>(`/service-orders?${params.toString()}`),
      api<Equipment[]>('/equipment'),
    ])
      .then(([orderData, equipmentData]) => {
        if (!active) return;
        setItems(orderData);
        setEquipment(equipmentData);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [status]);

  return (
    <div className="page">
      <PageHeader
        title="Ordens de serviço"
        description="Abra, execute e encerre chamados de equipamentos."
        actions={<Link className="button" to="/service-orders/new">Nova ordem de serviço</Link>}
      />
      <div className="filters">
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Todos</option>
            <option value="open">Aberta</option>
            <option value="in_progress">Em andamento</option>
            <option value="waiting_parts">Aguardando peça</option>
            <option value="resolved">Resolvida</option>
            <option value="closed">Encerrada</option>
          </select>
        </div>
      </div>
      <ErrorAlert message={error} />
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma ordem de serviço encontrada"
          description="Abra um chamado para registrar a solução de um problema."
          action={<Link className="button" to="/service-orders/new">Nova ordem de serviço</Link>}
        />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>OS</th>
                <th>Equipamento</th>
                <th>Problema</th>
                <th>Prioridade</th>
                <th>Status</th>
                <th>Abertura</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td data-label="OS">#{item.id}</td>
                  <td data-label="Equipamento">{getEquipmentName(equipment, item.equipment_id)}</td>
                  <td data-label="Problema">{item.problem}</td>
                  <td data-label="Prioridade">{statusLabel(item.priority)}</td>
                  <td data-label="Status"><StatusBadge value={item.status} /></td>
                  <td data-label="Abertura">{formatDateTime(item.opened_at)}</td>
                  <td data-label="Ações" className="table-actions">
                    <Link className="button button-small button-secondary" to={`/service-orders/${item.id}/edit`}>Editar</Link>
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
