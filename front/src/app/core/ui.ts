import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private sequence = 0;

  success(message: string) {
    this.show(message, 'success');
  }

  error(message: string) {
    this.show(message, 'error');
  }

  info(message: string) {
    this.show(message, 'info');
  }

  show(message: string, kind: ToastKind = 'success') {
    const id = ++this.sequence;
    this.toasts.update((items) => [...items, { id, kind, message }]);
    setTimeout(() => this.dismiss(id), 4500);
  }

  dismiss(id: number) {
    this.toasts.update((items) => items.filter((item) => item.id !== id));
  }
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

interface ConfirmState extends Required<ConfirmOptions> {
  resolve: (value: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly state = signal<ConfirmState | null>(null);

  ask(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
      this.state.set({
        title: options.title,
        message: options.message,
        confirmLabel: options.confirmLabel ?? 'Confirmar',
        danger: options.danger ?? false,
        resolve,
      });
    });
  }

  respond(value: boolean) {
    const current = this.state();
    if (!current) return;
    current.resolve(value);
    this.state.set(null);
  }
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export const fmtMoney = (value: unknown): string => money.format(Number(value ?? 0));
export const fmtNumber = (value: unknown): string => number.format(Number(value ?? 0));

export const fmtDate = (value: string | null | undefined): string => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const fmtDateShort = (value: string | null | undefined): string => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
};

export const todayLabel = (): string => {
  const label = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

export const initials = (name: string | null | undefined): string => {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const roleLabel = (role: string | null | undefined): string =>
  role === 'ADMIN' ? 'Administrador' : 'Operador';

export const movementLabel = (type: string | null | undefined): string => {
  if (type === 'ENTRY') return 'Entrada';
  if (type === 'EXIT') return 'Saída';
  if (type === 'ADJUSTMENT') return 'Ajuste';
  return 'Movimentação';
};

export const reasonLabel = (reason: string | null | undefined): string => {
  const labels: Record<string, string> = {
    SALE: 'Venda',
    INTERNAL_USE: 'Uso interno',
    LOSS: 'Perda',
    RETURN_TO_SUPPLIER: 'Devolução ao fornecedor',
    OTHER: 'Outro',
  };
  return reason ? labels[reason] ?? reason : '—';
};

export const unitLabel = (unit: string | null | undefined): string => {
  const labels: Record<string, string> = {
    UN: 'Unidade',
    SC: 'Saco',
    KG: 'Quilograma',
    G: 'Grama',
    M: 'Metro',
    M2: 'Metro²',
    M3: 'Metro³',
    CX: 'Caixa',
    PC: 'Peça',
    RL: 'Rolo',
    BARRA: 'Barra',
  };
  return unit ? labels[unit] ?? unit : '—';
};

export const fmtCnpj = (value: string | null | undefined): string => {
  const digits = (value ?? '').replace(/\D/g, '');
  if (digits.length !== 14) return value || '—';
  return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
};

export const apiError = (error: any, fallback = 'Não foi possível concluir a operação.'): string =>
  error?.error?.message ||
  error?.error?.error ||
  (error?.status === 0 ? 'Servidor indisponível. Verifique se o backend está em execução.' : fallback);
