import type { Equipment } from './types';

export const statusLabels: Record<string, string> = {
  operational: 'Operacional',
  maintenance: 'Em manutenção',
  out_of_service: 'Fora de serviço',
  preventive: 'Preventiva',
  corrective: 'Corretiva',
  scheduled: 'Agendada',
  in_progress: 'Em andamento',
  completed: 'Concluída',
  cancelled: 'Cancelada',
  open: 'Aberta',
  waiting_parts: 'Aguardando peça',
  resolved: 'Resolvida',
  closed: 'Encerrada',
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  urgent: 'Urgente',
  approved: 'Aprovada',
  non_conforming: 'Não conforme',
  not_applicable: 'Não aplicável',
  ok: 'Conforme',
  admin: 'Administrador',
  technician: 'Técnico',
};

export function statusLabel(value: string) {
  return statusLabels[value] ?? value;
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const normalized = value.length === 10 ? `${value}T00:00:00Z` : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(date);
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(date);
}

export function formatCurrency(value: string | number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value));
}

export function getEquipmentName(equipment: Equipment[], equipmentId: number) {
  const item = equipment.find((entry) => entry.id === equipmentId);
  return item ? `${item.name} · ${item.asset_tag}` : `Equipamento #${equipmentId}`;
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado';
}
