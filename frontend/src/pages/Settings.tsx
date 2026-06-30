import { useState, useEffect } from "react";
import { PageHeader } from "../components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Field, Input, NativeSelect } from "../components/ui/form";
import { Button } from "../components/ui/button";
import { apiRequest } from "../lib/api";
import { Mail, MessageSquare, Bell, Save, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export function Settings() {
  const [prefs, setPrefs] = useState({
    emailNotificationsEnabled: true,
    whatsappNotificationsEnabled: true,
    inAppNotificationsEnabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    async function loadPreferences() {
      try {
        const user = await apiRequest("/api/auth/me");
        setPrefs({
          emailNotificationsEnabled: user.emailNotificationsEnabled ?? true,
          whatsappNotificationsEnabled: user.whatsappNotificationsEnabled ?? true,
          inAppNotificationsEnabled: user.inAppNotificationsEnabled ?? true,
        });
      } catch (err) {
        console.error("Failed to load user preferences:", err);
      } finally {
        setLoading(false);
      }
    }
    loadPreferences();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await apiRequest("/api/auth/me/preferences", {
        method: "PUT",
        body: JSON.stringify(prefs),
      });
      setMessage({ type: "success", text: "Notification preferences updated successfully!" });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to update preferences." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Settings" 
        description="Manage organization details and customize your personal notification delivery channels." 
      />

      <div className="grid gap-6 md:grid-cols-2">
        {/* Organization Profile Card */}
        <Card>
          <CardHeader>
            <CardTitle>Organization Profile</CardTitle>
            <CardDescription>Configure public facing details for Aashray Care Home.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Organization Name">
              <Input defaultValue="Aashray Care Home" />
            </Field>
            <Field label="Contact Email">
              <Input defaultValue="contact@aashraycare.org" />
            </Field>
            <Field label="Phone">
              <Input defaultValue="+91 93146 10141" />
            </Field>
            <Field label="Default Theme">
              <NativeSelect>
                <option>Teal, White, and Orange</option>
              </NativeSelect>
            </Field>
            <div className="pt-4 flex justify-end">
              <Button type="button" variant="outline" className="cursor-not-allowed" disabled>
                Save Profile
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Personal Notification Preferences Card */}
        <Card>
          <CardHeader>
            <CardTitle>Notification Preferences</CardTitle>
            <CardDescription>Choose how you want the system to notify you of due reminders.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-aashray" />
                <span className="ml-2 text-sm">Loading preferences...</span>
              </div>
            ) : (
              <>
                {message && (
                  <div className={`p-3 rounded-md flex items-start space-x-2.5 text-sm ${
                    message.type === "success" 
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-100" 
                      : "bg-rose-50 text-rose-800 border border-rose-100"
                  }`}>
                    {message.type === "success" ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4.5 w-4.5 text-rose-600 mt-0.5 shrink-0" />
                    )}
                    <span>{message.text}</span>
                  </div>
                )}

                <div className="space-y-3">
                  <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition">
                    <input
                      type="checkbox"
                      className="h-4.5 w-4.5 rounded border-slate-300 text-aashray focus:ring-aashray mt-1 accent-aashray"
                      checked={prefs.inAppNotificationsEnabled}
                      onChange={(e) => setPrefs({ ...prefs, inAppNotificationsEnabled: e.target.checked })}
                    />
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                        <Bell className="h-4 w-4 text-aashray" />
                        In-App Alerts
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">Show notifications in the top bell popover on this panel.</p>
                    </div>
                  </label>

                  <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition">
                    <input
                      type="checkbox"
                      className="h-4.5 w-4.5 rounded border-slate-300 text-aashray focus:ring-aashray mt-1 accent-aashray"
                      checked={prefs.emailNotificationsEnabled}
                      onChange={(e) => setPrefs({ ...prefs, emailNotificationsEnabled: e.target.checked })}
                    />
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                        <Mail className="h-4 w-4 text-aashray" />
                        Email Messages
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">Receive reminders through your registered email address.</p>
                    </div>
                  </label>

                  <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition">
                    <input
                      type="checkbox"
                      className="h-4.5 w-4.5 rounded border-slate-300 text-aashray focus:ring-aashray mt-1 accent-aashray"
                      checked={prefs.whatsappNotificationsEnabled}
                      onChange={(e) => setPrefs({ ...prefs, whatsappNotificationsEnabled: e.target.checked })}
                    />
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                        <MessageSquare className="h-4 w-4 text-aashray" />
                        WhatsApp Alerts
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">Receive simulated WhatsApp messages on your mobile number.</p>
                    </div>
                  </label>

                </div>

                <div className="pt-2 flex justify-end">
                  <Button 
                    type="button" 
                    variant="primary" 
                    className="flex items-center gap-2 bg-aashray hover:bg-aashray-700" 
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Save Preferences
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
