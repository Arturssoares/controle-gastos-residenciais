import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { exportDashboardPdf } from "../pdf";
import { StatCard } from "./StatCard";
import { TotalsTable } from "./TotalsTable";
import type {
  AuthSession,
  Category,
  CategoryPurpose,
  CategoryTotalsItem,
  FinancialTransaction,
  Person,
  PersonTotalsItem,
  TotalsSummary,
  TransactionType
} from "../types";

const categoryPurposeOptions: { value: CategoryPurpose; label: string }[] = [
  { value: "Expense", label: "Despesa" },
  { value: "Income", label: "Receita" },
  { value: "Both", label: "Ambas" }
];

const transactionTypeOptions: { value: TransactionType; label: string }[] = [
  { value: "Expense", label: "Despesa" },
  { value: "Income", label: "Receita" }
];

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

type DashboardProps = {
  session: AuthSession;
  onLogout: () => void;
  onNotify: (message: string, tone: "success" | "error" | "info") => void;
};

export function Dashboard({ session, onLogout, onNotify }: DashboardProps) {
  const [people, setPeople] = useState<Person[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [peopleTotals, setPeopleTotals] = useState<TotalsSummary<PersonTotalsItem> | null>(null);
  const [categoryTotals, setCategoryTotals] = useState<TotalsSummary<CategoryTotalsItem> | null>(null);
  const [loading, setLoading] = useState(true);

  const [personForm, setPersonForm] = useState({ id: "", name: "", age: 18 });
  const [categoryForm, setCategoryForm] = useState({ description: "", purpose: "Expense" as CategoryPurpose });
  const [transactionForm, setTransactionForm] = useState({
    description: "",
    amount: "",
    type: "Expense" as TransactionType,
    categoryId: "",
    personId: ""
  });

  async function loadDashboard() {
    setLoading(true);

    try {
      const [peopleData, categoriesData, transactionsData, peopleTotalsData, categoryTotalsData] = await Promise.all([
        api.listPeople(),
        api.listCategories(),
        api.listTransactions(),
        api.getPeopleTotals(),
        api.getCategoryTotals()
      ]);

      setPeople(peopleData);
      setCategories(categoriesData);
      setTransactions(transactionsData);
      setPeopleTotals(peopleTotalsData);
      setCategoryTotals(categoryTotalsData);
    } catch (loadError) {
      onNotify(loadError instanceof Error ? loadError.message : "Falha ao carregar os dados.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  const selectedPerson = people.find((person) => person.id === transactionForm.personId) ?? null;
  const canUseIncome = !selectedPerson || selectedPerson.age >= 18;
  const effectiveTransactionType = canUseIncome ? transactionForm.type : "Expense";

  const filteredCategories = useMemo(
    () =>
      categories.filter((category) =>
        effectiveTransactionType === "Expense"
          ? category.purpose === "Expense" || category.purpose === "Both"
          : category.purpose === "Income" || category.purpose === "Both"
      ),
    [categories, effectiveTransactionType]
  );

  const dashboardStats = useMemo(
    () => [
      { label: "Pessoas", value: String(people.length), accent: "olive" as const, note: "Cadastro ativo" },
      { label: "Categorias", value: String(categories.length), accent: "amber" as const, note: "Taxonomia da casa" },
      { label: "Transacoes", value: String(transactions.length), accent: "clay" as const, note: "Lancamentos registrados" },
      {
        label: "Saldo geral",
        value: currency.format(peopleTotals?.balance ?? 0),
        accent: (peopleTotals?.balance ?? 0) >= 0 ? ("sage" as const) : ("wine" as const),
        note: (peopleTotals?.balance ?? 0) >= 0 ? "Posicao positiva" : "Atencao ao caixa"
      }
    ],
    [categories.length, people.length, peopleTotals?.balance, transactions.length]
  );

  const spotlight = useMemo(() => {
    const topPerson = [...(peopleTotals?.items ?? [])].sort((left, right) => right.balance - left.balance)[0];
    const topCategory = [...(categoryTotals?.items ?? [])].sort((left, right) => right.totalExpense - left.totalExpense)[0];
    return {
      topPerson: topPerson?.personName ?? "Sem destaque",
      topCategory: topCategory?.categoryDescription ?? "Sem destaque",
      largestExpense: currency.format(topCategory?.totalExpense ?? 0)
    };
  }, [categoryTotals?.items, peopleTotals?.items]);

  useEffect(() => {
    if (!canUseIncome && transactionForm.type === "Income") {
      setTransactionForm((current) => ({ ...current, type: "Expense" }));
    }
  }, [canUseIncome, transactionForm.type]);

  useEffect(() => {
    if (transactionForm.categoryId && !filteredCategories.some((category) => category.id === transactionForm.categoryId)) {
      setTransactionForm((current) => ({ ...current, categoryId: "" }));
    }
  }, [filteredCategories, transactionForm.categoryId]);

  async function handlePersonSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const payload = { name: personForm.name, age: Number(personForm.age) };

      if (personForm.id) {
        await api.updatePerson(personForm.id, payload);
        onNotify("Pessoa atualizada com sucesso.", "success");
      } else {
        await api.createPerson(payload);
        onNotify("Pessoa criada com sucesso.", "success");
      }

      setPersonForm({ id: "", name: "", age: 18 });
      await loadDashboard();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Falha ao salvar a pessoa.";
      onNotify(message, "error");
    }
  }

  async function handleDeletePerson(id: string) {
    try {
      await api.deletePerson(id);
      onNotify("Pessoa excluida com sucesso.", "success");

      if (personForm.id === id) {
        setPersonForm({ id: "", name: "", age: 18 });
      }

      await loadDashboard();
    } catch (deleteError) {
      const message = deleteError instanceof Error ? deleteError.message : "Falha ao excluir a pessoa.";
      onNotify(message, "error");
    }
  }

  async function handleCategorySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      await api.createCategory(categoryForm);
      setCategoryForm({ description: "", purpose: "Expense" });
      onNotify("Categoria criada com sucesso.", "success");
      await loadDashboard();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Falha ao salvar a categoria.";
      onNotify(message, "error");
    }
  }

  async function handleTransactionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const parsedAmount = Number(transactionForm.amount.replace(",", "."));
      await api.createTransaction({
        ...transactionForm,
        amount: parsedAmount,
        type: effectiveTransactionType
      });

      setTransactionForm({
        description: "",
        amount: "",
        type: "Expense",
        categoryId: "",
        personId: ""
      });

      onNotify("Transacao registrada com sucesso.", "success");
      await loadDashboard();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Falha ao salvar a transacao.";
      onNotify(message, "error");
    }
  }

  function handleExportPdf() {
    try {
      exportDashboardPdf({
        userName: session.user.userName,
        people,
        categories,
        transactions,
        peopleTotals,
        categoryTotals
      });
      onNotify("Relatorio em PDF gerado com sucesso.", "success");
    } catch {
      onNotify("Nao foi possivel gerar o PDF.", "error");
    }
  }

  return (
    <main className="page-shell modern-shell">
      <section className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">CGR</div>
          <div>
            <p className="eyebrow">Area autenticada</p>
            <strong>{session.user.userName}</strong>
          </div>
        </div>
        <div className="topbar-actions">
          <span className="pill">Conta ativa: {session.user.userName}</span>
          <button type="button" onClick={handleExportPdf}>
            Exportar PDF
          </button>
          <button type="button" className="secondary" onClick={() => void loadDashboard()}>
            Atualizar dados
          </button>
          <button type="button" className="secondary" onClick={onLogout}>
            Sair
          </button>
        </div>
      </section>

      <section className="hero hero-product">
        <div className="hero-copy-block">
          <p className="eyebrow">Controle de gastos residenciais</p>
          <h1>Tenha uma leitura clara da rotina financeira da casa em um painel simples de usar.</h1>
          <p className="hero-copy">
            Registre movimentacoes, acompanhe os principais indicadores e entenda rapidamente quem gasta mais, onde o
            dinheiro esta indo e como o saldo da casa esta evoluindo.
          </p>

          <nav className="hero-nav">
            <a href="#cadastros">Cadastros</a>
            <a href="#transacoes">Transacoes</a>
            <a href="#analise">Analise</a>
          </nav>
        </div>

        <div className="hero-spotlight">
          <div className="spotlight-card">
            <span>Destaque de saldo</span>
            <strong>{spotlight.topPerson}</strong>
            <p>Pessoa com melhor resultado acumulado no momento.</p>
          </div>
          <div className="spotlight-card">
            <span>Maior concentracao de gasto</span>
            <strong>{spotlight.topCategory}</strong>
            <p>Categoria com maior volume de despesa: {spotlight.largestExpense}</p>
          </div>
        </div>
      </section>

      <section className="stats-grid">
        {dashboardStats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} accent={stat.accent} note={stat.note} />
        ))}
      </section>

      {loading ? <div className="alert">Atualizando informacoes do painel...</div> : null}

      <section className="workspace-grid" id="cadastros">
        <aside className="rail-card">
          <p className="section-kicker">Navegacao interna</p>
          <h2>Operacao</h2>
          <ul className="rail-links">
            <li><a href="#cadastros">Pessoas e categorias</a></li>
            <li><a href="#transacoes">Lancamentos</a></li>
            <li><a href="#analise">Relatorios</a></li>
          </ul>

          <div className="rail-note">
            <span>Dica de uso</span>
            <p>Use esta area para navegar mais rapido entre cadastros, lancamentos e relatorios do painel.</p>
          </div>
        </aside>

        <div className="workspace-content">
          <section className="grid-layout">
            <article className="panel panel-elevated">
              <header className="section-heading">
                <div>
                  <p className="section-kicker">Base da rotina</p>
                  <h2>Pessoas</h2>
                </div>
                <span className="pill subtle">Organizacao da casa</span>
              </header>

              <form onSubmit={handlePersonSubmit} className="stack">
                <label>
                  Nome
                  <input
                    value={personForm.name}
                    maxLength={200}
                    onChange={(event) => setPersonForm((current) => ({ ...current, name: event.target.value }))}
                    required
                  />
                </label>

                <label>
                  Idade
                  <input
                    type="number"
                    min={0}
                    max={150}
                    value={personForm.age}
                    onChange={(event) => setPersonForm((current) => ({ ...current, age: Number(event.target.value) }))}
                    required
                  />
                </label>

                <div className="actions">
                  <button type="submit">{personForm.id ? "Salvar alteracao" : "Criar pessoa"}</button>
                  {personForm.id ? (
                    <button type="button" className="secondary" onClick={() => setPersonForm({ id: "", name: "", age: 18 })}>
                      Cancelar edicao
                    </button>
                  ) : null}
                </div>
              </form>

              <EntityTable
                headers={["Nome", "Idade", "Acoes"]}
                isEmpty={people.length === 0}
                emptyMessage="Nenhuma pessoa cadastrada."
                rows={people.map((person) => (
                  <tr key={person.id}>
                    <td className="label-cell">{person.name}</td>
                    <td>{person.age}</td>
                    <td className="actions">
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => setPersonForm({ id: person.id, name: person.name, age: person.age })}
                      >
                        Editar
                      </button>
                      <button type="button" className="danger" onClick={() => void handleDeletePerson(person.id)}>
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              />
            </article>

            <article className="panel panel-elevated">
              <header className="section-heading">
                <div>
                  <p className="section-kicker">Organizacao</p>
                  <h2>Categorias</h2>
                </div>
                <span className="pill subtle">Leitura mais clara</span>
              </header>

              <form onSubmit={handleCategorySubmit} className="stack">
                <label>
                  Descricao
                  <input
                    value={categoryForm.description}
                    maxLength={400}
                    onChange={(event) => setCategoryForm((current) => ({ ...current, description: event.target.value }))}
                    required
                  />
                </label>

                <label>
                  Finalidade
                  <select
                    value={categoryForm.purpose}
                    onChange={(event) =>
                      setCategoryForm((current) => ({
                        ...current,
                        purpose: event.target.value as CategoryPurpose
                      }))
                    }
                  >
                    {categoryPurposeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button type="submit">Criar categoria</button>
              </form>

              <EntityTable
                headers={["Descricao", "Finalidade"]}
                isEmpty={categories.length === 0}
                emptyMessage="Nenhuma categoria cadastrada."
                rows={categories.map((category) => (
                  <tr key={category.id}>
                    <td className="label-cell">{category.description}</td>
                    <td>{translatePurpose(category.purpose)}</td>
                  </tr>
                ))}
              />
            </article>
          </section>

          <section className="grid-layout single" id="transacoes">
            <article className="panel panel-hero">
              <header className="section-heading">
                <div>
                  <p className="section-kicker">Lancamentos</p>
                  <h2>Transacoes</h2>
                </div>
                <span className="pill">Acompanhe entradas e saidas da casa</span>
              </header>

              <form onSubmit={handleTransactionSubmit} className="stack wide-form">
                <label>
                  Descricao
                  <input
                    value={transactionForm.description}
                    maxLength={400}
                    onChange={(event) => setTransactionForm((current) => ({ ...current, description: event.target.value }))}
                    required
                  />
                </label>

                <label>
                  Valor
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex.: 125,90"
                    value={transactionForm.amount}
                    onChange={(event) =>
                      setTransactionForm((current) => ({
                        ...current,
                        amount: event.target.value.replace(/[^0-9.,]/g, "")
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Pessoa
                  <select
                    value={transactionForm.personId}
                    onChange={(event) => setTransactionForm((current) => ({ ...current, personId: event.target.value }))}
                    required
                  >
                    <option value="">Selecione</option>
                    {people.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.name} ({person.age} anos)
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Tipo
                  <select
                    value={effectiveTransactionType}
                    onChange={(event) =>
                      setTransactionForm((current) => ({
                        ...current,
                        type: event.target.value as TransactionType
                      }))
                    }
                  >
                    {transactionTypeOptions.map((option) => (
                      <option key={option.value} value={option.value} disabled={option.value === "Income" && !canUseIncome}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Categoria
                  <select
                    value={transactionForm.categoryId}
                    onChange={(event) => setTransactionForm((current) => ({ ...current, categoryId: event.target.value }))}
                    required
                  >
                    <option value="">Selecione</option>
                    {filteredCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.description} ({translatePurpose(category.purpose)})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="actions">
                  <button type="submit">Criar transacao</button>
                  {!canUseIncome && selectedPerson ? (
                    <span className="inline-hint">Pessoa menor de idade: somente despesa disponivel.</span>
                  ) : null}
                </div>
              </form>

              <EntityTable
                headers={["Descricao", "Tipo", "Valor", "Pessoa", "Categoria"]}
                isEmpty={transactions.length === 0}
                emptyMessage="Nenhuma transacao cadastrada."
                rows={transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="label-cell">{transaction.description}</td>
                    <td>{translateType(transaction.type)}</td>
                    <td className="balance-cell">{currency.format(transaction.amount)}</td>
                    <td>{people.find((person) => person.id === transaction.personId)?.name ?? "Pessoa removida"}</td>
                    <td>{categories.find((category) => category.id === transaction.categoryId)?.description ?? "Categoria removida"}</td>
                  </tr>
                ))}
              />
            </article>
          </section>

          <section className="grid-layout" id="analise">
            <article className="panel panel-elevated">
              <header className="section-heading">
                <div>
                  <p className="section-kicker">Analise consolidada</p>
                  <h2>Totais por pessoa</h2>
                </div>
              </header>

              <TotalsTable<PersonTotalsItem>
                rows={peopleTotals?.items ?? []}
                totalIncome={peopleTotals?.totalIncome ?? 0}
                totalExpense={peopleTotals?.totalExpense ?? 0}
                balance={peopleTotals?.balance ?? 0}
                title="Pessoa"
                getLabel={(row) => row.personName}
              />
            </article>

            <article className="panel panel-elevated">
              <header className="section-heading">
                <div>
                  <p className="section-kicker">Analise consolidada</p>
                  <h2>Totais por categoria</h2>
                </div>
              </header>

              <TotalsTable<CategoryTotalsItem>
                rows={categoryTotals?.items ?? []}
                totalIncome={categoryTotals?.totalIncome ?? 0}
                totalExpense={categoryTotals?.totalExpense ?? 0}
                balance={categoryTotals?.balance ?? 0}
                title="Categoria"
                getLabel={(row) => row.categoryDescription}
              />
            </article>
          </section>
        </div>
      </section>
    </main>
  );
}

type EntityTableProps = {
  headers: string[];
  rows: ReactNode[];
  isEmpty: boolean;
  emptyMessage: string;
};

function EntityTable({ headers, rows, isEmpty, emptyMessage }: EntityTableProps) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isEmpty ? (
            <tr>
              <td colSpan={headers.length} className="empty-state">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows
          )}
        </tbody>
      </table>
    </div>
  );
}

function translatePurpose(purpose: CategoryPurpose) {
  switch (purpose) {
    case "Expense":
      return "Despesa";
    case "Income":
      return "Receita";
    case "Both":
      return "Ambas";
  }
}

function translateType(type: TransactionType) {
  return type === "Expense" ? "Despesa" : "Receita";
}
