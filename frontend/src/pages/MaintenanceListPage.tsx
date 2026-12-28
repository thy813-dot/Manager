import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { api } from '../api';
import { EmptyState, ErrorAlert, Loading, PageHeader, StatusBadge } from '../components/UI';
import type { Equipment, Maintenance } from '../types';
import { formatCurrency, formatDate, getEquipmentName, getErrorMessage } from '../utils';

export default function MaintenanceListPage() {
  const [items, setItems] = useState<Maintenance[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (status) params.set('status', status);

    Promise.all([
      api<Maintenance[]>(`/maintenances?${params.toString()}`),
      api<Equipment[]>('/equipment'),
    ])
      .then(([maintenanceData, equipmentData]) => {
        if (!active) return;
        setItems(maintenanceData);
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
  }, [type, status]);

  return (
    <div className="page">
      <PageHeader
        title="Manutenções"
        description="Planeje manutenções preventivas e corretivas e acompanhe o histórico."
        actions={<Link className="button" to="/maintenances/new">Nova manutenção</Link>}
      />
      <div className="filters">
        <div className="field">
          <label htmlFor="type">Tipo</label>
          <select id="type" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">Todos</option>
            <option value="preventive">Preventiva</option>
            <option value="corrective">Corretiva</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Todos</option>
            <option value="scheduled">Agendada</option>
            <option value="in_progress">Em andamento</option>
            <option value="completed">Concluída</option>
            <option value="cancelled">Cancelada</option>
          </select>
        </div>
      </div>
      <ErrorAlert message={error} />
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma manutenção encontrada"
          description="Agende uma manutenção preventiva ou corretiva."
          action={<Link className="button" to="/maintenances/new">Nova manutenção</Link>}
        />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Equipamento</th>
                <th>Tipo</th>
                <th>Agendada</th>
                <th>Status</th>
                <th>Técnico</th>
                <th>Custo</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td data-label="Equipamento">{getEquipmentName(equipment, item.equipment_id)}</td>
                  <td data-label="Tipo">{item.type === 'preventive' ? 'Preventiva' : 'Corretiva'}</td>
                  <td data-label="Agendada">{formatDate(item.scheduled_date)}</td>
                  <td data-label="Status"><StatusBadge value={item.status} /></td>
                  <td data-label="Técnico">{item.technician_name}</td>
                  <td data-label="Custo">{formatCurrency(item.cost)}</td>
                  <td data-label="Ações" className="table-actions">
                    <Link className="button button-small button-secondary" to={`/maintenances/${item.id}/edit`}>Editar</Link>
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
