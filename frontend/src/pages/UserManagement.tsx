import { useState, useEffect, type FormEvent } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Field, Input, NativeSelect } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { apiRequest } from "../lib/api";
import { Edit, Plus, Trash2, ShieldAlert } from "lucide-react";

interface UserRecord {
  id: string;
  username: string;
  name: string;
  role: "ADMIN" | "STAFF";
  createdAt: string;
}

export function UserManagement() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  // Form states
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"ADMIN" | "STAFF">("STAFF");
  const [dialogOpen, setDialogOpen] = useState(false);

  async function fetchUsers() {
    setLoading(true);
    try {
      const data = await apiRequest<UserRecord[]>("/api/auth/users");
      setUsers(data);
    } catch (err: any) {
      setError(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (isEdit) {
        await apiRequest(`/api/auth/users/${editId}`, {
          method: "PUT",
          body: JSON.stringify({
            name,
            role,
            ...(password ? { password } : {}),
          }),
        });
        setSuccess("User updated successfully");
      } else {
        await apiRequest("/api/auth/users", {
          method: "POST",
          body: JSON.stringify({
            username,
            password,
            name,
            role,
          }),
        });
        setSuccess("User created successfully");
      }

      setDialogOpen(false);
      resetForm();
      fetchUsers();
    } catch (err: any) {
      setError(err.message || "Failed to save user");
    }
  }

  async function handleDelete(id: string, name: string) {
    if (confirm(`Are you sure you want to delete user ${name}?`)) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/auth/users/${id}`, {
          method: "DELETE",
        });
        setSuccess("User deleted successfully");
        fetchUsers();
      } catch (err: any) {
        setError(err.message || "Failed to delete user");
      }
    }
  }

  function handleEditClick(user: UserRecord) {
    setIsEdit(true);
    setEditId(user.id);
    setUsername(user.username);
    setName(user.name);
    setRole(user.role);
    setPassword("");
    setDialogOpen(true);
  }

  function resetForm() {
    setIsEdit(false);
    setEditId("");
    setUsername("");
    setPassword("");
    setName("");
    setRole("STAFF");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Create and manage logins for Admin and Care Staff members."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="h-4 w-4" />Add User</Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit User" : "Add User"}>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Field label="Username">
                  <Input
                    name="username"
                    required
                    disabled={isEdit}
                    placeholder="e.g. janesmith"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </Field>
                <Field label="Full Name">
                  <Input
                    name="name"
                    required
                    placeholder="e.g. Jane Smith"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                <Field label={isEdit ? "Password (leave blank to keep unchanged)" : "Password"}>
                  <Input
                    name="password"
                    type="password"
                    required={!isEdit}
                    placeholder="Min 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
                <Field label="Role">
                  <NativeSelect
                    value={role}
                    onChange={(e) => setRole(e.target.value as "ADMIN" | "STAFF")}
                  >
                    <option value="STAFF">Staff (Limited Access)</option>
                    <option value="ADMIN">Admin (Full Access)</option>
                  </NativeSelect>
                </Field>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save User</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && (
        <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium">
          {success}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>System Accounts</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-6 text-slate-500">Loading accounts...</div>
          ) : users.length === 0 ? (
            <div className="text-center py-6 text-slate-500">No users found.</div>
          ) : (
            <TableWrap>
              <Table>
                <thead>
                  <tr>
                    <Th>Username</Th>
                    <Th>Full Name</Th>
                    <Th>Role</Th>
                    <Th>Created On</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <Td className="font-semibold text-slate-900">{u.username}</Td>
                      <Td>{u.name}</Td>
                      <Td>
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.role === "ADMIN" ? "bg-purple-50 text-purple-700" : "bg-blue-50 text-blue-700"
                        }`}>
                          {u.role}
                        </span>
                      </Td>
                      <Td>{new Date(u.createdAt).toLocaleDateString()}</Td>
                      <Td>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEditClick(u)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          {u.username !== "admin" ? (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(u.id, u.name)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button variant="ghost" size="icon" disabled className="text-slate-300">
                              <ShieldAlert className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </Td>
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
