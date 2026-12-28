import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { api } from '../api';
import { EmptyState, ErrorAlert, Field, Loading, PageHeader } from '../components/UI';
import type { Equipment, Maintenance, MaintenancePayload, MaintenanceStatus, MaintenanceType } from '../types';
import { getErrorMessage } from '../utils';

interface MaintenanceFormState {
  equipment_id: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  scheduled_date: string;
  performed_date: string;
  description: string;
  technician_name: string;
  cost: string;
  notes: string;
}

const emptyForm: MaintenanceFormState = {
  equipment_id: '',
  type: 'preventive',
  status: 'scheduled',
  scheduled_date: '',
  performed_date: '',
  description: '',
  technician_name: '',
  cost: '0',
  notes: '',
};

export default function MaintenanceFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedEquipmentId = searchParams.get('equipment_id') ?? '';
  const navigate = useNavigate();
  const [form, setForm] = useState<MaintenanceFormState>(emptyForm);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api<Equipment[]>('/equipment'),
      id ? api<Maintenance>(`/maintenances/${id}`) : Promise.resolve(null),
    ])
      .then(([equipmentData, maintenance]) => {
        if (!active) return;
        setEquipment(equipmentData);
        if (maintenance) {
          setForm({
            equipment_id: String(maintenance.equipment_id),
            type: maintenance.type,
            status: maintenance.status,
            scheduled_date: maintenance.scheduled_date,
            performed_date: maintenance.performed_date ?? '',
            description: maintenance.description,
            technician_name: maintenance.technician_name,
            cost: String(maintenance.cost),
            notes: maintenance.notes ?? '',
          });
        } else if (preselectedEquipmentId) {
          setForm((current) => ({ ...current, equipment_id: preselectedEquipmentId }));
        }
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
  }, [id, preselectedEquipmentId]);

  function updateField<K extends keyof MaintenanceFormState>(field: K, value: MaintenanceFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload: MaintenancePayload = {
      equipment_id: Number(form.equipment_id),
      type: form.type,
      status: form.status,
      scheduled_date: form.scheduled_date,
      performed_date: form.performed_date || null,
      description: form.description,
      technician_name: form.technician_name,
      cost: form.cost === '' ? 0 : Number(form.cost),
      notes: form.notes || null,
    };

    try {
      await api<Maintenance>(id ? `/maintenances/${id}` : '/maintenances', {
        method: id ? 'PUT' : 'POST',
        body: payload,
      });
      navigate('/maintenances');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (equipment.length === 0) {
    return (
      <div className="page page-narrow">
        <EmptyState
          title="Cadastre um equipamento primeiro"
          description="As manutenções precisam estar vinculadas a um equipamento do inventário."
          action={<Link className="button" to="/equipment/new">Cadastrar equipamento</Link>}
        />
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <PageHeader title={id ? 'Editar manutenção' : 'Nova manutenção'} description="Agende e registre a execução do serviço." />
      <ErrorAlert message={error} />
      <form className="entity-form card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <Field label="Equipamento" htmlFor="equipment_id" required>
            <select id="equipment_id" value={form.equipment_id} onChange={(event) => updateField('equipment_id', event.target.value)} required>
              <option value="">Selecione</option>
              {equipment.map((item) => (
                <option key={item.id} value={item.id}>{item.name} · {item.asset_tag}</option>
              ))}
            </select>
          </Field>
          <Field label="Tipo" htmlFor="type" required>
            <select id="type" value={form.type} onChange={(event) => updateField('type', event.target.value as MaintenanceType)}>
              <option value="preventive">Preventiva</option>
              <option value="corrective">Corretiva</option>
            </select>
          </Field>
          <Field label="Status" htmlFor="status" required>
            <select id="status" value={form.status} onChange={(event) => updateField('status', event.target.value as MaintenanceStatus)}>
              <option value="scheduled">Agendada</option>
              <option value="in_progress">Em andamento</option>
              <option value="completed">Concluída</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </Field>
          <Field label="Técnico responsável" htmlFor="technician_name" required>
            <input id="technician_name" value={form.technician_name} onChange={(event) => updateField('technician_name', event.target.value)} required />
          </Field>
          <Field label="Data agendada" htmlFor="scheduled_date" required>
            <input id="scheduled_date" type="date" value={form.scheduled_date} onChange={(event) => updateField('scheduled_date', event.target.value)} required />
          </Field>
          <Field label="Data de execução" htmlFor="performed_date">
            <input id="performed_date" type="date" value={form.performed_date} onChange={(event) => updateField('performed_date', event.target.value)} />
          </Field>
          <Field label="Custo (R$)" htmlFor="cost">
            <input id="cost" type="number" min="0" step="0.01" value={form.cost} onChange={(event) => updateField('cost', event.target.value)} />
          </Field>
          <Field label="Descrição do serviço" htmlFor="description" required className="field-full">
            <textarea id="description" rows={4} value={form.description} onChange={(event) => updateField('description', event.target.value)} required />
          </Field>
          <Field label="Observações" htmlFor="notes" className="field-full">
            <textarea id="notes" rows={3} value={form.notes} onChange={(event) => updateField('notes', event.target.value)} />
          </Field>
        </div>
        <div className="form-actions">
          <Link className="button button-ghost" to="/maintenances">Cancelar</Link>
          <button className="button" type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar manutenção'}
          </button>
        </div>
      </form>
    </div>
  );
}
