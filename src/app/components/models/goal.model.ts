export interface Goal {
  id: string;
  userId: string;
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  deadline: Date;
  isLocked: boolean;
  createdAt: Date;
  updatedAt: Date;
}