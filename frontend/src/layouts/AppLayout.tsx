import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Bell,
  CalendarHeart,
  ClipboardList,
  HeartHandshake,
  Home,
  LayoutDashboard,
  Menu,
  Package,
  PackageMinus,
  Settings,
  Stethoscope,
  Users,
  UserRound,
  X,
  Baby,
  FileBarChart,
  FileText,
} from "lucide-react";
import { useState, useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";
import { getUserSession, setAuthToken, setUserSession, apiRequest } from "../lib/api";

const allNavItems = [
  { title: "Dashboard", path: "/", icon: LayoutDashboard, roles: ["ADMIN"] },
  { title: "Donors", path: "/donors", icon: HeartHandshake, roles: ["ADMIN"] },
  { title: "Donations", path: "/donations", icon: ClipboardList, roles: ["ADMIN"] },
  { title: "Inventory", path: "/inventory", icon: Package, roles: ["ADMIN", "STAFF"] },
  { title: "Stock Out", path: "/stock-out", icon: PackageMinus, roles: ["ADMIN", "STAFF"] },
  { title: "Visitors", path: "/visitors", icon: Users, roles: ["ADMIN", "STAFF"] },
  { title: "Children", path: "/children", icon: Baby, roles: ["ADMIN"] },
  { title: "Medical History", path: "/medical-history", icon: Stethoscope, roles: ["ADMIN"] },
  { title: "Case Studies", path: "/case-studies", icon: FileText, roles: ["ADMIN"] },
  { title: "Events", path: "/events", icon: CalendarHeart, roles: ["ADMIN"] },
  { title: "Reminders", path: "/reminders", icon: Bell, roles: ["ADMIN"] },
  { title: "Reports", path: "/reports", icon: FileBarChart, roles: ["ADMIN"] },
  { title: "User Management", path: "/users", icon: UserRound, roles: ["ADMIN"] },
  { title: "Settings", path: "/settings", icon: Settings, roles: ["ADMIN"] },
];

function Sidebar({ role, onNavigate }: { role: string; onNavigate?: () => void }) {
  const filteredNavItems = allNavItems.filter((item) => item.roles.includes(role));

  return (
    <aside className="flex h-full flex-col bg-aashray text-white">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-aashray">
            <Home className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-semibold leading-tight">Aashray Care</p>
            <p className="text-xs text-white/70">NGO Management</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {filteredNavItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-white/78 transition hover:bg-white/10 hover:text-white",
                isActive && "bg-white !text-slate-900 shadow-sm hover:bg-white hover:!text-slate-900",
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span>{item.title}</span>
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4 text-xs leading-5 text-white/70">
        <p className="font-medium text-white">Jaipur Care Home</p>
        <p>Connected to PostgreSQL Backend.</p>
      </div>
    </aside>
  );
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const session = getUserSession();
    if (!session) {
      navigate("/login", { replace: true });
    } else {
      setUser(session);
    }
  }, [navigate]);

  async function loadNotifications() {
    try {
      const data = await apiRequest("/api/notifications");
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      console.error("Error loading notifications:", err);
    }
  }

  useEffect(() => {
    if (user) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 30000); // 30s polling
      return () => clearInterval(interval);
    }
  }, [user]);

  function handleSignOut() {
    setAuthToken(null);
    setUserSession(null);
    navigate("/login", { replace: true });
  }

  async function handleMarkRead(id: string) {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: "PATCH" });
      loadNotifications();
    } catch (err) {
      console.error("Error marking read:", err);
    }
  }

  async function handleMarkAllRead() {
    try {
      await apiRequest("/api/notifications/read-all", { method: "PATCH" });
      loadNotifications();
    } catch (err) {
      console.error("Error marking all read:", err);
    }
  }

  if (!user) {
    return null; // Don't render layout until user is loaded
  }

  const currentItem = allNavItems.find((item) => item.path === pathname);
  const title = currentItem?.title ?? "Aashray Admin";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <div className="hidden lg:block">
        <div className="fixed inset-y-0 left-0 w-[280px]">
          <Sidebar role={user.role} />
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-slate-950/40" type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />
          <div className="relative h-full w-[86vw] max-w-[320px]">
            <Button className="absolute right-3 top-3 z-10 bg-white/10 text-white hover:bg-white/20" size="icon" onClick={() => setMobileOpen(false)} aria-label="Close menu">
              <X className="h-5 w-5" />
            </Button>
            <Sidebar role={user.role} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <main className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aashray">Aashray Care Home</p>
              <h1 className="truncate text-xl font-semibold text-slate-950">{title}</h1>
            </div>
            
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button variant="ghost" size="icon" className="relative cursor-pointer mr-2">
                  <Bell className="h-5 w-5 text-slate-600" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" className="z-50 w-80 rounded-lg border border-slate-200 bg-white p-1 shadow-lg max-h-[400px] overflow-y-auto">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                    <span className="text-sm font-semibold text-slate-900">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs font-medium text-aashray hover:underline cursor-pointer"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500">
                      No notifications yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "flex flex-col gap-1 p-3 text-xs",
                            !n.readStatus && "bg-slate-50/70"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={cn("font-semibold text-slate-900", !n.readStatus && "text-aashray")}>
                              {n.title}
                            </span>
                            {!n.readStatus && (
                              <button
                                onClick={() => handleMarkRead(n.id)}
                                className="text-[10px] text-slate-500 hover:text-aashray font-medium shrink-0 cursor-pointer"
                              >
                                Mark Read
                              </button>
                            )}
                          </div>
                          <p className="text-slate-600 leading-normal">{n.message}</p>
                          <span className="text-[10px] text-slate-400">
                            {new Date(n.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button variant="outline" className="inline-flex gap-2">
                  <UserRound className="h-4 w-4" />
                  <span className="hidden sm:inline">{user.name} ({user.role})</span>
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" className="z-50 min-w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  <div className="px-3 py-2 text-xs border-b border-slate-100 text-slate-500 font-medium">
                    Signed in as {user.username}
                  </div>
                  <DropdownMenu.Item
                    onClick={handleSignOut}
                    className="cursor-pointer rounded-md px-3 py-2 text-sm text-rose-600 outline-none hover:bg-rose-50"
                  >
                    Sign out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
