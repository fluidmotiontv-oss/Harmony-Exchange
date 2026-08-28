import { RentalRecord, UserState, GoogleAdsMetrics, GoogleAdsConversionEvent } from './types';

const STORAGE_KEY = 'harmony_exchange_user_state_v2';

export const PAYPAL_MERCHANT_EMAIL = import.meta.env.VITE_PAYPAL_MERCHANT_EMAIL || 'fluidmotiontv@gmail.com';
export const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || 'test';
export const GOOGLE_ADS_CONVERSION_ID = import.meta.env.VITE_GOOGLE_ADS_CONVERSION_ID || 'AW-HARMONY-EXCHANGE';

// 1 HMX = $0.05 USD standard baseline
export const HMX_USD_RATE = 0.05;

export function hmxToUsd(hmx: number): number {
  return Number((hmx * HMX_USD_RATE).toFixed(2));
}

export function usdToHmx(usd: number): number {
  return Math.round(usd / HMX_USD_RATE);
}

export interface TokenPack {
  id: string;
  name: string;
  hmx: number;
  bonusHmx: number;
  priceUsd: number;
  badge?: string;
  description: string;
}

export const TOKEN_PACKS: TokenPack[] = [
  {
    id: 'pack-starter',
    name: 'Starter Tier',
    hmx: 500,
    bonusHmx: 0,
    priceUsd: 25.00,
    description: 'Perfect for initial sample evaluations and short leases'
  },
  {
    id: 'pack-researcher',
    name: 'Researcher Bundle',
    hmx: 1200,
    bonusHmx: 200,
    priceUsd: 50.00,
    badge: 'Most Popular',
    description: 'Includes +200 bonus HMX. Ideal for full dataset perpetual licenses'
  },
  {
    id: 'pack-institution',
    name: 'Institution Vault',
    hmx: 3000,
    bonusHmx: 600,
    priceUsd: 120.00,
    badge: '+20% Free',
    description: 'High-volume cryptographic proving and multi-dataset acquisitions'
  },
  {
    id: 'pack-enterprise',
    name: 'Consortium Suite',
    hmx: 8000,
    bonusHmx: 2000,
    priceUsd: 299.00,
    badge: 'Maximum Value',
    description: 'Uncapped dataset licenses for enterprise data pipelines and labs'
  }
];

export const DEFAULT_GOOGLE_ADS: GoogleAdsMetrics = {
  totalRevenueUsd: 0,
  adBudgetAllocatedUsd: 0,
  reinvestmentRatePercent: 3.0, // 3% automated sales reinvestment best practice
  conversionCount: 0,
  targetRoas: 420, // 420% Target ROAS best practice
  conversionId: GOOGLE_ADS_CONVERSION_ID,
  events: []
};

export const DEFAULT_USER_STATE: UserState = {
  balance: 2500,
  ownedAssets: [],
  rentedAssets: [],
  wishlistedAssets: [],
  transactions: [
    {
      id: 'tx-initial-grant',
      type: 'deposit',
      amount: 2500,
      timestamp: Date.now() - 86400000 * 2,
      status: 'completed'
    }
  ],
  googleAds: DEFAULT_GOOGLE_ADS
};

export function loadStoredUserState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_USER_STATE;
    const parsed = JSON.parse(raw);
    return {
      balance: typeof parsed.balance === 'number' ? parsed.balance : DEFAULT_USER_STATE.balance,
      ownedAssets: Array.isArray(parsed.ownedAssets) ? parsed.ownedAssets : [],
      rentedAssets: Array.isArray(parsed.rentedAssets) ? parsed.rentedAssets : [],
      wishlistedAssets: Array.isArray(parsed.wishlistedAssets) ? parsed.wishlistedAssets : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : DEFAULT_USER_STATE.transactions,
      googleAds: parsed.googleAds ? {
        totalRevenueUsd: parsed.googleAds.totalRevenueUsd || 0,
        adBudgetAllocatedUsd: parsed.googleAds.adBudgetAllocatedUsd || 0,
        reinvestmentRatePercent: parsed.googleAds.reinvestmentRatePercent || 3.0,
        conversionCount: parsed.googleAds.conversionCount || 0,
        targetRoas: parsed.googleAds.targetRoas || 420,
        conversionId: parsed.googleAds.conversionId || GOOGLE_ADS_CONVERSION_ID,
        events: Array.isArray(parsed.googleAds.events) ? parsed.googleAds.events : []
      } : DEFAULT_GOOGLE_ADS
    };
  } catch {
    return DEFAULT_USER_STATE;
  }
}

export function saveStoredUserState(state: UserState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Silently handle quota exceeded or sandboxed localStorage
  }
}

export function resetStoredUserState(): UserState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return DEFAULT_USER_STATE;
}

/**
 * Automates Google Ads 3% Revenue Allocation & Conversion Event Dispatch.
 * Follows industry best-practice for digital SaaS / datasets:
 * - 3.0% gross sales automatically routed to performance acquisition
 * - Dispatches standard Google gtag.js purchase payload
 */
export function recordGoogleAdsConversion(
  currentAds: GoogleAdsMetrics | undefined,
  transactionId: string,
  usdValue: number,
  itemName: string,
  category?: string
): { updatedAds: GoogleAdsMetrics; adBudgetAllocated: number } {
  const base = currentAds || DEFAULT_GOOGLE_ADS;
  const rate = (base.reinvestmentRatePercent || 3.0) / 100;
  const adBudgetAllocated = Number((usdValue * rate).toFixed(2));

  const newEvent: GoogleAdsConversionEvent = {
    id: `gads-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: Date.now(),
    transactionId,
    conversionValue: usdValue,
    currency: 'USD',
    adBudgetAllocated,
    itemName,
    category: category || 'Dataset Asset',
    status: 'dispatched',
    targetRoas: base.targetRoas || 420
  };

  // Safe Google gtag.js dispatch if present in window or iframe
  try {
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'purchase', {
        send_to: base.conversionId || GOOGLE_ADS_CONVERSION_ID,
        transaction_id: transactionId,
        value: usdValue,
        currency: 'USD',
        items: [
          {
            item_name: itemName,
            item_category: category,
            price: usdValue,
            quantity: 1
          }
        ],
        ad_spend_allocated: adBudgetAllocated,
        automated_reinvestment_rate: '3%'
      });
    }
  } catch (err) {
    console.warn('Google Ads gtag dispatch skipped or caught:', err);
  }

  const updatedAds: GoogleAdsMetrics = {
    ...base,
    totalRevenueUsd: Number((base.totalRevenueUsd + usdValue).toFixed(2)),
    adBudgetAllocatedUsd: Number((base.adBudgetAllocatedUsd + adBudgetAllocated).toFixed(2)),
    conversionCount: base.conversionCount + 1,
    events: [newEvent, ...(base.events || [])].slice(0, 50) // Keep last 50 events in history
  };

  return { updatedAds, adBudgetAllocated };
}

/**
 * Calculates rental cost based on base monthly rent (30 days) and chosen duration.
 * 7 Days: ~28% of monthly rent
 * 30 Days: 100% of monthly rent
 * 90 Days: 250% of monthly rent (roughly 17% savings over 3 months)
 */
export function getRentalCost(baseRent: number, durationDays: number): number {
  if (durationDays === 7) {
    return Math.max(5, Math.round(baseRent * 0.28));
  }
  if (durationDays === 90) {
    return Math.round(baseRent * 2.5);
  }
  return baseRent;
}

/**
 * Returns human-readable time remaining for a rental expiration timestamp.
 */
export function formatTimeRemaining(expiresAt: number): {
  text: string;
  isExpired: boolean;
  daysRemaining: number;
} {
  const diffMs = expiresAt - Date.now();
  if (diffMs <= 0) {
    return { text: 'Expired', isExpired: true, daysRemaining: 0 };
  }

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;

  if (days > 0) {
    return {
      text: `${days}d ${remainingHours}h left`,
      isExpired: false,
      daysRemaining: days
    };
  }

  const minutes = Math.floor(diffMs / (1000 * 60));
  if (hours > 0) {
    return {
      text: `${hours}h ${minutes % 60}m left`,
      isExpired: false,
      daysRemaining: 0
    };
  }

  return {
    text: `${Math.max(1, minutes)}m left`,
    isExpired: false,
    daysRemaining: 0
  };
}

/**
 * Checks whether a given rental record is currently active.
 */
export function isRentalActive(rental?: RentalRecord | null): boolean {
  if (!rental) return false;
  return rental.expiresAt > Date.now();
}

/**
 * Generates and downloads a CSV export of user transaction history.
 */
export function exportTransactionsCsv(transactions: UserState['transactions']): void {
  const headers = ['Transaction ID', 'Type', 'Asset Title', 'Amount (HMX)', 'Payment Method', 'USD Value ($)', 'PayPal Order ID', '3% Ad Budget Allocated ($)', 'Duration (Days)', 'Date', 'Status'];
  const rows = transactions.map(tx => [
    tx.id,
    tx.type.toUpperCase(),
    `"${(tx.assetTitle || 'Network Deposit / Token Pack').replace(/"/g, '""')}"`,
    tx.amount,
    tx.paymentMethod ? tx.paymentMethod.toUpperCase() : 'HMX',
    tx.usdAmount !== undefined ? `$${tx.usdAmount.toFixed(2)}` : 'N/A',
    tx.paypalOrderId || 'N/A',
    tx.adBudgetAllocated !== undefined ? `$${tx.adBudgetAllocated.toFixed(2)}` : 'N/A',
    tx.durationDays || 'N/A',
    new Date(tx.timestamp).toISOString(),
    tx.status
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `harmony-exchange-ledger-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
