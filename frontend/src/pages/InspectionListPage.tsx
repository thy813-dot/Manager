import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { api } from '../api';
import { EmptyState, ErrorAlert, Loading, PageHeader, StatusBadge } from '../components/UI';
import type { Equipment, Inspection } from '../types';
import { formatDate, getEquipmentName, getErrorMessage } from '../utils';

export default function InspectionListPage() {
  const [items, setItems] = useState<Inspection[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (result) params.set('result', result);

    Promise.all([
      api<Inspection[]>(`/inspections?${params.toString()}`),
      api<Equipment[]>('/equipment'),
    ])
      .then(([inspectionData, equipmentData]) => {
        if (!active) return;
        setItems(inspectionData);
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
  }, [result]);

  return (
    <div className="page">
      <PageHeader
        title="Inspeções"
        description="Registre checklists técnicos e não conformidades."
        actions={<Link className="button" to="/inspections/new">Nova inspeção</Link>}
      />
      <div className="filters">
        <div className="field">
          <label htmlFor="result">Resultado</label>
          <select id="result" value={result} onChange={(event) => setResult(event.target.value)}>
            <option value="">Todos</option>
            <option value="approved">Aprovada</option>
            <option value="non_conforming">Não conforme</option>
          </select>
        </div>
      </div>
      <ErrorAlert message={error} />
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma inspeção encontrada"
          description="Registre a primeira inspeção técnica de um equipamento."
          action={<Link className="button" to="/inspections/new">Nova inspeção</Link>}
        />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Equipamento</th>
                <th>Data</th>
                <th>Inspetor</th>
                <th>Resultado</th>
                <th>Não conformidades</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td data-label="Equipamento">{getEquipmentName(equipment, item.equipment_id)}</td>
                  <td data-label="Data">{formatDate(item.inspection_date)}</td>
                  <td data-label="Inspetor">{item.inspector_name}</td>
                  <td data-label="Resultado"><StatusBadge value={item.result} /></td>
                  <td data-label="Não conformidades">{item.nonconformities || '—'}</td>
                  <td data-label="Ações" className="table-actions">
                    <Link className="button button-small button-secondary" to={`/inspections/${item.id}/edit`}>Editar</Link>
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
