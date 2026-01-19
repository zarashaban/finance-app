export interface Alert {
  id: string;
  userId: string;
  type: 'bill_reminder' | 'budget_limit' | 'goal_reminder' | 'investment_alert';
  title: string;
  message: string;
  isRead: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate?: Date;
  createdAt: Date;
}