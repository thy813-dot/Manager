import { useEffect, useState } from 'react';

export default function App() {
  const [apiStatus, setApiStatus] = useState('verificando');

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) throw new Error('API indisponível');
        return response.json();
      })
      .then((data) => setApiStatus(data.status === 'ok' ? 'conectada' : 'indisponível'))
      .catch(() => setApiStatus('indisponível'));
  }, []);

  return (
    <main className="shell">
      <p className="eyebrow">Engenharia Clínica</p>
      <h1>Base do sistema</h1>
      <p>API: {apiStatus}</p>
    </main>
  );
}
