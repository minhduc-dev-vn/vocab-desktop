interface StatCardProps {
  title: string;
  value: string | number;
  accent?: "sky" | "mint" | "amber" | "rose";
}

export const StatCard = ({ title, value, accent = "sky" }: StatCardProps) => {
  return (
    <div className={`stat-card accent-${accent}`}>
      <p className="stat-card-title">{title}</p>
      <p className="stat-card-value">{value}</p>
    </div>
  );
};
