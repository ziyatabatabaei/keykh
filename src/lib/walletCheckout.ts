import { generateSecureId } from '@/src/lib/crypto';
import { resolveWalletScopeTenantId } from '@/src/lib/phase4Helpers';
import type {
  CustomerWallet,
  KeyKhalieDatabase,
  WalletTransaction,
} from '@/src/types/contracts';

const pendingWalletRedeemMap = new Map<string, number>();

export function setPendingWalletRedeem(tenantId: string, amount: number): void {
  const safe = Math.max(0, Math.round(amount));
  if (safe <= 0) {
    pendingWalletRedeemMap.delete(tenantId);
    return;
  }
  pendingWalletRedeemMap.set(tenantId, safe);
}

export function getPendingWalletRedeem(tenantId: string): number {
  return pendingWalletRedeemMap.get(tenantId) ?? 0;
}

export function consumePendingWalletRedeem(tenantId: string): number {
  const amount = pendingWalletRedeemMap.get(tenantId) ?? 0;
  pendingWalletRedeemMap.delete(tenantId);
  return amount;
}

export function getCustomerWalletBalance(
  db: KeyKhalieDatabase,
  customerId: string,
  tenantId: string,
): number {
  const scopeTenantId = resolveWalletScopeTenantId(db, tenantId);
  const wallet = db.customerWallets?.find(
    (w) => w.customerId === customerId && w.scopeTenantId === scopeTenantId,
  );
  return Math.max(0, wallet?.balance ?? 0);
}

export function computeWalletRedemption(
  walletBalance: number,
  payableAmount: number,
): { usableAmount: number; remainingPayable: number } {
  const safeBalance = Math.max(0, Math.round(walletBalance));
  const safePayable = Math.max(0, Math.round(payableAmount));
  const usableAmount = Math.min(safeBalance, safePayable);
  return {
    usableAmount,
    remainingPayable: Math.max(0, safePayable - usableAmount),
  };
}

export function applyWalletRedemption(
  prev: KeyKhalieDatabase,
  params: {
    customerId: string;
    tenantId: string;
    amount: number;
    description: string;
    appointmentId?: string;
    nowIso?: string;
  },
): { nextDb: KeyKhalieDatabase; deductedAmount: number } {
  const requested = Math.max(0, Math.round(params.amount));
  if (requested <= 0) {
    return { nextDb: prev, deductedAmount: 0 };
  }

  if (params.appointmentId) {
    const alreadyRedeemed = (prev.walletTransactions ?? []).some(
      (tx) => tx.appointmentId === params.appointmentId && tx.type === 'redeem',
    );
    if (alreadyRedeemed) {
      return { nextDb: prev, deductedAmount: 0 };
    }
  }

  const scopeTenantId = resolveWalletScopeTenantId(prev, params.tenantId);
  const existing = prev.customerWallets?.find(
    (w) => w.customerId === params.customerId && w.scopeTenantId === scopeTenantId,
  );
  if (!existing || existing.balance <= 0) {
    return { nextDb: prev, deductedAmount: 0 };
  }

  const deductedAmount = Math.min(existing.balance, requested);
  const nowIso = params.nowIso ?? new Date().toISOString();
  const nextWallet: CustomerWallet = {
    ...existing,
    balance: existing.balance - deductedAmount,
    totalSpent: existing.totalSpent + deductedAmount,
    updatedAt: nowIso,
  };
  const tx: WalletTransaction = {
    id: generateSecureId('wtx-red'),
    walletId: existing.id,
    customerId: params.customerId,
    tenantId: params.tenantId,
    type: 'redeem',
    amount: -deductedAmount,
    description: params.description,
    appointmentId: params.appointmentId,
    createdAt: nowIso,
  };

  return {
    deductedAmount,
    nextDb: {
      ...prev,
      customerWallets: (prev.customerWallets ?? []).map((w) =>
        w.id === existing.id ? nextWallet : w,
      ),
      walletTransactions: [tx, ...(prev.walletTransactions ?? [])],
    },
  };
}

/**
 * Masks customer name for public queue boards so full identities/phones are never exposed.
 */
export function maskQueueDisplayName(fullName: string): string {
  const clean = fullName.trim();
  if (!clean) return 'مراجع';
  const firstWord = clean.split(/\s+/)[0] ?? clean;
  return firstWord;
}
