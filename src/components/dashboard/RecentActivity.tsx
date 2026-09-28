interface Activity {
  id: number;
  icon: string;
  title: string;
  description: string;
  time: string;
  bg: string;
}

const activities: Activity[] = [
  {
    id: 1,
    icon: "🤖",
    title: "AI screened 14 resumes",
    description: "React Developer role",
    time: "2m ago",
    bg: "bg-indigo-50 border-indigo-100",
  },
  {
    id: 2,
    icon: "📅",
    title: "Interview booked",
    description: "Candidate interview scheduled",
    time: "18m ago",
    bg: "bg-emerald-50 border-emerald-100",
  },
  {
    id: 3,
    icon: "⭐",
    title: "Candidate shortlisted",
    description: "Candidate moved to shortlist",
    time: "1h ago",
    bg: "bg-orange-50 border-orange-100",
  },
  {
    id: 4,
    icon: "✉️",
    title: "12 emails sent",
    description: "Shortlist notifications",
    time: "3h ago",
    bg: "bg-amber-50 border-amber-100",
  },
  {
    id: 5,
    icon: "👤",
    title: "New candidate",
    description: "New application received",
    time: "5h ago",
    bg: "bg-cyan-50 border-cyan-100",
  },
];

function RecentActivity() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <span className="inline-flex rounded-full bg-purple-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow">
          Recent Activity
        </span>
      </div>

      <div className="space-y-3">
        {activities.map((activity) => (
          <div
            key={activity.id}
            className={`flex items-center gap-4 rounded-xl border p-4 ${activity.bg}`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-xl shadow-sm">
              {activity.icon}
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-800">
                {activity.title}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {activity.description}
              </p>
            </div>

            <span className="shrink-0 text-xs font-medium text-slate-500">
              {activity.time}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default RecentActivity;