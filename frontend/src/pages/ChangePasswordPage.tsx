import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import Icon from '../components/Icon';
import { ErrorAlert, Field, PageHeader, SuccessAlert } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils';

export default function ChangePasswordPage() {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword !== confirmation) {
      setError('As senhas não coincidem');
      return;
    }

    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmation('');
      setSuccess('Senha alterada com sucesso. Sua sessão foi atualizada.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page page-narrow">
      <PageHeader
        eyebrow="Segurança"
        title="Alterar senha"
        description="Mantenha sua conta protegida com uma senha forte e exclusiva."
      />
      <ErrorAlert message={error} />
      <SuccessAlert message={success} />
      <form className="entity-form card" onSubmit={handleSubmit}>
        <div className="form-grid form-grid-single">
          <Field label="Senha atual" htmlFor="current_password" required>
            <div className="input-icon">
              <Icon name="lock" />
              <input
                id="current_password"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
          </Field>
          <Field label="Nova senha" htmlFor="new_password" required>
            <div className="input-icon">
              <Icon name="lock" />
              <input
                id="new_password"
                type="password"
                minLength={12}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <small className="field-hint">Use pelo menos 12 caracteres, com letras e números.</small>
          </Field>
          <Field label="Confirme a nova senha" htmlFor="confirmation" required>
            <div className="input-icon">
              <Icon name="lock" />
              <input
                id="confirmation"
                type="password"
                minLength={12}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
          </Field>
        </div>
        <div className="form-actions">
          <Link className="button button-ghost" to="/equipment">Cancelar</Link>
          <button className="button" type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar nova senha'}
          </button>
        </div>
      </form>
    </div>
  );
}
