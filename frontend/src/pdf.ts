import { jsPDF } from "jspdf";
import type {
  Category,
  CategoryTotalsItem,
  FinancialTransaction,
  Person,
  PersonTotalsItem,
  TotalsSummary
} from "./types";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

const colors = {
  ink: [24, 39, 30] as const,
  muted: [101, 111, 104] as const,
  line: [221, 226, 220] as const,
  brand: [26, 84, 61] as const,
  accent: [193, 111, 39] as const,
  success: [19, 96, 78] as const,
  expense: [154, 92, 68] as const,
  panel: [247, 244, 238] as const
};

type ColorTuple = readonly [number, number, number];

type ExportDashboardPdfInput = {
  userName: string;
  people: Person[];
  categories: Category[];
  transactions: FinancialTransaction[];
  peopleTotals: TotalsSummary<PersonTotalsItem> | null;
  categoryTotals: TotalsSummary<CategoryTotalsItem> | null;
};

type SummaryCard = {
  label: string;
  value: string;
  tone?: "brand" | "accent" | "success" | "expense";
};

export function exportDashboardPdf({
  userName,
  people,
  categories,
  transactions,
  peopleTotals,
  categoryTotals
}: ExportDashboardPdfInput) {
  const pdf = new jsPDF({
    unit: "mm",
    format: "a4"
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let pageNumber = 1;
  let y = margin;

  const topPerson = [...(peopleTotals?.items ?? [])].sort((left, right) => right.balance - left.balance)[0];
  const topCategory = [...(categoryTotals?.items ?? [])].sort((left, right) => right.totalExpense - left.totalExpense)[0];

  const ensureSpace = (requiredHeight: number) => {
    if (y + requiredHeight <= pageHeight - 16) {
      return;
    }

    drawFooter();
    pdf.addPage();
    pageNumber += 1;
    y = margin;
  };

  const applyTextColor = (color: ColorTuple) => {
    pdf.setTextColor(color[0], color[1], color[2]);
  };

  const setTextColor = (tone: keyof typeof colors) => {
    applyTextColor(colors[tone]);
  };

  const setDrawColor = (color: ColorTuple) => {
    pdf.setDrawColor(color[0], color[1], color[2]);
  };

  const setFillColor = (color: ColorTuple) => {
    pdf.setFillColor(color[0], color[1], color[2]);
  };

  const drawFooter = () => {
    setDrawColor(colors.line);
    pdf.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    setTextColor("muted");
    pdf.text("Controle de Gastos Residenciais", margin, pageHeight - 5);
    pdf.text(`Pagina ${pageNumber}`, pageWidth - margin, pageHeight - 5, { align: "right" });
  };

  const drawHeader = () => {
    setFillColor(colors.brand);
    pdf.roundedRect(margin, y, contentWidth, 26, 4, 4, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(19);
    pdf.setTextColor(255, 255, 255);
    pdf.text("Relatorio financeiro residencial", margin + 6, y + 10);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.text(`Conta: ${userName}`, margin + 6, y + 17);
    pdf.text(`Emitido em: ${new Date().toLocaleString("pt-BR")}`, margin + 6, y + 22);

    pdf.setFont("helvetica", "bold");
    pdf.text("Visao geral da rotina financeira da casa", pageWidth - margin - 6, y + 17, { align: "right" });
    y += 34;
  };

  const drawSectionTitle = (title: string, subtitle?: string) => {
    ensureSpace(16);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    setTextColor("ink");
    pdf.text(title, margin, y);

    if (subtitle) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9.5);
      setTextColor("muted");
      pdf.text(subtitle, margin, y + 5);
      y += 10;
      return;
    }

    y += 7;
  };

  const drawSummaryCards = (cards: SummaryCard[]) => {
    const gap = 4;
    const cardWidth = (contentWidth - gap * (cards.length - 1)) / cards.length;
    const cardHeight = 24;
    ensureSpace(cardHeight + 2);

    cards.forEach((card, index) => {
      const x = margin + index * (cardWidth + gap);
      setFillColor(colors.panel);
      setDrawColor(colors.line);
      pdf.roundedRect(x, y, cardWidth, cardHeight, 3, 3, "FD");

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      setTextColor("muted");
      pdf.text(card.label, x + 4, y + 7);

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      setTextColor(card.tone ?? "ink");
      pdf.text(card.value, x + 4, y + 16);
    });

    y += cardHeight + 8;
  };

  const drawKeyValueBlock = (items: Array<{ label: string; value: string }>) => {
    const lineHeight = 6;
    const blockHeight = items.length * lineHeight + 8;
    ensureSpace(blockHeight);

    setFillColor(colors.panel);
    setDrawColor(colors.line);
    pdf.roundedRect(margin, y, contentWidth, blockHeight, 3, 3, "FD");

    let currentY = y + 7;
    items.forEach((item) => {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      setTextColor("ink");
      pdf.text(`${item.label}:`, margin + 4, currentY);

      pdf.setFont("helvetica", "normal");
      setTextColor("muted");
      pdf.text(item.value, margin + 58, currentY);
      currentY += lineHeight;
    });

    y += blockHeight + 8;
  };

  const drawTable = (headers: string[], rows: string[][], columnWidths: number[], highlightLastRow = false) => {
    const lineHeight = 6;
    const rowHeight = 8;
    const headerHeight = 8;
    const totalWidth = columnWidths.reduce((sum, width) => sum + width, 0);

    const drawRow = (row: string[], rowY: number, shaded: boolean, bold = false) => {
      if (shaded) {
        setFillColor(colors.panel);
        pdf.rect(margin, rowY - 5.5, totalWidth, rowHeight, "F");
      }

      let x = margin;
      row.forEach((cell, index) => {
        pdf.setFont("helvetica", bold ? "bold" : "normal");
        pdf.setFontSize(9.5);
        setTextColor(index === 0 ? "ink" : "muted");

        const maxWidth = columnWidths[index] - 3;
        const lines = pdf.splitTextToSize(cell, maxWidth);
        pdf.text(lines[0], x + 2, rowY);
        x += columnWidths[index];
      });
    };

    ensureSpace(headerHeight + Math.max(rows.length, 1) * rowHeight + 8);

    setFillColor(colors.brand);
    pdf.roundedRect(margin, y, totalWidth, headerHeight, 2, 2, "F");

    let x = margin;
    headers.forEach((header, index) => {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      pdf.setTextColor(255, 255, 255);
      pdf.text(header, x + 2, y + 5.5);
      x += columnWidths[index];
    });

    y += headerHeight + 5.5;

    if (rows.length === 0) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9.5);
      setTextColor("muted");
      pdf.text("Nenhum dado disponivel.", margin + 2, y);
      y += 9;
      return;
    }

    rows.forEach((row, index) => {
      ensureSpace(rowHeight + 2);
      const isLast = index === rows.length - 1;
      drawRow(row, y, index % 2 === 0, highlightLastRow && isLast);
      y += lineHeight + 2;
    });

    y += 4;
  };

  drawHeader();

  drawSectionTitle("Resumo executivo", "Indicadores principais para leitura rapida");
  drawSummaryCards([
    { label: "Saldo geral", value: currency.format(peopleTotals?.balance ?? 0), tone: "success" },
    { label: "Receitas", value: currency.format(peopleTotals?.totalIncome ?? 0), tone: "brand" },
    { label: "Despesas", value: currency.format(peopleTotals?.totalExpense ?? 0), tone: "expense" },
    { label: "Lancamentos", value: String(transactions.length), tone: "accent" }
  ]);

  drawKeyValueBlock([
    { label: "Pessoas cadastradas", value: String(people.length) },
    { label: "Categorias cadastradas", value: String(categories.length) },
    { label: "Melhor saldo atual", value: topPerson?.personName ?? "Sem destaque" },
    {
      label: "Maior concentracao de gasto",
      value: topCategory ? `${topCategory.categoryDescription} (${currency.format(topCategory.totalExpense)})` : "Sem destaque"
    }
  ]);

  drawSectionTitle("Totais por pessoa", "Consolidado de receitas, despesas e saldo");
  drawTable(
    ["Pessoa", "Receitas", "Despesas", "Saldo"],
    [
      ...(peopleTotals?.items.map((item) => [
        item.personName,
        currency.format(item.totalIncome),
        currency.format(item.totalExpense),
        currency.format(item.balance)
      ]) ?? []),
      [
        "Total geral",
        currency.format(peopleTotals?.totalIncome ?? 0),
        currency.format(peopleTotals?.totalExpense ?? 0),
        currency.format(peopleTotals?.balance ?? 0)
      ]
    ],
    [72, 34, 34, 34],
    true
  );

  drawSectionTitle("Totais por categoria", "Consolidado de entradas e saidas por classificacao");
  drawTable(
    ["Categoria", "Receitas", "Despesas", "Saldo"],
    [
      ...(categoryTotals?.items.map((item) => [
        item.categoryDescription,
        currency.format(item.totalIncome),
        currency.format(item.totalExpense),
        currency.format(item.balance)
      ]) ?? []),
      [
        "Total geral",
        currency.format(categoryTotals?.totalIncome ?? 0),
        currency.format(categoryTotals?.totalExpense ?? 0),
        currency.format(categoryTotals?.balance ?? 0)
      ]
    ],
    [72, 34, 34, 34],
    true
  );

  drawSectionTitle("Lancamentos registrados", "Historico resumido das movimentacoes");
  drawTable(
    ["Descricao", "Tipo", "Valor", "Pessoa", "Categoria"],
    transactions.map((transaction) => {
      const personName = people.find((person) => person.id === transaction.personId)?.name ?? "Pessoa removida";
      const categoryName =
        categories.find((category) => category.id === transaction.categoryId)?.description ?? "Categoria removida";

      return [
        transaction.description,
        transaction.type === "Expense" ? "Despesa" : "Receita",
        currency.format(transaction.amount),
        personName,
        categoryName
      ];
    }),
    [58, 22, 24, 42, 44]
  );

  drawFooter();

  const safeDate = new Date().toISOString().slice(0, 10);
  pdf.save(`relatorio-financeiro-${safeDate}.pdf`);
}
