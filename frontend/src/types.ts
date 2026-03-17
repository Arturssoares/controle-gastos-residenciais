export type CategoryPurpose = "Expense" | "Income" | "Both";
export type TransactionType = "Expense" | "Income";

export interface Person {
  id: string;
  ownerUserId: string;
  name: string;
  age: number;
}

export interface Category {
  id: string;
  ownerUserId: string;
  description: string;
  purpose: CategoryPurpose;
}

export interface FinancialTransaction {
  id: string;
  ownerUserId: string;
  description: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  personId: string;
}

export interface PersonTotalsItem {
  personId: string;
  personName: string;
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface CategoryTotalsItem {
  categoryId: string;
  categoryDescription: string;
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface TotalsSummary<TItem> {
  items: TItem[];
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface AuthUser {
  id: string;
  userName: string;
}

export interface AuthSession {
  token: string;
  expiresAtUtc: string;
  user: AuthUser;
}

export interface AuthRequest {
  userName: string;
  password: string;
}
