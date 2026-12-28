import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import { api } from '../api';
import { ErrorAlert, Loading } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import type { AuthStatus } from '../types';
import { getErrorMessage } from '../utils';

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api<AuthStatus>('/auth/status')
      .then((data) => setNeedsSetup(data.needs_setup))
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);

  if (loading) return <Loading fullPage label="Verificando sessão..." />;
  if (user) return <Navigate to="/equipment" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (password !== confirmation) {
      setError('As senhas não coincidem');
      return;
    }
    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/equipment');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  if (needsSetup === null && !error) return <Loading fullPage label="Verificando configuração..." />;

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-heading">
          <span className="brand-mark" aria-hidden="true">EC</span>
          <p className="eyebrow">Primeiro acesso</p>
          <h1>{needsSetup === false ? 'Configuração concluída' : 'Crie a conta inicial'}</h1>
          <p>
            {needsSetup === false
              ? 'O administrador inicial já foi criado. Use o login ou solicite um usuário a um administrador.'
              : 'O primeiro usuário cadastrado terá acesso de administrador.'}
          </p>
        </div>
        <ErrorAlert message={error} />
        {needsSetup !== false && (
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="name">Nome</label>
              <input id="name" value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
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
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="confirmation">Confirme a senha</label>
              <input
                id="confirmation"
                type="password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>
            <button className="button button-full" type="submit" disabled={submitting}>
              {submitting ? 'Criando...' : 'Criar conta inicial'}
            </button>
          </form>
        )}
        <p className="auth-footer">
          <Link to="/login">Voltar para o login</Link>
        </p>
      </section>
    </main>
  );
}
