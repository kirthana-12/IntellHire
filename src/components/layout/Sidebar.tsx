import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  BarChart3,
} from "lucide-react";

function Sidebar() {
  const navigationItems = [
    {
      name: "Dashboard",
      path: "/hr/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Candidates",
      path: "/hr/candidates",
      icon: Users,
      badge: 248,
    },
    {
      name: "Interviews",
      path: "/hr/interviews",
      icon: CalendarDays,
    },
    {
      name: "Analytics",
      path: "/hr/analytics",
      icon: BarChart3,
    },
  ];

  return (
    <aside className="flex h-[calc(100vh-64px)] w-[250px] flex-col border-r border-slate-200 bg-white">

      {/* Navigation heading */}
      <div className="px-5 pt-5">

        <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">
          Navigation
        </p>

        {/* Navigation items */}
        <nav className="space-y-2">

          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-4 py-3 transition ${
                    isActive
                      ? "border-l-2 border-indigo-600 bg-indigo-50 text-indigo-600"
                      : "text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-4">

                      <Icon
                        size={21}
                        strokeWidth={isActive ? 2.5 : 2}
                      />

                      <span className="text-sm font-semibold">
                        {item.name}
                      </span>

                    </div>

                    {/* Candidate count */}
                    {item.badge && (
                      <span className="rounded-full bg-rose-500 px-2.5 py-1 text-xs font-bold text-white">
                        {item.badge}
                      </span>
                    )}

                    {/* Active dot */}
                    {isActive && !item.badge && (
                      <span className="h-2 w-2 rounded-full bg-indigo-600" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}

        </nav>
      </div>

      {/* HR Profile */}
      <div className="mt-auto border-t border-slate-200 p-5">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">
            K
          </div>

          <div>
            <p className="text-sm font-bold text-slate-800">
              HR Admin
            </p>

            <p className="text-xs text-slate-500">
              HR
            </p>
          </div>

        </div>

      </div>

    </aside>
  );
}

export default Sidebar;