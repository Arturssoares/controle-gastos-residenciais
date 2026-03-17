type TotalsTableProps<T> = {
  rows: T[];
  totalIncome: number;
  totalExpense: number;
  balance: number;
  title: string;
  getLabel: (row: T) => string;
};

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

export function TotalsTable<T>({
  rows,
  totalIncome,
  totalExpense,
  balance,
  title,
  getLabel
}: TotalsTableProps<T>) {
  return (
    <div className="table-wrap totals-table-wrap">
      <table>
        <thead>
          <tr>
            <th>{title}</th>
            <th>Receitas</th>
            <th>Despesas</th>
            <th>Saldo</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4} className="empty-state">
                Nenhum dado consolidado disponivel.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={index}>
                <td className="label-cell">{getLabel(row)}</td>
                <td className="income-cell">{currency.format(totalOf(row, "totalIncome"))}</td>
                <td className="expense-cell">{currency.format(totalOf(row, "totalExpense"))}</td>
                <td className="balance-cell">{currency.format(totalOf(row, "balance"))}</td>
              </tr>
            ))
          )}
          <tr className="summary-row">
            <td>Total geral</td>
            <td className="income-cell">{currency.format(totalIncome)}</td>
            <td className="expense-cell">{currency.format(totalExpense)}</td>
            <td className="balance-cell">{currency.format(balance)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function totalOf<T>(row: T, key: "totalIncome" | "totalExpense" | "balance") {
  return (row as Record<typeof key, number>)[key];
}
