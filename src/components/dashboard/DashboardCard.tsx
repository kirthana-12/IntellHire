interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle: string;
}

function DashboardCard({
  title,
  value,
  subtitle,
}: DashboardCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 p-5 text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative z-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
          {title}
        </p>

        <h2 className="mt-2 text-3xl font-bold">
          {value}
        </h2>

        <p className="mt-1 text-sm text-indigo-100">
          {subtitle}
        </p>
      </div>

      <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-white/10" />
      <div className="absolute -bottom-8 -right-8 h-28 w-28 rounded-full bg-white/10" />
    </div>
  );
}

export default DashboardCard;