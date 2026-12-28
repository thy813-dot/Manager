import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { api } from '../api';
import { ErrorAlert, Field, Loading, PageHeader } from '../components/UI';
import type { Equipment, EquipmentPayload, EquipmentStatus } from '../types';
import { getErrorMessage } from '../utils';

const emptyForm: EquipmentPayload = {
  asset_tag: '',
  name: '',
  brand: '',
  model: '',
  serial_number: '',
  location: '',
  department: '',
  status: 'operational',
  acquisition_date: '',
  warranty_expiration: '',
  notes: '',
};

export default function EquipmentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<EquipmentPayload>(emptyForm);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    api<Equipment>(`/equipment/${id}`)
      .then((item) => {
        setForm({
          asset_tag: item.asset_tag,
          name: item.name,
          brand: item.brand ?? '',
          model: item.model ?? '',
          serial_number: item.serial_number ?? '',
          location: item.location,
          department: item.department,
          status: item.status,
          acquisition_date: item.acquisition_date ?? '',
          warranty_expiration: item.warranty_expiration ?? '',
          notes: item.notes ?? '',
        });
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [id]);

  function updateField<K extends keyof EquipmentPayload>(field: K, value: EquipmentPayload[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const saved = await api<Equipment>(id ? `/equipment/${id}` : '/equipment', {
        method: id ? 'PUT' : 'POST',
        body: form,
      });
      navigate(`/equipment/${saved.id}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="page page-narrow">
      <PageHeader title={id ? 'Editar equipamento' : 'Novo equipamento'} description="Dados de identificação e localização do ativo." />
      <ErrorAlert message={error} />
      <form className="entity-form card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <Field label="Número de patrimônio" htmlFor="asset_tag" required>
            <input id="asset_tag" value={form.asset_tag} onChange={(event) => updateField('asset_tag', event.target.value)} required />
          </Field>
          <Field label="Nome" htmlFor="name" required>
            <input id="name" value={form.name} onChange={(event) => updateField('name', event.target.value)} required />
          </Field>
          <Field label="Marca" htmlFor="brand">
            <input id="brand" value={form.brand ?? ''} onChange={(event) => updateField('brand', event.target.value)} />
          </Field>
          <Field label="Modelo" htmlFor="model">
            <input id="model" value={form.model ?? ''} onChange={(event) => updateField('model', event.target.value)} />
          </Field>
          <Field label="Número de série" htmlFor="serial_number">
            <input id="serial_number" value={form.serial_number ?? ''} onChange={(event) => updateField('serial_number', event.target.value)} />
          </Field>
          <Field label="Status" htmlFor="status" required>
            <select
              id="status"
              value={form.status}
              onChange={(event) => updateField('status', event.target.value as EquipmentStatus)}
            >
              <option value="operational">Operacional</option>
              <option value="maintenance">Em manutenção</option>
              <option value="out_of_service">Fora de serviço</option>
            </select>
          </Field>
          <Field label="Localização" htmlFor="location" required>
            <input id="location" value={form.location} onChange={(event) => updateField('location', event.target.value)} required />
          </Field>
          <Field label="Departamento" htmlFor="department" required>
            <input id="department" value={form.department} onChange={(event) => updateField('department', event.target.value)} required />
          </Field>
          <Field label="Data de aquisição" htmlFor="acquisition_date">
            <input id="acquisition_date" type="date" value={form.acquisition_date ?? ''} onChange={(event) => updateField('acquisition_date', event.target.value)} />
          </Field>
          <Field label="Fim da garantia" htmlFor="warranty_expiration">
            <input id="warranty_expiration" type="date" value={form.warranty_expiration ?? ''} onChange={(event) => updateField('warranty_expiration', event.target.value)} />
          </Field>
          <Field label="Observações" htmlFor="notes" className="field-full">
            <textarea id="notes" rows={4} value={form.notes ?? ''} onChange={(event) => updateField('notes', event.target.value)} />
          </Field>
        </div>
        <div className="form-actions">
          <Link className="button button-ghost" to={id ? `/equipment/${id}` : '/equipment'}>Cancelar</Link>
          <button className="button" type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar equipamento'}
          </button>
        </div>
      </form>
    </div>
  );
}
