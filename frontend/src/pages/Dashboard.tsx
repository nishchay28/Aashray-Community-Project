import { useEffect, useState } from "react";
import {
  AlertTriangle,
  HandCoins,
  HeartHandshake,
  Users,
  Baby,
  ClipboardList,
  Calendar,
  AlertCircle,
  TrendingUp,
  Armchair,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { apiRequest } from "../lib/api";

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStats() {
      try {
        const statsData = await apiRequest("/api/dashboard/stats");
        setData(statsData);
      } catch (err: any) {
        setError(err.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return <div className="text-center py-12 text-slate-500 font-medium">Loading Dashboard statistics...</div>;
  }

  if (error) {
    return <div className="bg-rose-50 p-4 rounded-md text-sm text-rose-600 font-medium mb-6">{error}</div>;
  }

  const { stats, widgets } = data;

  const cardItems = [
    { label: "Total Donors", value: stats.totalDonors, icon: HeartHandshake, color: "text-teal-600" },
    { label: "Total Donations", value: formatCurrency(stats.totalDonations), icon: HandCoins, color: "text-emerald-600" },
    { label: "Active Children", value: stats.activeChildren, icon: Baby, color: "text-blue-600" },
    { label: "Total Grocery Stock", value: `${stats.totalGroceryStock} kg/L`, icon: TrendingUp, color: "text-green-600" },
    { label: "Total Furniture Assets", value: `${stats.totalFurnitureAssets} units`, icon: Armchair, color: "text-indigo-600" },
    { label: "Visitors Today", value: stats.visitorsToday, icon: Users, color: "text-sky-600" },
    { label: "Low Stock Items", value: stats.lowStockItems, icon: AlertTriangle, color: "text-amber-600" },
    { label: "Pending Reminders", value: stats.pendingReminders, icon: ClipboardList, color: "text-violet-600" },
    { label: "Overdue Reminders", value: stats.overdueReminders, icon: AlertCircle, color: "text-rose-600" },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cardItems.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-50 border border-slate-100">
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">{stat.label}</p>
                <p className="mt-1 text-2xl font-bold text-slate-950">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <Card>
          <CardHeader>
            <CardTitle>Recent Donations</CardTitle>
          </CardHeader>
          <CardContent>
            {widgets.recentDonations?.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No recent donations logged.</p>
            ) : (
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>Receipt No</Th>
                      <Th>Donor</Th>
                      <Th>Date</Th>
                      <Th>Type</Th>
                      <Th>Amount</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {widgets.recentDonations?.map((item: any) => (
                      <tr key={item.receipt}>
                        <Td className="font-semibold">{item.receipt}</Td>
                        <Td>{item.donor}</Td>
                        <Td>{item.date}</Td>
                        <Td>
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                            {item.type}
                          </span>
                        </Td>
                        <Td className="font-medium text-emerald-600">{formatCurrency(item.amount)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Low Stock Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {widgets.lowStockAlerts?.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">All inventory levels normal.</p>
            ) : (
              widgets.lowStockAlerts?.map((item: any) => {
                const isCritical = item.currentStock <= item.minimumStock * 0.5;
                const percent = Math.min(100, Math.round((item.currentStock / Math.max(item.minimumStock * 2, 1)) * 100));
                return (
                  <div key={item.id}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-800">{item.name}</span>
                      <Badge variant={isCritical ? "critical" : "low"}>
                        {item.currentStock} / {item.minimumStock} {item.unit}
                      </Badge>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div
                        className={`h-2 rounded-full ${isCritical ? "bg-rose-500" : "bg-amber-500"}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-rose-600 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" /> Overdue Reminders
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {widgets.overdueReminders?.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No overdue tasks.</p>
            ) : (
              widgets.overdueReminders?.map((item: any) => (
                <div key={item.id} className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">Responsible: {item.personResponsible}</p>
                    <p className="text-xs font-medium text-rose-600">Due: {item.date}</p>
                  </div>
                  <Badge variant="critical">{item.priority}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-teal-700 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-aashray" /> Upcoming Reminders
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {widgets.upcomingReminders?.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No upcoming tasks.</p>
            ) : (
              widgets.upcomingReminders?.map((item: any) => (
                <div key={item.id} className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">Responsible: {item.personResponsible}</p>
                    <p className="text-xs text-slate-500">Due: {item.date}</p>
                  </div>
                  <Badge variant={item.priority === "High" ? "critical" : item.priority === "Medium" ? "low" : "default"}>
                    {item.priority}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Recent Visitors Register</CardTitle>
        </CardHeader>
        <CardContent>
          {widgets.recentVisitors?.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No visitors registered today.</p>
          ) : (
            <TableWrap>
              <Table>
                <thead>
                  <tr>
                    <Th>Date</Th>
                    <Th>Visitor Name</Th>
                    <Th>Mobile</Th>
                    <Th>Persons</Th>
                    <Th>Time In</Th>
                    <Th>Purpose</Th>
                  </tr>
                </thead>
                <tbody>
                  {widgets.recentVisitors?.map((visitor: any) => (
                    <tr key={visitor.id}>
                      <Td>{visitor.date}</Td>
                      <Td className="font-semibold text-slate-900">{visitor.name}</Td>
                      <Td>{visitor.mobile}</Td>
                      <Td>{visitor.persons}</Td>
                      <Td>{visitor.timeIn}</Td>
                      <Td>{visitor.purpose}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
