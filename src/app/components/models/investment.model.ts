export interface Investment {
  id: string;
  userId: string;
  accountId: string;
  name: string;
  type: 'stock' | 'bond' | 'mutual_fund' | 'crypto' | 'real_estate' | 'other';
  amount: number;
  currency: string;
  purchasePrice: number;
  currentPrice: number;
  quantity: number;
  purchaseDate: Date;
  createdAt: Date;
  updatedAt: Date;
}