import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { api } from '../api';
import { EmptyState, ErrorAlert, Field, Loading, PageHeader } from '../components/UI';
import type { Equipment, OrderPriority, OrderStatus, ServiceOrder, ServiceOrderPayload } from '../types';
import { getErrorMessage } from '../utils';

interface ServiceOrderFormState {
  equipment_id: string;
  priority: OrderPriority;
  status: OrderStatus;
  problem: string;
  solution: string;
  opened_by: string;
}

const emptyForm: ServiceOrderFormState = {
  equipment_id: '',
  priority: 'medium',
  status: 'open',
  problem: '',
  solution: '',
  opened_by: '',
};

export default function ServiceOrderFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedEquipmentId = searchParams.get('equipment_id') ?? '';
  const navigate = useNavigate();
  const [form, setForm] = useState<ServiceOrderFormState>(emptyForm);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api<Equipment[]>('/equipment'),
      id ? api<ServiceOrder>(`/service-orders/${id}`) : Promise.resolve(null),
    ])
      .then(([equipmentData, order]) => {
        if (!active) return;
        setEquipment(equipmentData);
        if (order) {
          setForm({
            equipment_id: String(order.equipment_id),
            priority: order.priority,
            status: order.status,
            problem: order.problem,
            solution: order.solution ?? '',
            opened_by: order.opened_by,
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

  function updateField<K extends keyof ServiceOrderFormState>(field: K, value: ServiceOrderFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload: ServiceOrderPayload = {
      equipment_id: Number(form.equipment_id),
      priority: form.priority,
      status: form.status,
      problem: form.problem,
      solution: form.solution || null,
      opened_by: form.opened_by,
    };

    try {
      await api<ServiceOrder>(id ? `/service-orders/${id}` : '/service-orders', {
        method: id ? 'PUT' : 'POST',
        body: payload,
      });
      navigate('/service-orders');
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
          description="As ordens de serviço precisam estar vinculadas a um equipamento do inventário."
          action={<Link className="button" to="/equipment/new">Cadastrar equipamento</Link>}
        />
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <PageHeader title={id ? `Editar OS #${id}` : 'Nova ordem de serviço'} description="Registre o problema, a prioridade e a solução." />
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
          <Field label="Prioridade" htmlFor="priority" required>
            <select id="priority" value={form.priority} onChange={(event) => updateField('priority', event.target.value as OrderPriority)}>
              <option value="low">Baixa</option>
              <option value="medium">Média</option>
              <option value="high">Alta</option>
              <option value="urgent">Urgente</option>
            </select>
          </Field>
          <Field label="Status" htmlFor="status" required>
            <select id="status" value={form.status} onChange={(event) => updateField('status', event.target.value as OrderStatus)}>
              <option value="open">Aberta</option>
              <option value="in_progress">Em andamento</option>
              <option value="waiting_parts">Aguardando peça</option>
              <option value="resolved">Resolvida</option>
              <option value="closed">Encerrada</option>
            </select>
          </Field>
          <Field label="Aberto por" htmlFor="opened_by" required>
            <input id="opened_by" value={form.opened_by} onChange={(event) => updateField('opened_by', event.target.value)} required />
          </Field>
          <Field label="Problema relatado" htmlFor="problem" required className="field-full">
            <textarea id="problem" rows={4} value={form.problem} onChange={(event) => updateField('problem', event.target.value)} required />
          </Field>
          <Field label="Solução aplicada" htmlFor="solution" className="field-full">
            <textarea id="solution" rows={4} value={form.solution} onChange={(event) => updateField('solution', event.target.value)} />
          </Field>
        </div>
        <div className="form-actions">
          <Link className="button button-ghost" to="/service-orders">Cancelar</Link>
          <button className="button" type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar ordem de serviço'}
          </button>
        </div>
      </form>
    </div>
  );
}
