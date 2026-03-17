import type {
  AuthRequest,
  AuthSession,
  Category,
  CategoryTotalsItem,
  FinancialTransaction,
  Person,
  PersonTotalsItem,
  TotalsSummary
} from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5142/api";

type ApiConfiguration = {
  getToken?: () => string | null;
  onUnauthorized?: () => void;
};

class UnauthorizedError extends Error {
  constructor(message = "Sua sessao expirou. Entre novamente.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

let apiConfiguration: ApiConfiguration = {};

export function configureApi(configuration: ApiConfiguration) {
  apiConfiguration = configuration;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = apiConfiguration.getToken?.();
  const headers = new Headers(init?.headers);

  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers
  });

  if (response.status === 401) {
    apiConfiguration.onUnauthorized?.();
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(payload?.message ?? "Falha ao processar a requisicao.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  register: (payload: AuthRequest) =>
    request<AuthSession>("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload: AuthRequest) =>
    request<AuthSession>("/auth/login", { method: "POST", body: JSON.stringify(payload) }),

  listPeople: () => request<Person[]>("/people"),
  createPerson: (payload: Omit<Person, "id" | "ownerUserId">) =>
    request<Person>("/people", { method: "POST", body: JSON.stringify(payload) }),
  updatePerson: (id: string, payload: Omit<Person, "id" | "ownerUserId">) =>
    request<Person>(`/people/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deletePerson: (id: string) => request<void>(`/people/${id}`, { method: "DELETE" }),

  listCategories: () => request<Category[]>("/categories"),
  createCategory: (payload: Omit<Category, "id" | "ownerUserId">) =>
    request<Category>("/categories", { method: "POST", body: JSON.stringify(payload) }),

  listTransactions: () => request<FinancialTransaction[]>("/transactions"),
  createTransaction: (payload: Omit<FinancialTransaction, "id" | "ownerUserId">) =>
    request<FinancialTransaction>("/transactions", { method: "POST", body: JSON.stringify(payload) }),

  getPeopleTotals: () => request<TotalsSummary<PersonTotalsItem>>("/reports/people-totals"),
  getCategoryTotals: () => request<TotalsSummary<CategoryTotalsItem>>("/reports/category-totals")
};
