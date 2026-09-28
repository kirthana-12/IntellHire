function TopNavbar() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-slate-950 px-6">

      <div className="text-2xl font-bold text-white">
        Intell<span className="text-indigo-400">Hire</span>
      </div>

      <div className="flex items-center gap-3">

        <span className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
          🏢 HR Admin Portal
        </span>

        <span className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-400">
          👤 Candidate Portal
        </span>

      </div>

    </header>
  );
}

export default TopNavbar;