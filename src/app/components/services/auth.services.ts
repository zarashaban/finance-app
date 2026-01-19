import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { User, AuthResponse } from '../../components/models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly STORAGE_KEY = 'finance_app_users';
  private readonly CURRENT_USER_KEY = 'current_user';
  
  currentUser = signal<User | null>(null);

  constructor(private router: Router) {
    this.loadCurrentUser();
  }

  private loadCurrentUser(): void {
    const userStr = localStorage.getItem(this.CURRENT_USER_KEY);
    if (userStr) {
      this.currentUser.set(JSON.parse(userStr));
    }
  }

  private getUsers(): User[] {
    const usersStr = localStorage.getItem(this.STORAGE_KEY);
    return usersStr ? JSON.parse(usersStr) : [];
  }

  private saveUsers(users: User[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(users));
  }

  register(email: string, password: string, name: string): AuthResponse {
    const users = this.getUsers();
    
    if (users.find(u => u.email === email)) {
      return { success: false, message: 'Email already registered' };
    }

    const newUser: User = {
      id: this.generateId(),
      email,
      name,
      createdAt: new Date()
    };

    users.push({ ...newUser, password });
    this.saveUsers(users);

    this.currentUser.set(newUser);
    localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(newUser));

    return { success: true, user: newUser };
  }

  login(email: string, password: string): AuthResponse {
    const users = this.getUsers();
    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
      return { success: false, message: 'Invalid email or password' };
    }

    const { password: _, ...userWithoutPassword } = user;
    this.currentUser.set(userWithoutPassword);
    localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(userWithoutPassword));

    return { success: true, user: userWithoutPassword };
  }

  logout(): void {
    this.currentUser.set(null);
    localStorage.removeItem(this.CURRENT_USER_KEY);
    this.router.navigate(['/login']);
  }

  isAuthenticated(): boolean {
    return this.currentUser() !== null;
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}