import { Injectable, signal, effect } from '@angular/core';
import { Account } from '../models/account.model';
import { Transaction } from '../models/transaction.model';
import { Goal } from '../models/goal.model';
import { Investment } from '../models/investment.model';
import { Alert } from '../models/alert.model';
import { Budget } from '../models/budget.model';
import { AuthService } from './auth.services';

@Injectable({
  providedIn: 'root'
})
export class DataService {

  accounts = signal<Account[]>([]);
  transactions = signal<Transaction[]>([]);
  goals = signal<Goal[]>([]);
  investments = signal<Investment[]>([]);
  alerts = signal<Alert[]>([]);
  budgets = signal<Budget[]>([]);

  constructor(private authService: AuthService) {
    // 🔥 react to login / logout
    effect(() => {
      if (this.authService.isAuthenticated()) {
        this.loadAllData();
      } else {
        this.clearAllData();
      }
    });
  }

  /* -------------------- STORAGE -------------------- */

  private getStorageKey(key: string): string {
    const userId = this.authService.currentUser()?.id || 'guest';
    return `finance_app_${key}_${userId}`;
  }

  private loadAllData(): void {
    this.accounts.set(this.loadFromStorage<Account>('accounts'));
    this.transactions.set(this.loadFromStorage<Transaction>('transactions'));
    this.goals.set(this.loadFromStorage<Goal>('goals'));
    this.investments.set(this.loadFromStorage<Investment>('investments'));
    this.alerts.set(this.loadFromStorage<Alert>('alerts'));
    this.budgets.set(this.loadFromStorage<Budget>('budgets'));
  }

  private clearAllData(): void {
    this.accounts.set([]);
    this.transactions.set([]);
    this.goals.set([]);
    this.investments.set([]);
    this.alerts.set([]);
    this.budgets.set([]);
  }

  private loadFromStorage<T>(key: string): T[] {
    const data = localStorage.getItem(this.getStorageKey(key));
    if (!data) return [];

    return JSON.parse(data).map((item: any) => ({
      ...item,
      createdAt: item.createdAt ? new Date(item.createdAt) : undefined,
      updatedAt: item.updatedAt ? new Date(item.updatedAt) : undefined,
      date: item.date ? new Date(item.date) : undefined,
      deadline: item.deadline ? new Date(item.deadline) : undefined,
      purchaseDate: item.purchaseDate ? new Date(item.purchaseDate) : undefined,
      startDate: item.startDate ? new Date(item.startDate) : undefined,
      endDate: item.endDate ? new Date(item.endDate) : undefined
    }));
  }

  private saveToStorage<T>(key: string, data: T[]): void {
    localStorage.setItem(this.getStorageKey(key), JSON.stringify(data));
  }

  private generateId(): string {
    return crypto.randomUUID();
  }

  /* -------------------- ACCOUNTS -------------------- */

  addAccount(account: Omit<Account, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Account {
    const newAccount: Account = {
      ...account,
      id: this.generateId(),
      userId: this.authService.currentUser()!.id,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const accounts = [...this.accounts(), newAccount];
    this.accounts.set(accounts);
    this.saveToStorage('accounts', accounts);
    return newAccount;
  }

  updateAccount(id: string, updates: Partial<Account>): void {
    const accounts = this.accounts().map(a =>
      a.id === id ? { ...a, ...updates, updatedAt: new Date() } : a
    );
    this.accounts.set(accounts);
    this.saveToStorage('accounts', accounts);
  }

  deleteAccount(id: string): void {
    const accounts = this.accounts().filter(a => a.id !== id);
    this.accounts.set(accounts);
    this.saveToStorage('accounts', accounts);

    const transactions = this.transactions().filter(t => t.accountId !== id);
    this.transactions.set(transactions);
    this.saveToStorage('transactions', transactions);
  }

  /* -------------------- TRANSACTIONS -------------------- */

  addTransaction(data: Omit<Transaction, 'id' | 'userId' | 'createdAt'>): Transaction {
    const newTransaction: Transaction = {
      ...data,
      id: this.generateId(),
      userId: this.authService.currentUser()!.id,
      createdAt: new Date()
    };

    const transactions = [...this.transactions(), newTransaction];
    this.transactions.set(transactions);
    this.saveToStorage('transactions', transactions);

    this.updateAccountBalance(
      data.accountId,
      data.type,
      data.amount
    );

    this.checkBudgetLimits(newTransaction);

    return newTransaction;
  }

  updateTransaction(id: string, updates: Partial<Transaction>): void {
    const old = this.transactions().find(t => t.id === id);
    if (!old) return;

    const transactions = this.transactions().map(t =>
      t.id === id ? { ...t, ...updates } : t
    );
    this.transactions.set(transactions);
    this.saveToStorage('transactions', transactions);

    // revert old balance
    this.updateAccountBalance(
      old.accountId,
      old.type === 'income' ? 'expense' : 'income',
      old.amount
    );

    // apply new balance
    this.updateAccountBalance(
      updates.accountId ?? old.accountId,
      updates.type ?? old.type,
      updates.amount ?? old.amount
    );
  }

  deleteTransaction(id: string): void {
    const t = this.transactions().find(x => x.id === id);
    if (!t) return;

    this.updateAccountBalance(
      t.accountId,
      t.type === 'income' ? 'expense' : 'income',
      t.amount
    );

    const transactions = this.transactions().filter(x => x.id !== id);
    this.transactions.set(transactions);
    this.saveToStorage('transactions', transactions);
  }

  private updateAccountBalance(
    accountId: string,
    type: 'income' | 'expense',
    amount: number
  ): void {
    const acc = this.accounts().find(a => a.id === accountId);
    if (!acc) return;

    const change = type === 'income' ? amount : -amount;
    this.updateAccount(accountId, { balance: acc.balance + change });
  }

  /* -------------------- BUDGET CHECK -------------------- */

  private checkBudgetLimits(transaction: Transaction): void {
    if (transaction.type !== 'expense') return;

    const budgets = this.budgets().filter(b =>
      b.category === transaction.category &&
      b.startDate <= transaction.date &&
      b.endDate >= transaction.date
    );

    budgets.forEach(budget => {
      const spent = budget.spent + transaction.amount;
      this.updateBudget(budget.id, { spent });

      if (spent >= budget.limit * 0.9) {
        this.addAlert({
          type: 'budget_limit',
          title: 'Budget Limit Warning',
          message: `You've used ${((spent / budget.limit) * 100).toFixed(0)}% of your ${budget.category} budget`,
          priority: spent >= budget.limit ? 'high' : 'medium'
        });
      }
    });
  }

  /* -------------------- GOALS -------------------- */

  addGoal(goal: Omit<Goal, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'currentAmount'>): Goal {
    const g: Goal = {
      ...goal,
      id: this.generateId(),
      userId: this.authService.currentUser()!.id,
      currentAmount: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const goals = [...this.goals(), g];
    this.goals.set(goals);
    this.saveToStorage('goals', goals);
    return g;
  }

  updateGoal(id: string, updates: Partial<Goal>): void {
    const goals = this.goals().map(g =>
      g.id === id ? { ...g, ...updates, updatedAt: new Date() } : g
    );
    this.goals.set(goals);
    this.saveToStorage('goals', goals);
  }

  deleteGoal(id: string): void {
    const goals = this.goals().filter(g => g.id !== id);
    this.goals.set(goals);
    this.saveToStorage('goals', goals);
  }

  /* -------------------- INVESTMENTS -------------------- */

  addInvestment(data: Omit<Investment, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Investment {
    const inv: Investment = {
      ...data,
      id: this.generateId(),
      userId: this.authService.currentUser()!.id,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const list = [...this.investments(), inv];
    this.investments.set(list);
    this.saveToStorage('investments', list);
    return inv;
  }

  updateInvestment(id: string, updates: Partial<Investment>): void {
    const list = this.investments().map(i =>
      i.id === id ? { ...i, ...updates, updatedAt: new Date() } : i
    );
    this.investments.set(list);
    this.saveToStorage('investments', list);
  }

  deleteInvestment(id: string): void {
    const list = this.investments().filter(i => i.id !== id);
    this.investments.set(list);
    this.saveToStorage('investments', list);
  }

  /* -------------------- BUDGETS -------------------- */

  addBudget(data: Omit<Budget, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'spent'>): Budget {
    const b: Budget = {
      ...data,
      id: this.generateId(),
      userId: this.authService.currentUser()!.id,
      spent: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const list = [...this.budgets(), b];
    this.budgets.set(list);
    this.saveToStorage('budgets', list);
    return b;
  }

  updateBudget(id: string, updates: Partial<Budget>): void {
    const list = this.budgets().map(b =>
      b.id === id ? { ...b, ...updates, updatedAt: new Date() } : b
    );
    this.budgets.set(list);
    this.saveToStorage('budgets', list);
  }

  deleteBudget(id: string): void {
    const list = this.budgets().filter(b => b.id !== id);
    this.budgets.set(list);
    this.saveToStorage('budgets', list);
  }

  /* -------------------- ALERTS -------------------- */

  addAlert(data: Omit<Alert, 'id' | 'userId' | 'createdAt' | 'isRead'>): Alert {
    const a: Alert = {
      ...data,
      id: this.generateId(),
      userId: this.authService.currentUser()!.id,
      isRead: false,
      createdAt: new Date()
    };
    const list = [...this.alerts(), a];
    this.alerts.set(list);
    this.saveToStorage('alerts', list);
    return a;
  }

  markAlertAsRead(id: string): void {
    const list = this.alerts().map(a =>
      a.id === id ? { ...a, isRead: true } : a
    );
    this.alerts.set(list);
    this.saveToStorage('alerts', list);
  }

  deleteAlert(id: string): void {
    const list = this.alerts().filter(a => a.id !== id);
    this.alerts.set(list);
    this.saveToStorage('alerts', list);
  }
}
