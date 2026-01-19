import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../components/services/data.service';
import { CurrencyService } from '../../components/services/currency.service';
import { Transaction } from '../../components/models/transaction.model';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transactions.component.html',
  styleUrls: ['./transactions.component.css']
})
export class TransactionsComponent {

  private dataService = inject(DataService);
  private currencyService = inject(CurrencyService);

  accounts = this.dataService.accounts;
  transactions = this.dataService.transactions;
  currencies = this.currencyService.supportedCurrencies;

  showAddForm = false;
  editingTransaction: Transaction | null = null;

  filters = {
    type: '',
    category: '',
    accountId: ''
  };

  commonCategories = [
    'Food & Dining', 'Shopping', 'Transportation', 'Bills & Utilities',
    'Entertainment', 'Healthcare', 'Education', 'Travel', 'Salary',
    'Freelance', 'Investment', 'Gift', 'Other'
  ];

  transactionForm = {
    type: 'expense' as 'income' | 'expense',
    accountId: '',
    amount: 0,
    currency: 'USD',
    category: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  };

  categories = computed(() => {
    const set = new Set<string>();
    this.transactions().forEach(t => set.add(t.category));
    return Array.from(set).sort();
  });

  filteredTransactions = computed(() => {
    let list = [...this.transactions()];

    if (this.filters.type) {
      list = list.filter(t => t.type === this.filters.type);
    }
    if (this.filters.category) {
      list = list.filter(t => t.category === this.filters.category);
    }
    if (this.filters.accountId) {
      list = list.filter(t => t.accountId === this.filters.accountId);
    }

    return list.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  });

  constructor() {
    this.transactionForm.currency = this.currencyService.baseCurrency();
    if (this.accounts().length > 0) {
      this.transactionForm.accountId = this.accounts()[0].id;
    }
  }

  saveTransaction(): void {
    const data = {
      ...this.transactionForm,
      date: new Date(this.transactionForm.date)
    };

    if (this.editingTransaction) {
      this.dataService.updateTransaction(this.editingTransaction.id, data);
    } else {
      this.dataService.addTransaction(data);
    }

    this.cancelEdit();
  }

  editTransaction(transaction: Transaction): void {
    this.editingTransaction = transaction;
    this.transactionForm = {
      type: transaction.type,
      accountId: transaction.accountId,
      amount: transaction.amount,
      currency: transaction.currency,
      category: transaction.category,
      description: transaction.description,
      date: new Date(transaction.date).toISOString().split('T')[0]
    };
    this.showAddForm = true;
  }

  deleteTransaction(id: string): void {
    if (confirm('Delete this transaction?')) {
      this.dataService.deleteTransaction(id);
    }
  }

  cancelEdit(): void {
    this.editingTransaction = null;
    this.showAddForm = false;
    this.transactionForm = {
      type: 'expense',
      accountId: this.accounts().length > 0 ? this.accounts()[0].id : '',
      amount: 0,
      currency: this.currencyService.baseCurrency(),
      category: '',
      description: '',
      date: new Date().toISOString().split('T')[0]
    };
  }

  getAccountName(id: string): string {
    return this.accounts().find(a => a.id === id)?.name || 'Unknown';
  }

  formatCurrency(amount: number, currency: string): string {
    return this.currencyService.format(amount, currency);
  }

  formatDate(date: Date | string): string {
    return new Date(date).toLocaleDateString();
  }
}
