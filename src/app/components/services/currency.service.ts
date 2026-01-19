import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class CurrencyService {
  private exchangeRates: { [key: string]: number } = {
    USD: 1,
    EUR: 0.92,
    GBP: 0.79,
    JPY: 149.50,
    CAD: 1.35,
    AUD: 1.52,
    CHF: 0.88,
    CNY: 7.24,
    INR: 83.12,
    MXN: 17.05
  };

  baseCurrency = signal<string>('USD');
  supportedCurrencies = signal<string[]>(Object.keys(this.exchangeRates));

  constructor() {
    this.loadBaseCurrency();
  }

  private loadBaseCurrency(): void {
    const saved = localStorage.getItem('base_currency');
    if (saved && this.exchangeRates[saved]) {
      this.baseCurrency.set(saved);
    }
  }

  setBaseCurrency(currency: string): void {
    if (this.exchangeRates[currency]) {
      this.baseCurrency.set(currency);
      localStorage.setItem('base_currency', currency);
    }
  }

  convert(amount: number, fromCurrency: string, toCurrency: string): number {
    if (fromCurrency === toCurrency) return amount;
    
    const fromRate = this.exchangeRates[fromCurrency] || 1;
    const toRate = this.exchangeRates[toCurrency] || 1;
    
    // Convert to USD first, then to target currency
    const usdAmount = amount / fromRate;
    return usdAmount * toRate;
  }

  format(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  }

  getExchangeRate(fromCurrency: string, toCurrency: string): number {
    if (fromCurrency === toCurrency) return 1;
    const fromRate = this.exchangeRates[fromCurrency] || 1;
    const toRate = this.exchangeRates[toCurrency] || 1;
    return toRate / fromRate;
  }
}