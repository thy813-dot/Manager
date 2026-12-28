import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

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
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-heading">
          <span className="brand-mark" aria-hidden="true">EC</span>
          <p className="eyebrow">Engenharia Clínica</p>
          <h1>Acesse o sistema</h1>
          <p>Gerencie equipamentos, manutenção e inspeções em um só lugar.</p>
        </div>
        <ErrorAlert message={error} />
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="password">Senha</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          <button className="button button-full" type="submit" disabled={submitting}>
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
        <p className="auth-footer">
          Primeiro acesso? <Link to="/register">Crie a conta inicial</Link>
        </p>
      </section>
    </main>
  );
}
