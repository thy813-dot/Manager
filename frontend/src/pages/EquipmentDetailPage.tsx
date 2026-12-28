import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { api } from '../api';
import Icon from '../components/Icon';
import { ErrorAlert, Loading, PageHeader, StatusBadge } from '../components/UI';
import type { Equipment, Inspection, Maintenance, ServiceOrder } from '../types';
import { formatCurrency, formatDate, getErrorMessage, statusLabel } from '../utils';

export default function EquipmentDetailPage() {
  const { id } = useParams();
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      api<Equipment>(`/equipment/${id}`),
      api<Maintenance[]>(`/maintenances?equipment_id=${id}`),
      api<ServiceOrder[]>(`/service-orders?equipment_id=${id}`),
      api<Inspection[]>(`/inspections?equipment_id=${id}`),
    ])
      .then(([equipmentData, maintenanceData, orderData, inspectionData]) => {
        setEquipment(equipmentData);
        setMaintenances(maintenanceData);
        setServiceOrders(orderData);
        setInspections(inspectionData);
        setError('');
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loading />;
  if (!equipment) return <ErrorAlert message={error || 'Equipamento não encontrado'} />;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Inventário"
        title={equipment.name}
        description={`Patrimônio ${equipment.asset_tag}`}
        actions={
          <>
            <Link className="button button-secondary" to={`/equipment/${equipment.id}/edit`}><Icon name="edit" />Editar</Link>
            <Link className="button" to={`/maintenances/new?equipment_id=${equipment.id}`}><Icon name="plus" />Nova manutenção</Link>
          </>
        }
      />
      <ErrorAlert message={error} />
      <section className="card detail-card">
        <div className="detail-identity">
          <span className="entity-avatar entity-avatar-large" aria-hidden="true">{equipment.name.charAt(0).toUpperCase()}</span>
          <div>
            <h2>Dados do equipamento</h2>
            <p>{equipment.brand || equipment.model || 'Equipamento médico-hospitalar'}</p>
          </div>
          <StatusBadge value={equipment.status} />
        </div>
        <dl className="description-list">
          <div><dt>Marca</dt><dd>{equipment.brand || '—'}</dd></div>
          <div><dt>Modelo</dt><dd>{equipment.model || '—'}</dd></div>
          <div><dt>Número de série</dt><dd>{equipment.serial_number || '—'}</dd></div>
          <div><dt>Localização</dt><dd>{equipment.location}</dd></div>
          <div><dt>Departamento</dt><dd>{equipment.department}</dd></div>
          <div><dt>Aquisição</dt><dd>{formatDate(equipment.acquisition_date)}</dd></div>
          <div><dt>Garantia</dt><dd>{formatDate(equipment.warranty_expiration)}</dd></div>
          <div><dt>Observações</dt><dd>{equipment.notes || '—'}</dd></div>
        </dl>
      </section>

      <section className="record-section">
        <div className="section-heading">
          <h2>Manutenções</h2>
          <Link to={`/maintenances/new?equipment_id=${equipment.id}`}>Nova manutenção</Link>
        </div>
        {maintenances.length === 0 ? (
          <p className="empty-inline">Nenhuma manutenção registrada.</p>
        ) : (
          <div className="record-list">
            {maintenances.map((item) => (
              <Link key={item.id} className="record-item" to={`/maintenances/${item.id}/edit`}>
                <div>
                  <strong>{statusLabel(item.type)} · {formatDate(item.scheduled_date)}</strong>
                  <small>{item.description} · {formatCurrency(item.cost)}</small>
                </div>
                <StatusBadge value={item.status} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="record-section">
        <div className="section-heading">
          <h2>Ordens de serviço</h2>
          <Link to={`/service-orders/new?equipment_id=${equipment.id}`}>Nova ordem</Link>
        </div>
        {serviceOrders.length === 0 ? (
          <p className="empty-inline">Nenhuma ordem de serviço registrada.</p>
        ) : (
          <div className="record-list">
            {serviceOrders.map((item) => (
              <Link key={item.id} className="record-item" to={`/service-orders/${item.id}/edit`}>
                <div>
                  <strong>OS #{item.id} · Prioridade {statusLabel(item.priority)}</strong>
                  <small>{item.problem}</small>
                </div>
                <StatusBadge value={item.status} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="record-section">
        <div className="section-heading">
          <h2>Inspeções</h2>
          <Link to={`/inspections/new?equipment_id=${equipment.id}`}>Nova inspeção</Link>
        </div>
        {inspections.length === 0 ? (
          <p className="empty-inline">Nenhuma inspeção registrada.</p>
        ) : (
          <div className="record-list">
            {inspections.map((item) => (
              <Link key={item.id} className="record-item" to={`/inspections/${item.id}/edit`}>
                <div>
                  <strong>{formatDate(item.inspection_date)} · {item.inspector_name}</strong>
                  <small>{item.nonconformities || 'Inspeção sem não conformidades registradas.'}</small>
                </div>
                <StatusBadge value={item.result} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
