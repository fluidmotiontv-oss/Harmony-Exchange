export interface DataDictionaryItem {
  column: string;
  type: string;
  unit?: string;
  description: string;
  range?: string;
  example?: any;
}

export interface ZkProofSummary {
  circuit: string;
  constraints: number;
  proofTime: string;
  verificationKeyHash: string;
  merkleRootHash: string;
  accuracyScore: string;
  encryptionAlgorithm: string;
}

export interface DataAsset {
  id: string;
  title: string;
  description: string;
  price: number;
  rentPrice?: number;
  provider: string;
  size: string;
  category: string;
  tags: string[];
  recordCount?: string;
  updateFrequency?: string;
  sampleData?: Record<string, any>[];
  zkProofSummary?: ZkProofSummary;
  schemaVersion?: string;
  license?: string;
  format?: string;
  checksumSha256?: string;
  privacyEpsilon?: string;
  apiEndpoint?: string;
  citation?: string;
  dataDictionary?: DataDictionaryItem[];
  productionReady?: boolean;
}

export interface RentalRecord {
  assetId: string;
  rentedAt: number;
  expiresAt: number;
  durationDays: number;
}

export interface GoogleAdsConversionEvent {
  id: string;
  timestamp: number;
  transactionId: string;
  conversionValue: number; // in USD
  currency: string;
  adBudgetAllocated: number; // 3% of conversionValue
  itemName: string;
  category?: string;
  status: 'dispatched' | 'pending';
  targetRoas?: number;
}

export interface GoogleAdsMetrics {
  totalRevenueUsd: number;
  adBudgetAllocatedUsd: number;
  reinvestmentRatePercent: number; // default 3%
  conversionCount: number;
  targetRoas: number; // default 420%
  conversionId?: string;
  events: GoogleAdsConversionEvent[];
}

export interface Transaction {
  id: string;
  type: 'purchase' | 'rental' | 'deposit' | 'withdrawal' | 'sale' | 'koha';
  amount: number; // in HMX
  usdAmount?: number; // USD amount if paid via PayPal
  paymentMethod?: 'hmx' | 'paypal';
  paypalOrderId?: string;
  adBudgetAllocated?: number;
  assetId?: string;
  assetTitle?: string;
  durationDays?: number;
  timestamp: number;
  status: 'completed' | 'pending';
  payerEmail?: string;
}

export interface UserState {
  balance: number;
  ownedAssets: string[];
  rentedAssets: RentalRecord[];
  wishlistedAssets: string[];
  transactions: Transaction[];
  googleAds?: GoogleAdsMetrics;
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}
