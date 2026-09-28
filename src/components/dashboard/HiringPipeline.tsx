interface PipelineItem {
  label: string;
  value: number;
  percentage: number;
  textColor: string;
  barColor: string;
}

const pipelineData: PipelineItem[] = [
  {
    label: "Applied",
    value: 248,
    percentage: 100,
    textColor: "text-indigo-600",
    barColor: "bg-indigo-600",
  },
  {
    label: "AI Screened",
    value: 198,
    percentage: 80,
    textColor: "text-sky-500",
    barColor: "bg-sky-500",
  },
  {
    label: "Shortlisted",
    value: 61,
    percentage: 25,
    textColor: "text-orange-500",
    barColor: "bg-orange-500",
  },
  {
    label: "Interviewed",
    value: 24,
    percentage: 10,
    textColor: "text-emerald-500",
    barColor: "bg-emerald-500",
  },
  {
    label: "Hired",
    value: 6,
    percentage: 3,
    textColor: "text-rose-500",
    barColor: "bg-rose-500",
  },
];

function HiringPipeline() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <span className="inline-flex rounded-full bg-indigo-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow">
          Hiring Pipeline
        </span>
      </div>

      <div className="space-y-5">
        {pipelineData.map((item) => (
          <div key={item.label}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                {item.label}
              </span>

              <span className={`text-sm font-bold ${item.textColor}`}>
                {item.value}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${item.barColor} transition-all duration-500`}
                style={{
                  width: `${item.percentage}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default HiringPipeline;