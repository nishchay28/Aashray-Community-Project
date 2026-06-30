import { useState, useEffect } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Field, Input, NativeSelect } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { apiRequest } from "../lib/api";
import { firstDayOfCurrentMonth, localDateInputValue } from "../lib/utils";
import { formatCurrency } from "./Dashboard";
import { CalendarRange, BarChart3, Receipt, Package, ClipboardList, Users } from "lucide-react";

export function Reports() {
  const [reportType, setReportType] = useState("donations"); // donations | inventory | reminders | visitors
  const [range, setRange] = useState("monthly"); // daily | monthly | yearly | custom
  const [startDate, setStartDate] = useState(firstDayOfCurrentMonth);
  const [endDate, setEndDate] = useState(localDateInputValue);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateReport() {
    setLoading(true);
    setError("");
    try {
      let url = `/api/reports?type=${reportType}&range=${range}`;
      if (range === "custom") {
        url += `&startDate=${startDate}&endDate=${endDate}`;
      }
      const reportData = await apiRequest(url);
      setData(reportData);
    } catch (err: any) {
      setError(err.message || "Failed to generate report");
    } finally {
      setLoading(false);
    }
  }

  // Generate initial report on load
  useEffect(() => {
    generateReport();
  }, [reportType, range]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Audit donations, review visitor log histories, track inventory transaction trails, and analyze reminders."
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium">{error}</div>}

      {/* Filter Toolbar */}
      <Card className="border border-slate-200">
        <CardHeader className="py-4 border-b border-slate-100 bg-slate-50/50">
          <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <CalendarRange className="h-4.5 w-4.5 text-aashray" /> Report Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-64">
              <Field label="Select Report Type">
                <NativeSelect value={reportType} onChange={(e) => {
                  setReportType(e.target.value);
                  setData(null);
                }}>
                  <option value="donations">Donation Summary Report</option>
                  <option value="inventory">Inventory Transaction Report</option>
                  <option value="reminders">Reminder Status Report</option>
                  <option value="visitors">Visitor Log Register Report</option>
                  <option value="notifications">Notification Delivery Report</option>
                </NativeSelect>
              </Field>
            </div>

            <div className="w-48">
              <Field label="Date Range Mode">
                <NativeSelect value={range} onChange={(e) => {
                  setRange(e.target.value);
                  setData(null);
                }}>
                  <option value="daily">Daily (Today)</option>
                  <option value="monthly">Monthly (This Month)</option>
                  <option value="yearly">Yearly (This Year)</option>
                  <option value="custom">Custom Date Range</option>
                </NativeSelect>
              </Field>
            </div>

            {range === "custom" && (
              <>
                <div className="w-40">
                  <Field label="Start Date">
                    <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                  </Field>
                </div>
                <div className="w-40">
                  <Field label="End Date">
                    <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                  </Field>
                </div>
              </>
            )}

            <Button onClick={generateReport} disabled={loading} className="py-2 px-5">
              {loading ? "Generating..." : "Generate Report"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Report Summary Cards & Content */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 font-medium">Computing and generating report data...</div>
      ) : data ? (
        <div className="space-y-6">
          {/* Summary Metric widgets depending on report type */}
          {reportType === "donations" && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="h-12 w-12 bg-emerald-50 rounded-lg flex items-center justify-center border border-emerald-100">
                    <Receipt className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase">Total Funding Received</p>
                    <p className="text-2xl font-bold text-slate-900 mt-0.5">{formatCurrency(data.summary.totalAmount)}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="h-12 w-12 bg-blue-50 rounded-lg flex items-center justify-center border border-blue-100">
                    <BarChart3 className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase">Total Donation Count</p>
                    <p className="text-2xl font-bold text-slate-900 mt-0.5">{data.summary.totalCount} receipts</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5 space-y-1">
                  <span className="text-xs text-slate-400 font-bold uppercase block">Donation Types Breakdown</span>
                  <div className="text-xs text-slate-700 flex flex-wrap gap-x-3 gap-y-1 mt-1 font-semibold">
                    {Object.entries(data.summary.typeBreakdown || {}).map(([key, val]: any) => (
                      <span key={key} className="bg-slate-100 px-2 py-0.5 rounded">
                        {key}: {formatCurrency(val.amount)} ({val.count})
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {reportType === "inventory" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="h-12 w-12 bg-teal-50 rounded-lg flex items-center justify-center border border-teal-100">
                    <Package className="h-6 w-6 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase">Audit Transactions Count</p>
                    <p className="text-2xl font-bold text-slate-900 mt-0.5">{data.summary.totalTransactions} events</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5 space-y-1.5">
                  <span className="text-xs text-slate-400 font-bold uppercase block">Action Breakdown count</span>
                  <div className="text-xs font-semibold text-slate-700 flex gap-4">
                    <span className="bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded">Donation Stock: {data.summary.actionBreakdown?.["Donation Stock In"] || 0}</span>
                    <span className="bg-blue-50 text-blue-800 px-2.5 py-1 rounded">Manual In: {data.summary.actionBreakdown?.["Manual Stock In"] || 0}</span>
                    <span className="bg-rose-50 text-rose-850 px-2.5 py-1 rounded">Stock Out: {data.summary.actionBreakdown?.["Stock Out"] || 0}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {reportType === "reminders" && (
            <div className="grid gap-4 sm:grid-cols-4">
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 bg-indigo-50 text-indigo-600 border rounded flex items-center justify-center">
                    <ClipboardList className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-semibold">Total Reminders</p>
                    <p className="text-xl font-bold text-slate-900">{data.summary.totalReminders}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 bg-emerald-50 text-emerald-600 border rounded flex items-center justify-center">
                    <ClipboardList className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-semibold">Completed Tasks</p>
                    <p className="text-xl font-bold text-emerald-600">{data.summary.completedCount}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 bg-amber-50 text-amber-600 border rounded flex items-center justify-center">
                    <ClipboardList className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-semibold">Pending Tasks</p>
                    <p className="text-xl font-bold text-amber-600">{data.summary.pendingCount}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 bg-rose-50 text-rose-600 border rounded flex items-center justify-center">
                    <ClipboardList className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-semibold">Overdue Tasks</p>
                    <p className="text-xl font-bold text-rose-600">{data.summary.overdueCount}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {reportType === "visitors" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="h-12 w-12 bg-sky-50 rounded-lg flex items-center justify-center border border-sky-100">
                    <Users className="h-6 w-6 text-sky-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase">Total Visitors Checked In</p>
                    <p className="text-2xl font-bold text-slate-900 mt-0.5">{data.summary.totalVisitors} entries</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="h-12 w-12 bg-indigo-50 rounded-lg flex items-center justify-center border border-indigo-100">
                    <Users className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase">Total Count (Persons Entered)</p>
                    <p className="text-2xl font-bold text-slate-900 mt-0.5">{data.summary.totalPersons} persons</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {reportType === "notifications" && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 bg-indigo-50 text-indigo-600 border rounded flex items-center justify-center">
                    <ClipboardList className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-semibold">Total Dispatch Attempts</p>
                    <p className="text-xl font-bold text-slate-900">{data.summary.totalAttempts}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 bg-emerald-50 text-emerald-600 border rounded flex items-center justify-center">
                    <ClipboardList className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-semibold">Successful Dispatches</p>
                    <p className="text-xl font-bold text-emerald-600">{data.summary.totalSent}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 bg-rose-50 text-rose-600 border rounded flex items-center justify-center">
                    <ClipboardList className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-semibold">Failed Dispatches</p>
                    <p className="text-xl font-bold text-rose-600">{data.summary.totalFailed}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Table Data */}
          <Card>
            <CardHeader className="py-4 border-b flex justify-between items-center flex-row">
              <CardTitle className="text-base font-bold text-slate-800">Generated Report Log Entries</CardTitle>
              <span className="text-xs bg-teal-50 text-teal-800 font-semibold px-3 py-1 rounded border border-teal-150">
                Timeframe: {new Date(data.timeframe.start).toLocaleDateString()} to {new Date(data.timeframe.end).toLocaleDateString()}
              </span>
            </CardHeader>
            <CardContent className="p-0">
              {data.data.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-12">No records found within this timeframe.</p>
              ) : (
                <TableWrap>
                  <Table>
                    {reportType === "donations" && (
                      <>
                        <thead>
                          <tr>
                            <Th>Receipt</Th>
                            <Th>Donor</Th>
                            <Th>Date</Th>
                            <Th>Type</Th>
                            <Th>Amount</Th>
                            <Th>PAN Card</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.data.map((row: any) => (
                            <tr key={row.id}>
                              <Td className="font-semibold text-slate-900">{row.receipt}</Td>
                              <Td>{row.donor?.name || "N/A"}</Td>
                              <Td>{row.date}</Td>
                              <Td>{row.type}</Td>
                              <Td className="font-bold text-emerald-600">{formatCurrency(row.amount)}</Td>
                              <Td>{row.donor?.panCard || "-"}</Td>
                            </tr>
                          ))}
                        </tbody>
                      </>
                    )}

                    {reportType === "inventory" && (
                      <>
                        <thead>
                          <tr>
                            <Th>Date</Th>
                            <Th>Item Name</Th>
                            <Th>Category</Th>
                            <Th>Action Event</Th>
                            <Th>Quantity Change</Th>
                            <Th>Logged By</Th>
                            <Th>Voucher Details / Remarks</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.data.map((row: any) => {
                            const isOut = row.quantity < 0;
                            return (
                              <tr key={row.id}>
                                <Td>{row.date}</Td>
                                <Td className="font-semibold text-slate-900">{row.itemName}</Td>
                                <Td>{row.category}</Td>
                                <Td className="font-medium">{row.action}</Td>
                                <Td className={`font-bold ${isOut ? "text-rose-600" : "text-emerald-600"}`}>
                                  {isOut ? "" : "+"}{row.quantity} {row.unit}
                                </Td>
                                <Td className="text-slate-500">{row.user}</Td>
                                <Td className="max-w-[200px] truncate italic text-xs">
                                  {row.remarks || (row.purpose ? `${row.purpose} (${row.approvedBy})` : "-")}
                                </Td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </>
                    )}

                    {reportType === "reminders" && (
                      <>
                        <thead>
                          <tr>
                            <Th>Due Date</Th>
                            <Th>Reminder Title</Th>
                            <Th>Purpose</Th>
                            <Th>Person Responsible</Th>
                            <Th>Priority</Th>
                            <Th>Status</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.data.map((row: any) => (
                            <tr key={row.id}>
                              <Td className="font-semibold">{row.date}</Td>
                              <Td className="font-medium text-slate-900">{row.title}</Td>
                              <Td>{row.purpose || "-"}</Td>
                              <Td>{row.personResponsible}</Td>
                              <Td>
                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  row.priority === "High" ? "bg-rose-50 text-rose-700" : row.priority === "Medium" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700"
                                }`}>
                                  {row.priority}
                                </span>
                              </Td>
                              <Td>
                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  row.status === "Completed" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                                }`}>
                                  {row.status}
                                </span>
                              </Td>
                            </tr>
                          ))}
                        </tbody>
                      </>
                    )}

                    {reportType === "visitors" && (
                      <>
                        <thead>
                          <tr>
                            <Th>Date</Th>
                            <Th>Visitor Name</Th>
                            <Th>Mobile</Th>
                            <Th>Persons</Th>
                            <Th>Time In</Th>
                            <Th>Time Out</Th>
                            <Th>Meet Person</Th>
                            <Th>Purpose</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.data.map((row: any) => (
                            <tr key={row.id}>
                              <Td>{row.date}</Td>
                              <Td className="font-semibold text-slate-900">{row.name}</Td>
                              <Td>{row.mobile}</Td>
                              <Td>{row.persons}</Td>
                              <Td>{row.timeIn}</Td>
                              <Td>{row.timeOut || "Active"}</Td>
                              <Td>{row.meet}</Td>
                              <Td>{row.purpose}</Td>
                            </tr>
                          ))}
                        </tbody>
                      </>
                    )}

                    {reportType === "notifications" && (
                      <>
                        <thead>
                          <tr>
                            <Th>Date & Time</Th>
                            <Th>Reminder Task</Th>
                            <Th>Purpose</Th>
                            <Th>Channel Type</Th>
                            <Th>Recipient</Th>
                            <Th>Status</Th>
                            <Th>Details / Error Message</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.data.map((row: any) => (
                            <tr key={row.id}>
                              <Td className="font-semibold text-slate-900">{row.date} at {row.time}</Td>
                              <Td className="font-semibold text-slate-800">{row.reminderTitle}</Td>
                              <Td>{row.purpose}</Td>
                              <Td className="font-mono text-xs">{row.notificationType}</Td>
                              <Td>{row.recipient}</Td>
                              <Td>
                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  row.status === "Sent" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                                }`}>
                                  {row.status}
                                </span>
                              </Td>
                              <Td className="text-xs italic text-slate-500 max-w-[200px] truncate">{row.responseMessage}</Td>
                            </tr>
                          ))}
                        </tbody>
                      </>
                    )}
                  </Table>
                </TableWrap>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="text-center py-12 text-slate-500 font-medium">Click "Generate Report" to pull data.</div>
      )}
    </div>
  );
}
