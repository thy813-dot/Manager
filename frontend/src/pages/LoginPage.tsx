import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import AuthShell from '../components/AuthShell';
import Icon from '../components/Icon';
import { ErrorAlert, Loading } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Loading fullPage label="Verificando sessão..." />;
  if (user) return <Navigate to="/equipment" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/equipment');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Bem-vindo de volta"
      title="Acesse o sistema"
      description="Gerencie equipamentos, manutenção e inspeções em um só lugar."
    >
      <ErrorAlert message={error} />
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <div className="input-icon">
            <Icon name="mail" />
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="voce@hospital.com"
              required
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="password">Senha</label>
          <div className="input-icon">
            <Icon name="lock" />
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              required
            />
          </div>
        </div>
        <button className="button button-full" type="submit" disabled={submitting}>
          <span>{submitting ? 'Entrando...' : 'Entrar'}</span>
          <Icon name="arrow" />
        </button>
      </form>
      <p className="auth-footer">
        Primeiro acesso? <Link to="/register">Crie a conta inicial</Link>
      </p>
    </AuthShell>
  );
}
