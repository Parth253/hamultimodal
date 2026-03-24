import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  Package,
  BarChart3,
  HardDrive,
  Settings,
  LogOut,
  ChevronRight,
  Activity,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { cn } from "../../lib/utils";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/deployments", icon: CalendarDays, label: "Deployments" },
  { to: "/inventory", icon: Package, label: "Inventory" },
  { to: "/offloads", icon: HardDrive, label: "Offloads" },
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
];

const adminItems = [
  { to: "/admin", icon: Settings, label: "Admin" },
];

export function Sidebar({ onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <aside className="flex flex-col h-full bg-slate-900 text-white w-64">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-700/50">
        <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
          <Activity className="w-4 h-4 text-slate-900" />
        </div>
        <div>
          <div className="font-heading font-bold text-lg uppercase tracking-wide leading-none">
            OpsInventory
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Management System</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium group",
                isActive
                  ? "bg-white text-slate-900"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-slate-900" : "text-slate-400 group-hover:text-white")} />
                <span>{label}</span>
                {isActive && <ChevronRight className="w-3 h-3 ml-auto text-slate-400" />}
              </>
            )}
          </NavLink>
        ))}

        {user?.role === "admin" && (
          <>
            <div className="pt-4 pb-1 px-3">
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                Admin
              </span>
            </div>
            {adminItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium group",
                    isActive
                      ? "bg-white text-slate-900"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-slate-900" : "text-slate-400 group-hover:text-white")} />
                    <span>{label}</span>
                    {isActive && <ChevronRight className="w-3 h-3 ml-auto text-slate-400" />}
                  </>
                )}
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User footer */}
      <div className="p-3 border-t border-slate-700/50">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">{user?.name}</div>
            <div className="text-xs text-slate-400 capitalize">{user?.role?.replace("_", " ")}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium w-full text-slate-300 hover:bg-red-900/30 hover:text-red-300 group"
        >
          <LogOut className="w-4 h-4 text-slate-400 group-hover:text-red-400" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
