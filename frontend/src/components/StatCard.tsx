type StatCardProps = {
  label: string;
  value: string;
  accent: "olive" | "amber" | "clay" | "sage" | "wine";
  note?: string;
};

export function StatCard({ label, value, accent, note }: StatCardProps) {
  return (
    <article className={`stat-card ${accent}`}>
      <div className="stat-card-head">
        <span>{label}</span>
        <i aria-hidden="true" />
      </div>
      <strong>{value}</strong>
      {note ? <small>{note}</small> : null}
    </article>
  );
}
