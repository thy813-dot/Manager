import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { api } from '../api';
import { EmptyState, ErrorAlert, Field, Loading, PageHeader } from '../components/UI';
import type { Equipment, Inspection, InspectionPayload, InspectionResult } from '../types';
import { getErrorMessage } from '../utils';

const checklistFields = [
  { key: 'visual_condition', label: 'Condição visual' },
  { key: 'electrical_safety', label: 'Segurança elétrica' },
  { key: 'accessories', label: 'Acessórios' },
  { key: 'functionality', label: 'Funcionamento' },
  { key: 'cleanliness', label: 'Limpeza' },
] as const;

interface InspectionFormState {
  equipment_id: string;
  inspection_date: string;
  inspector_name: string;
  checklist: Record<string, string>;
  result: InspectionResult;
  nonconformities: string;
  notes: string;
}

const emptyForm: InspectionFormState = {
  equipment_id: '',
  inspection_date: '',
  inspector_name: '',
  checklist: {
    visual_condition: '',
    electrical_safety: '',
    accessories: '',
    functionality: '',
    cleanliness: '',
  },
  result: 'approved',
  nonconformities: '',
  notes: '',
};

export default function InspectionFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedEquipmentId = searchParams.get('equipment_id') ?? '';
  const navigate = useNavigate();
  const [form, setForm] = useState<InspectionFormState>(emptyForm);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api<Equipment[]>('/equipment'),
      id ? api<Inspection>(`/inspections/${id}`) : Promise.resolve(null),
    ])
      .then(([equipmentData, inspection]) => {
        if (!active) return;
        setEquipment(equipmentData);
        if (inspection) {
          setForm({
            equipment_id: String(inspection.equipment_id),
            inspection_date: inspection.inspection_date,
            inspector_name: inspection.inspector_name,
            checklist: { ...emptyForm.checklist, ...inspection.checklist },
            result: inspection.result,
            nonconformities: inspection.nonconformities ?? '',
            notes: inspection.notes ?? '',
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

  function updateField<K extends keyof InspectionFormState>(field: K, value: InspectionFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload: InspectionPayload = {
      equipment_id: Number(form.equipment_id),
      inspection_date: form.inspection_date,
      inspector_name: form.inspector_name,
      checklist: form.checklist,
      result: form.result,
      nonconformities: form.nonconformities || null,
      notes: form.notes || null,
    };

    try {
      await api<Inspection>(id ? `/inspections/${id}` : '/inspections', {
        method: id ? 'PUT' : 'POST',
        body: payload,
      });
      navigate('/inspections');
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
          description="As inspeções precisam estar vinculadas a um equipamento do inventário."
          action={<Link className="button" to="/equipment/new">Cadastrar equipamento</Link>}
        />
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <PageHeader title={id ? 'Editar inspeção' : 'Nova inspeção'} description="Preencha o checklist técnico e o resultado." />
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
          <Field label="Data da inspeção" htmlFor="inspection_date" required>
            <input id="inspection_date" type="date" value={form.inspection_date} onChange={(event) => updateField('inspection_date', event.target.value)} required />
          </Field>
          <Field label="Inspetor" htmlFor="inspector_name" required>
            <input id="inspector_name" value={form.inspector_name} onChange={(event) => updateField('inspector_name', event.target.value)} required />
          </Field>
          <Field label="Resultado" htmlFor="result" required>
            <select id="result" value={form.result} onChange={(event) => updateField('result', event.target.value as InspectionResult)}>
              <option value="approved">Aprovada</option>
              <option value="non_conforming">Não conforme</option>
            </select>
          </Field>
        </div>
        <fieldset className="checklist-fieldset">
          <legend>Checklist técnico</legend>
          <div className="checklist-grid">
            {checklistFields.map((field) => (
              <Field key={field.key} label={field.label} htmlFor={field.key} required>
                <select
                  id={field.key}
                  value={form.checklist[field.key]}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      checklist: { ...current.checklist, [field.key]: event.target.value },
                    }))
                  }
                  required
                >
                  <option value="">Selecione</option>
                  <option value="ok">Conforme</option>
                  <option value="non_conforming">Não conforme</option>
                  <option value="not_applicable">Não aplicável</option>
                </select>
              </Field>
            ))}
          </div>
        </fieldset>
        <div className="form-grid">
          <Field label="Não conformidades" htmlFor="nonconformities" required={form.result === 'non_conforming'} className="field-full">
            <textarea
              id="nonconformities"
              rows={4}
              value={form.nonconformities}
              onChange={(event) => updateField('nonconformities', event.target.value)}
              required={form.result === 'non_conforming'}
            />
          </Field>
          <Field label="Observações" htmlFor="notes" className="field-full">
            <textarea id="notes" rows={3} value={form.notes} onChange={(event) => updateField('notes', event.target.value)} />
          </Field>
        </div>
        <div className="form-actions">
          <Link className="button button-ghost" to="/inspections">Cancelar</Link>
          <button className="button" type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar inspeção'}
          </button>
        </div>
      </form>
    </div>
  );
}
