import { useEffect, useState, type FormEvent } from 'react';

import { api } from '../api';
import { ErrorAlert, Field, Loading, PageHeader, SuccessAlert } from '../components/UI';
import type { User, UserRole } from '../types';
import { formatDate, getErrorMessage, statusLabel } from '../utils';

interface UserFormState {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const emptyForm: UserFormState = {
  name: '',
  email: '',
  password: '',
  role: 'technician',
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState<UserFormState>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api<User[]>('/users')
      .then(setUsers)
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  function updateField<K extends keyof UserFormState>(field: K, value: UserFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const created = await api<User>('/users', { method: 'POST', body: form });
      setUsers((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
      setForm(emptyForm);
      setSuccess('Usuário criado com sucesso');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <PageHeader title="Usuários" description="Gerencie o acesso de administradores e técnicos." />
      <ErrorAlert message={error} />
      <SuccessAlert message={success} />
      <div className="users-layout">
        <section className="card">
          <h2>Criar usuário</h2>
          <form className="entity-form" onSubmit={handleSubmit}>
            <div className="form-grid form-grid-single">
              <Field label="Nome" htmlFor="name" required>
                <input id="name" value={form.name} onChange={(event) => updateField('name', event.target.value)} required />
              </Field>
              <Field label="E-mail" htmlFor="email" required>
                <input id="email" type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} required />
              </Field>
              <Field label="Senha" htmlFor="password" required>
                <input id="password" type="password" minLength={12} value={form.password} onChange={(event) => updateField('password', event.target.value)} required />
                <small className="field-hint">Use pelo menos 12 caracteres, com letras e números.</small>
              </Field>
              <Field label="Perfil" htmlFor="role" required>
                <select id="role" value={form.role} onChange={(event) => updateField('role', event.target.value as UserRole)}>
                  <option value="technician">Técnico</option>
                  <option value="admin">Administrador</option>
                </select>
              </Field>
            </div>
            <div className="form-actions">
              <button className="button" type="submit" disabled={saving}>
                {saving ? 'Criando...' : 'Criar usuário'}
              </button>
            </div>
          </form>
        </section>
        <section className="card">
          <h2>Usuários cadastrados</h2>
          {loading ? (
            <Loading />
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>E-mail</th>
                    <th>Perfil</th>
                    <th>Criado em</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td data-label="Nome">{user.name}</td>
                      <td data-label="E-mail">{user.email}</td>
                      <td data-label="Perfil">{statusLabel(user.role)}</td>
                      <td data-label="Criado em">{formatDate(user.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
