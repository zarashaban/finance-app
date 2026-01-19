import { Routes } from '@angular/router';

export const routes: Routes = [
  
    { path: '', redirectTo: 'login', pathMatch: 'full' },

  {
    path: 'login',
    loadComponent: () =>
      import('./pages/auth/login.component')
        .then(m => m.LoginComponent)
  },
{
    path: '',
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component')
        .then(m => m.DashboardComponent)
  },
 
 
  {
    path: 'register',
    loadComponent: () =>
      import('./pages/register/register.component')
        .then(m => m.RegisterComponent)
  },
  {
    path: 'transactions',
    loadComponent: () =>
      import('./pages/transactions/transactions.component')
        .then(m => m.TransactionsComponent)
  },
//   {
//     path: 'goals',
//     loadComponent: () =>
//       import('./features/goals/goals.component')
//         .then(m => m.GoalsComponent)
//   },
//   {
//     path: 'investments',
//     loadComponent: () =>
//       import('./features/investments/investments.component')
//         .then(m => m.InvestmentsComponent)
//   },
//   {
//     path: 'chatbot',
//     loadComponent: () =>
//       import('./features/chatbot/chatbot.component')
//         .then(m => m.ChatbotComponent)
//   }
];
