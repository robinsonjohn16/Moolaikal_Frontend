import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import * as adminApi from '@/services/adminApi';
import FormBuilderCanvas from '@/components/FormBuilderCanvas';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/date-picker';
import { Users, FileText, ArrowLeft, Plus, LayoutGrid, Check, X, Building2, Loader2, MapPin, Clock, Edit3, FolderOpen, Trash2, Eye, ShieldCheck, Search, AlertCircle } from 'lucide-react';

const ROLES = [
  { value: 'employee', label: 'Employee' },
  { value: 'manager', label: 'Manager' },
  { value: 'hr', label: 'HR' },
  { value: 'admin', label: 'Admin' },
];

export default function OrganizationDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const [org, setOrg] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersPagination, setUsersPagination] = useState({ page: 1, limit: 20 });
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditPagination, setAuditPagination] = useState({ page: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [addUserForm, setAddUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    gender: 'Male',
    dateOfBirth: '',
    designation: '',
    reportingManagerId: '',
    joiningDate: '',
  });

  const [editUserOpen, setEditUserOpen] = useState(false);
  const [editUserForm, setEditUserForm] = useState(null);
  const [editUserSaving, setEditUserSaving] = useState(false);
  const [editUserError, setEditUserError] = useState('');
  const [addUserSubmitting, setAddUserSubmitting] = useState(false);
  const [addUserError, setAddUserError] = useState('');
  const [formCategories, setFormCategories] = useState([]);
  const [fieldRequests, setFieldRequests] = useState([]);
  const [formBuilderLoading, setFormBuilderLoading] = useState(false);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [activeTab, setActiveTab] = useState('users');
  const [editOrgForm, setEditOrgForm] = useState({
    name: '',
    status: 'active',
    auditEnabled: false,
    manageUser: false,
    globalConfig: {
      geofence: { lat: 0, lng: 0, radius: 100 },
      shift: { startTime: '09:00', endTime: '18:00', workingDays: [1, 2, 3, 4, 5] },
    },
  });
  const [editOrgSaving, setEditOrgSaving] = useState(false);
  const [editOrgError, setEditOrgError] = useState('');
  const [editOrgSuccess, setEditOrgSuccess] = useState(false);
  const [formBuilderMode, setFormBuilderMode] = useState('list');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    if (!id || !token) return;
    setLoading(true);
    setError('');
    adminApi
      .getOrganization(id)
      .then((data) => {
        const o = data?.organization ?? data?.data?.organization ?? null;
        setOrg(o);
        if (o) {
          setEditOrgForm({
            name: o.name ?? '',
            status: o.status ?? 'active',
            auditEnabled: !!o.auditEnabled,
            manageUser: !!o.manageUser,
            globalConfig: {
              geofence: {
                lat: o.globalConfig?.geofence?.lat ?? 0,
                lng: o.globalConfig?.geofence?.lng ?? 0,
                radius: o.globalConfig?.geofence?.radius ?? 100,
              },
              shift: {
                startTime: o.globalConfig?.shift?.startTime ?? '09:00',
                endTime: o.globalConfig?.shift?.endTime ?? '18:00',
                workingDays: o.globalConfig?.shift?.workingDays ?? [1, 2, 3, 4, 5],
              },
            },
          });
        }
      })
      .catch((err) => {
        setError(err?.message || 'Failed to load organization.');
        setOrg(null);
      })
      .finally(() => setLoading(false));
  }, [id, token]);

  const fetchUsers = useCallback(() => {
    if (!id || !token) return;
    const params = { organizationId: id, page: usersPagination.page, limit: usersPagination.limit };
    if (userSearch.trim()) params.search = userSearch.trim();
    if (userRoleFilter !== 'all') params.role = userRoleFilter;
    if (userStatusFilter !== 'all') params.isActive = userStatusFilter === 'active';
    adminApi
      .getUsers(params)
      .then((data) => {
        setUsers(data?.users ?? []);
        setUsersPagination((prev) => ({ ...prev, ...(data?.pagination ?? {}), total: data?.pagination?.total ?? 0, pages: data?.pagination?.pages ?? 1 }));
      })
      .catch(() => setUsers([]));
  }, [id, token, usersPagination.page, usersPagination.limit, userSearch, userRoleFilter, userStatusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const fetchDepartments = useCallback(() => {
    if (!id || !token) return;
    adminApi.getDepartments({ organizationId: id, isActive: true }).then((d) => setDepartments(d?.departments ?? [])).catch(() => setDepartments([]));
  }, [id, token]);

  useEffect(() => {
    if (activeTab === 'users' && id && token) fetchDepartments();
  }, [activeTab, id, token, fetchDepartments]);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setAddUserError('');
    if (!addUserForm.name.trim() || !addUserForm.email.trim() || !addUserForm.password || !addUserForm.gender || !addUserForm.dateOfBirth) {
      setAddUserError('Name, Email, Password, Gender and DOB are required.');
      return;
    }
    setAddUserSubmitting(true);
    try {
      const payload = {
        name: addUserForm.name.trim(),
        email: addUserForm.email.trim(),
        password: addUserForm.password,
        role: addUserForm.role,
        gender: addUserForm.gender,
        dateOfBirth: addUserForm.dateOfBirth,
        organizationId: id,
      };
      if (addUserForm.designation.trim()) payload.designation = addUserForm.designation.trim();
      if (addUserForm.reportingManagerId) payload.reportingManagerId = addUserForm.reportingManagerId;
      if (addUserForm.joiningDate) payload.joiningDate = addUserForm.joiningDate;
      await adminApi.createUser(payload);
      setAddUserForm({ name: '', email: '', password: '', role: 'employee', gender: 'Male', dateOfBirth: '', designation: '', reportingManagerId: '', joiningDate: '' });
      setAddUserOpen(false);
      fetchUsers();
    } catch (err) {
      setAddUserError(err?.response?.data?.message || err?.message || 'Failed to create user.');
    } finally {
      setAddUserSubmitting(false);
    }
  };

  useEffect(() => {
    if (!id || !token) return;
    adminApi
      .getAuditLogs({ organizationId: id, page: auditPagination.page, limit: auditPagination.limit })
      .then((data) => {
        setAuditLogs(data?.logs ?? []);
        setAuditPagination((prev) => ({ ...prev, ...data?.pagination }));
      })
      .catch(() => setAuditLogs([]));
  }, [id, token, auditPagination.page, auditPagination.limit]);

  const fetchFormBuilder = useCallback(() => {
    if (!id || !token) return;
    setFormBuilderLoading(true);
    Promise.all([
      adminApi.getFormCategories({ organizationId: id, status: 'active' }),
      adminApi.getFieldRequests({ organizationId: id }),
    ])
      .then(([catRes, reqRes]) => {
        setFormCategories(catRes?.categories ?? []);
        setFieldRequests(reqRes?.requests ?? []);
      })
      .catch(() => {
        setFormCategories([]);
        setFieldRequests([]);
      })
      .finally(() => setFormBuilderLoading(false));
  }, [id, token]);

  const handleSaveCategory = async (payload) => {
    await adminApi.createFormCategory({ organizationId: id, ...payload });
    setShowCreateCategory(false);
    fetchFormBuilder();
  };

  const handleApproveFieldRequest = async (requestId) => {
    try {
      await adminApi.approveFieldRequest(requestId);
      fetchFormBuilder();
    } catch (_) { }
  };

  const handleRejectFieldRequest = async (requestId) => {
    try {
      await adminApi.rejectFieldRequest(requestId, { adminComment: 'Rejected by admin' });
      fetchFormBuilder();
    } catch (_) { }
  };

  const handleSaveOrganization = async (e) => {
    e.preventDefault();
    setEditOrgError('');
    setEditOrgSuccess(false);
    setEditOrgSaving(true);
    try {
      await adminApi.updateOrganization(id, {
        name: editOrgForm.name.trim(),
        status: editOrgForm.status,
        auditEnabled: editOrgForm.auditEnabled,
        manageUser: editOrgForm.manageUser,
        globalConfig: editOrgForm.globalConfig,
      });
      setOrg((prev) => (prev ? { ...prev, ...editOrgForm } : null));
      setEditOrgSuccess(true);
    } catch (err) {
      setEditOrgError(err?.response?.data?.message ?? err?.message ?? 'Failed to update organization.');
    } finally {
      setEditOrgSaving(false);
    }
  };

  const handleEditUserClick = (u) => {
    setEditUserForm({
      _id: u._id,
      name: u.name || '',
      email: u.email || '',
      role: u.role || 'employee',
      gender: u.gender || 'Male',
      dateOfBirth: u.dateOfBirth ? new Date(u.dateOfBirth).toISOString().split('T')[0] : '',
      designation: u.designation || '',
      employeeId: u.employeeId || '',
      phoneNumber: u.phoneNumber || '',
      departmentId: u.departmentId?._id || u.departmentId || '',
      employmentType: u.employmentType || 'Full-time',
      location: u.location || '',
      bloodGroup: u.bloodGroup || '',
      currentAddress: u.currentAddress || '',
      permanentAddress: u.permanentAddress || '',
      joiningDate: u.joiningDate ? new Date(u.joiningDate).toISOString().split('T')[0] : '',
      reportingManagerId: u.reportingManagerId?._id || u.reportingManagerId || '',
      isActive: u.isActive !== false,
      canViewAudit: !!u.canViewAudit,
      basicSalary: u.basicSalary != null && u.basicSalary !== '' ? String(u.basicSalary) : ''
    });
    setEditUserError('');
    setEditUserOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setEditUserError('');
    setEditUserSaving(true);
    try {
      await adminApi.updateUser(editUserForm._id, {
        name: editUserForm.name.trim(),
        email: editUserForm.email.trim(),
        role: editUserForm.role,
        gender: editUserForm.gender,
        dateOfBirth: editUserForm.dateOfBirth,
        designation: (editUserForm.designation || '').trim() || undefined,
        employeeId: (editUserForm.employeeId || '').trim() || undefined,
        phoneNumber: (editUserForm.phoneNumber || '').trim() || undefined,
        departmentId: editUserForm.departmentId || null,
        employmentType: editUserForm.employmentType,
        location: (editUserForm.location || '').trim() || undefined,
        bloodGroup: (editUserForm.bloodGroup || '').trim() || undefined,
        currentAddress: (editUserForm.currentAddress || '').trim() || undefined,
        permanentAddress: (editUserForm.permanentAddress || '').trim() || undefined,
        joiningDate: editUserForm.joiningDate || undefined,
        reportingManagerId: editUserForm.reportingManagerId || null,
        isActive: editUserForm.isActive,
        canViewAudit: editUserForm.canViewAudit,
        basicSalary: editUserForm.basicSalary !== '' && editUserForm.basicSalary != null ? Number(editUserForm.basicSalary) : 0,
      });
      setEditUserOpen(false);
      fetchUsers();
    } catch (err) {
      setEditUserError(err?.response?.data?.message ?? err?.message ?? 'Failed to update user.');
    } finally {
      setEditUserSaving(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await adminApi.deleteUser(userId);
      fetchUsers();
    } catch (err) {
      alert(err?.message || 'Failed to delete user.');
    }
  };

  useEffect(() => {
    if (activeTab === 'form-builder' && id && token) fetchFormBuilder();
  }, [activeTab, id, token]);

  if (loading && !org) {
    return (
      <div className="space-y-6">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }
  if (error || !org) {
    return (
      <div className="space-y-6">
        <p className="text-muted-foreground">{error || 'Organization not found.'}</p>
        <Link
          to="/admin/organizations"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background px-4 py-2 hover:bg-accent"
        >
          Back to Organizations
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/admin/organizations">
            <ArrowLeft size={20} />
          </Link>
        </Button>
        <div>
          <h1 className="text-4xl font-bold text-foreground">{org.name}</h1>
          <p className="text-muted-foreground mt-1">
            {org.subdomain} · {org.userCount ?? 0} users
          </p>
        </div>
        <span
          className={`ml-auto px-3 py-1 rounded text-sm font-medium ${org.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
            }`}
        >
          {org.status}
        </span>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full max-w-3xl grid-cols-4">
          <TabsTrigger value="details" className="flex items-center gap-2">
            <Building2 size={18} /> Organization
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users size={18} /> User Management
          </TabsTrigger>
          <TabsTrigger value="form-builder" className="flex items-center gap-2">
            <LayoutGrid size={18} /> Form Builder
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center gap-2">
            <FileText size={18} /> Audit Log
          </TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-6">
          <Card className="rounded-lg border">
            <div className="p-4 border-b border-border">
              <h2 className="text-lg font-bold text-foreground">Organization details</h2>
              <p className="text-sm text-muted-foreground mt-1">Edit name, status, permissions, and global configuration for this organization.</p>
            </div>
            <form onSubmit={handleSaveOrganization} className="p-6 space-y-6">
              {editOrgError && (
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  {editOrgError}
                </div>
              )}
              {editOrgSuccess && (
                <div className="p-3 rounded-lg bg-green-500/10 text-green-700 dark:text-green-400 text-sm">
                  Organization updated successfully.
                </div>
              )}

              {/* Basic Info Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="org-name">Name</Label>
                  <Input
                    id="org-name"
                    value={editOrgForm.name}
                    onChange={(e) => setEditOrgForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Organization name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Subdomain</Label>
                  <Input value={org?.subdomain ?? ''} readOnly disabled className="bg-muted" />
                  <p className="text-xs text-muted-foreground">Subdomain cannot be changed.</p>
                </div>
                <div className="space-y-2">
                  <Label>Subdomain Number</Label>
                  <Input value={org?.subdomainNumber ?? ''} readOnly disabled className="bg-muted" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-status">Status</Label>
                  <Select
                    value={editOrgForm.status}
                    onValueChange={(v) => setEditOrgForm((f) => ({ ...f, status: v }))}
                  >
                    <SelectTrigger id="org-status" className="w-full">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Audit permission — Platform Admin: enable audit for this org */}
              <div className="border-t border-border pt-6">
                <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-muted/30">
                  <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-foreground mb-1">Audit permission</h3>
                    <p className="text-xs text-muted-foreground mb-3">
                      When enabled, audit logs are recorded for this organization. Tenant HR/Admin can then grant individual users permission to view the Audit Log (User Management → Edit user → “Can view audit log”).
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="org-audit"
                        checked={editOrgForm.auditEnabled}
                        onChange={(e) => setEditOrgForm((f) => ({ ...f, auditEnabled: e.target.checked }))}
                        className="rounded border-input h-4 w-4 accent-primary"
                      />
                      <Label htmlFor="org-audit" className="cursor-pointer font-medium">Enable audit for this organization</Label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Other permissions */}
              <div className="border-t border-border pt-6">
                <h3 className="text-sm font-semibold text-foreground mb-4">Other permissions</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="org-manage-user"
                      checked={editOrgForm.manageUser}
                      onChange={(e) => setEditOrgForm((f) => ({ ...f, manageUser: e.target.checked }))}
                      className="rounded border-input h-4 w-4"
                    />
                    <Label htmlFor="org-manage-user" className="cursor-pointer">Allow HR/Manager/Admin to create users</Label>
                  </div>
                </div>
              </div>

              {/* Geofence Section */}
              <div className="border-t border-border pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin size={18} className="text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Geofence Settings (Default)</h3>
                </div>
                <p className="text-xs text-muted-foreground mb-4">Default geofence location for attendance. Users can have individual overrides.</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="geo-lat">Latitude</Label>
                    <Input
                      id="geo-lat"
                      type="number"
                      step="any"
                      value={editOrgForm.globalConfig?.geofence?.lat ?? 0}
                      onChange={(e) => setEditOrgForm((f) => ({
                        ...f,
                        globalConfig: {
                          ...f.globalConfig,
                          geofence: { ...f.globalConfig?.geofence, lat: parseFloat(e.target.value) || 0 }
                        }
                      }))}
                      placeholder="0.0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="geo-lng">Longitude</Label>
                    <Input
                      id="geo-lng"
                      type="number"
                      step="any"
                      value={editOrgForm.globalConfig?.geofence?.lng ?? 0}
                      onChange={(e) => setEditOrgForm((f) => ({
                        ...f,
                        globalConfig: {
                          ...f.globalConfig,
                          geofence: { ...f.globalConfig?.geofence, lng: parseFloat(e.target.value) || 0 }
                        }
                      }))}
                      placeholder="0.0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="geo-radius">Radius (meters)</Label>
                    <Input
                      id="geo-radius"
                      type="number"
                      value={editOrgForm.globalConfig?.geofence?.radius ?? 100}
                      onChange={(e) => setEditOrgForm((f) => ({
                        ...f,
                        globalConfig: {
                          ...f.globalConfig,
                          geofence: { ...f.globalConfig?.geofence, radius: parseInt(e.target.value) || 100 }
                        }
                      }))}
                      placeholder="100"
                    />
                  </div>
                </div>
              </div>

              {/* Shift Settings Section */}
              <div className="border-t border-border pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <Clock size={18} className="text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Shift Settings (Default)</h3>
                </div>
                <p className="text-xs text-muted-foreground mb-4">Default shift timing for the organization. Users can have individual overrides.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="space-y-2">
                    <Label htmlFor="shift-start">Shift Start Time</Label>
                    <Input
                      id="shift-start"
                      type="time"
                      value={editOrgForm.globalConfig?.shift?.startTime ?? '09:00'}
                      onChange={(e) => setEditOrgForm((f) => ({
                        ...f,
                        globalConfig: {
                          ...f.globalConfig,
                          shift: { ...f.globalConfig?.shift, startTime: e.target.value }
                        }
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shift-end">Shift End Time</Label>
                    <Input
                      id="shift-end"
                      type="time"
                      value={editOrgForm.globalConfig?.shift?.endTime ?? '18:00'}
                      onChange={(e) => setEditOrgForm((f) => ({
                        ...f,
                        globalConfig: {
                          ...f.globalConfig,
                          shift: { ...f.globalConfig?.shift, endTime: e.target.value }
                        }
                      }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Working Days</Label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: 0, label: 'Sun' },
                      { value: 1, label: 'Mon' },
                      { value: 2, label: 'Tue' },
                      { value: 3, label: 'Wed' },
                      { value: 4, label: 'Thu' },
                      { value: 5, label: 'Fri' },
                      { value: 6, label: 'Sat' },
                    ].map((day) => {
                      const isSelected = (editOrgForm.globalConfig?.shift?.workingDays ?? [1, 2, 3, 4, 5]).includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => {
                            const currentDays = editOrgForm.globalConfig?.shift?.workingDays ?? [1, 2, 3, 4, 5];
                            const newDays = isSelected
                              ? currentDays.filter((d) => d !== day.value)
                              : [...currentDays, day.value].sort((a, b) => a - b);
                            setEditOrgForm((f) => ({
                              ...f,
                              globalConfig: {
                                ...f.globalConfig,
                                shift: { ...f.globalConfig?.shift, workingDays: newDays }
                              }
                            }));
                          }}
                          className={`px-3 py-1.5 rounded-md text-sm font-medium border transition-colors ${isSelected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background text-muted-foreground border-input hover:border-primary/50'
                            }`}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="border-t border-border pt-6">
                <Button type="submit" disabled={editOrgSaving}>
                  {editOrgSaving ? <><Loader2 size={16} className="animate-spin mr-2" /> Saving...</> : 'Save changes'}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>
        <TabsContent value="users" className="mt-6">
          <Card>
            <div className="p-4 border-b border-border space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-foreground">User Management</h2>
                <Popover open={addUserOpen} onOpenChange={setAddUserOpen}>
                <PopoverTrigger asChild>
                  <Button size="sm" type="button" className="flex items-center gap-2">
                    <Plus size={16} /> Add User
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[360px] p-0" align="end" sideOffset={8}>
                  <PopoverHeader className="p-4 pb-2">
                    <PopoverTitle>Add user to {org?.name}</PopoverTitle>
                  </PopoverHeader>
                  <form onSubmit={handleAddUser} className="p-4 pt-2 space-y-4">
                    {addUserError && (
                      <div className="p-2 rounded-md bg-destructive/10 text-destructive text-sm">
                        {addUserError}
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="add-user-name">Full Name</Label>
                      <Input
                        id="add-user-name"
                        type="text"
                        placeholder="John Doe"
                        value={addUserForm.name}
                        onChange={(e) => setAddUserForm((f) => ({ ...f, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="add-user-email">Email</Label>
                      <Input
                        id="add-user-email"
                        type="email"
                        placeholder="user@company.com"
                        value={addUserForm.email}
                        onChange={(e) => setAddUserForm((f) => ({ ...f, email: e.target.value }))}
                        required
                        autoComplete="email"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="add-user-gender">Gender</Label>
                        <Select
                          value={addUserForm.gender}
                          onValueChange={(v) => setAddUserForm((f) => ({ ...f, gender: v }))}
                        >
                          <SelectTrigger id="add-user-gender" className="w-full">
                            <SelectValue placeholder="Gender" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="add-user-dob">Date of Birth</Label>
                        <DatePicker
                          id="add-user-dob"
                          value={addUserForm.dateOfBirth}
                          onChange={(v) => setAddUserForm((f) => ({ ...f, dateOfBirth: v }))}
                          placeholder="Pick date of birth"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="add-user-password">Password</Label>
                      <Input
                        id="add-user-password"
                        type="password"
                        placeholder="••••••••"
                        value={addUserForm.password}
                        onChange={(e) => setAddUserForm((f) => ({ ...f, password: e.target.value }))}
                        required
                        autoComplete="new-password"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="add-user-role">Role</Label>
                      <Select
                        value={addUserForm.role}
                        onValueChange={(v) => setAddUserForm((f) => ({ ...f, role: v }))}
                      >
                        <SelectTrigger id="add-user-role" className="w-full">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.map((r) => (
                            <SelectItem key={r.value} value={r.value}>
                              {r.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="add-user-designation">Designation (optional)</Label>
                      <Input
                        id="add-user-designation"
                        type="text"
                        placeholder="e.g. Software Engineer"
                        value={addUserForm.designation}
                        onChange={(e) => setAddUserForm((f) => ({ ...f, designation: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="add-user-manager">Reporting manager (optional)</Label>
                      <Select
                        value={addUserForm.reportingManagerId || '_none'}
                        onValueChange={(v) => setAddUserForm((f) => ({ ...f, reportingManagerId: v === '_none' ? '' : v }))}
                      >
                        <SelectTrigger id="add-user-manager" className="w-full">
                          <SelectValue placeholder="None" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="_none">None</SelectItem>
                          {users.map((u) => (
                            <SelectItem key={u._id} value={u._id}>
                              {u.email} {u.designation ? `(${u.designation})` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="add-user-joining">Joining date (optional)</Label>
                      <DatePicker
                        id="add-user-joining"
                        value={addUserForm.joiningDate}
                        onChange={(v) => setAddUserForm((f) => ({ ...f, joiningDate: v }))}
                        placeholder="Pick joining date"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button type="submit" size="sm" disabled={addUserSubmitting}>
                        {addUserSubmitting ? 'Creating...' : 'Create user'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setAddUserOpen(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </PopoverContent>
              </Popover>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by email or designation..."
                    value={userSearch}
                    onChange={(e) => { setUserSearch(e.target.value); setUsersPagination((p) => ({ ...p, page: 1 })); }}
                    className="pl-9"
                  />
                </div>
                <Select value={userRoleFilter} onValueChange={(v) => { setUserRoleFilter(v); setUsersPagination((p) => ({ ...p, page: 1 })); }}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All roles</SelectItem>
                    {ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={userStatusFilter} onValueChange={(v) => { setUserStatusFilter(v); setUsersPagination((p) => ({ ...p, page: 1 })); }}>
                  <SelectTrigger className="w-[130px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <div className="text-sm text-muted-foreground">
                  {usersPagination.total != null ? `${usersPagination.total} user${usersPagination.total !== 1 ? 's' : ''}` : ''}
                </div>
              </div>
              {usersPagination.pages > 1 && (
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={usersPagination.page <= 1} onClick={() => setUsersPagination((p) => ({ ...p, page: p.page - 1 }))}>Previous</Button>
                  <span className="text-sm text-muted-foreground">Page {usersPagination.page} of {usersPagination.pages}</span>
                  <Button variant="outline" size="sm" disabled={usersPagination.page >= usersPagination.pages} onClick={() => setUsersPagination((p) => ({ ...p, page: p.page + 1 }))}>Next</Button>
                </div>
              )}
            </div>

              <Dialog open={editUserOpen} onOpenChange={setEditUserOpen}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Edit User</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSaveUser} className="space-y-5 pt-2">
                    {editUserError && (
                      <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm flex items-center gap-2">
                        <AlertCircle size={16} /> {editUserError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Full Name</Label>
                        <Input value={editUserForm?.name || ''} onChange={(e) => setEditUserForm(f => ({ ...f, name: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <Input type="email" value={editUserForm?.email || ''} onChange={(e) => setEditUserForm(f => ({ ...f, email: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label>Employee ID</Label>
                        <Input value={editUserForm?.employeeId || ''} onChange={(e) => setEditUserForm(f => ({ ...f, employeeId: e.target.value }))} />
                      </div>
                      <div className="space-y-2">
                        <Label>Phone</Label>
                        <Input value={editUserForm?.phoneNumber || ''} onChange={(e) => setEditUserForm(f => ({ ...f, phoneNumber: e.target.value }))} />
                      </div>
                      <div className="space-y-2">
                        <Label>Gender</Label>
                        <Select value={editUserForm?.gender || 'Male'} onValueChange={(v) => setEditUserForm(f => ({ ...f, gender: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Date of Birth</Label>
                        <DatePicker
                          value={editUserForm?.dateOfBirth ? (typeof editUserForm.dateOfBirth === 'string' && editUserForm.dateOfBirth.length >= 10 ? editUserForm.dateOfBirth.slice(0, 10) : editUserForm.dateOfBirth) : ''}
                          onChange={(v) => setEditUserForm(f => ({ ...f, dateOfBirth: v }))}
                          placeholder="Pick date of birth"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Role</Label>
                        <Select value={editUserForm?.role || 'employee'} onValueChange={(v) => setEditUserForm(f => ({ ...f, role: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Reporting Manager</Label>
                        <Select value={editUserForm?.reportingManagerId || '_none'} onValueChange={(v) => setEditUserForm(f => ({ ...f, reportingManagerId: v === '_none' ? '' : v }))}>
                          <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="_none">None</SelectItem>
                            {users.filter((u) => u._id !== editUserForm?._id).map((u) => (
                              <SelectItem key={u._id} value={u._id}>{u.name || u.email} {u.designation ? `(${u.designation})` : ''}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Department</Label>
                        <Select value={editUserForm?.departmentId || '_none'} onValueChange={(v) => setEditUserForm(f => ({ ...f, departmentId: v === '_none' ? '' : v }))}>
                          <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="_none">None</SelectItem>
                            {departments.map((d) => (
                              <SelectItem key={d._id} value={d._id}>{d.name} {d.code ? `(${d.code})` : ''}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Designation</Label>
                        <Input value={editUserForm?.designation || ''} onChange={(e) => setEditUserForm(f => ({ ...f, designation: e.target.value }))} />
                      </div>
                      <div className="space-y-2">
                        <Label>Employment Type</Label>
                        <Select value={editUserForm?.employmentType || 'Full-time'} onValueChange={(v) => setEditUserForm(f => ({ ...f, employmentType: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Full-time">Full-time</SelectItem>
                            <SelectItem value="Part-time">Part-time</SelectItem>
                            <SelectItem value="Contract">Contract</SelectItem>
                            <SelectItem value="Intern">Intern</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Joining Date</Label>
                        <DatePicker
                          value={editUserForm?.joiningDate ? (typeof editUserForm.joiningDate === 'string' && editUserForm.joiningDate.length >= 10 ? editUserForm.joiningDate.slice(0, 10) : editUserForm.joiningDate) : ''}
                          onChange={(v) => setEditUserForm(f => ({ ...f, joiningDate: v }))}
                          placeholder="Pick joining date"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Location</Label>
                        <Input value={editUserForm?.location || ''} onChange={(e) => setEditUserForm(f => ({ ...f, location: e.target.value }))} />
                      </div>
                      <div className="space-y-2">
                        <Label>Blood Group</Label>
                        <Input value={editUserForm?.bloodGroup || ''} onChange={(e) => setEditUserForm(f => ({ ...f, bloodGroup: e.target.value }))} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Current Address</Label>
                      <Input value={editUserForm?.currentAddress || ''} onChange={(e) => setEditUserForm(f => ({ ...f, currentAddress: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Permanent Address</Label>
                      <Input value={editUserForm?.permanentAddress || ''} onChange={(e) => setEditUserForm(f => ({ ...f, permanentAddress: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Basic Salary (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        value={editUserForm?.basicSalary ?? ''}
                        onChange={(e) => setEditUserForm(f => ({ ...f, basicSalary: e.target.value }))}
                        placeholder="e.g. 50000"
                      />
                      <p className="text-xs text-muted-foreground">Monthly basic. Used as default when generating payslips.</p>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
                      <input
                        type="checkbox"
                        id="user-active"
                        checked={editUserForm?.isActive !== false}
                        onChange={(e) => setEditUserForm(f => ({ ...f, isActive: e.target.checked }))}
                        className="h-4 w-4 accent-primary"
                      />
                      <Label htmlFor="user-active" className="cursor-pointer font-medium">Account active</Label>
                    </div>
                    {editOrgForm.auditEnabled && (
                      <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg border border-border">
                        <input
                          type="checkbox"
                          id="user-can-view-audit"
                          checked={editUserForm?.canViewAudit === true}
                          onChange={(e) => setEditUserForm(f => ({ ...f, canViewAudit: e.target.checked }))}
                          className="h-4 w-4 accent-primary"
                        />
                        <div>
                          <Label htmlFor="user-can-view-audit" className="cursor-pointer font-medium">Can view audit log</Label>
                          <p className="text-xs text-muted-foreground mt-0.5">Allow this user to see Audit & Compliance → Audit Log in the tenant app.</p>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-end gap-2 pt-4 border-t">
                      <Button type="button" variant="outline" onClick={() => setEditUserOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={editUserSaving}>
                        {editUserSaving ? 'Saving...' : 'Save changes'}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            {/* </div> */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Name / Email</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Role</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Designation</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Audit</th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                        No users in this organization yet.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u._id} className="border-b border-border hover:bg-secondary/30">
                        <td className="px-6 py-3">
                          <div>
                            <p className="text-sm font-medium text-foreground">{u.name || u.email}</p>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-sm text-foreground">{u.role}</td>
                        <td className="px-6 py-3 text-sm text-muted-foreground">{u.designation || '—'}</td>
                        <td className="px-6 py-3">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${u.isActive !== false ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-muted text-muted-foreground'}`}>
                            {u.isActive !== false ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-3">
                          {editOrgForm.auditEnabled && (u.canViewAudit ? <span className="text-xs text-green-600 dark:text-green-400">Can view</span> : <span className="text-xs text-muted-foreground">—</span>)}
                          {!editOrgForm.auditEnabled && <span className="text-xs text-muted-foreground">—</span>}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEditUserClick(u)}>Edit</Button>
                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleDeleteUser(u._id)}>
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
        <TabsContent value="form-builder" className="mt-6">
          {formBuilderMode === 'list' ? (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-foreground">Form Builder</h2>
                  <p className="text-muted-foreground mt-1">Create and manage form categories for employee profiles</p>
                </div>
                <Button className="gap-2" onClick={() => { setSelectedCategory(null); setFormBuilderMode('create'); }}>
                  <Plus size={18} />
                  Create New Category
                </Button>
              </div>

              {/* Loading State */}
              {formBuilderLoading ? (
                <Card className="p-8">
                  <div className="flex items-center justify-center gap-3 text-muted-foreground">
                    <Loader2 size={20} className="animate-spin" />
                    Loading categories...
                  </div>
                </Card>
              ) : formCategories.length === 0 ? (
                /* Empty State */
                <Card className="p-12 text-center">
                  <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center mx-auto mb-4">
                    <FolderOpen size={32} className="text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">No form categories yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                    Create your first form category to start collecting employee profile information.
                  </p>
                  <Button className="gap-2" onClick={() => { setSelectedCategory(null); setFormBuilderMode('create'); }}>
                    <Plus size={18} />
                    Create Your First Category
                  </Button>
                </Card>
              ) : (
                /* Category Cards Grid */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {formCategories.map((cat) => (
                    <Card
                      key={cat._id}
                      className="p-5 hover:border-primary/50 transition-colors cursor-pointer group"
                      onClick={() => { setSelectedCategory(cat); setFormBuilderMode('edit'); }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <FileText size={20} className="text-primary" />
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {cat.fields?.length || 0} fields
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                        {cat.categoryName}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        {cat.status === 'active' ? 'Active' : 'Inactive'}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 gap-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCategory(cat);
                            setFormBuilderMode('edit');
                          }}
                        >
                          <Edit3 size={14} />
                          Edit
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {/* Field Requests Section - Grouped by Requester */}
              <Card className="border border-border overflow-hidden">
                <div className="p-4 border-b border-border">
                  <h2 className="text-lg font-bold text-foreground">Field requests (HR/Manager)</h2>
                  <p className="text-sm text-muted-foreground mt-1">Complete or reject requested new fields.</p>
                </div>
                <div className="overflow-x-auto">
                  {fieldRequests.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground text-sm">No field requests.</div>
                  ) : (
                    (() => {
                      // Group requests by requestedByUserId
                      const groupedRequests = fieldRequests.reduce((acc, r) => {
                        const requesterId = r.requestedByUserId?._id || r.requestedByUserId || 'unknown';
                        const requesterEmail = r.requestedByUserId?.email || 'Unknown User';
                        const requesterDesignation = r.requestedByUserId?.designation || '';
                        if (!acc[requesterId]) {
                          acc[requesterId] = { email: requesterEmail, designation: requesterDesignation, requests: [] };
                        }
                        acc[requesterId].requests.push(r);
                        return acc;
                      }, {});



                      return (
                        <div className="divide-y divide-border">
                          {Object.entries(groupedRequests).map(([requesterId, { email, designation, requests }]) => (
                            <div key={requesterId} className="p-4">
                              <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs">
                                  {email.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-foreground">{email}</p>
                                  {designation && <p className="text-xs text-muted-foreground">{designation}</p>}
                                </div>
                                <Badge variant="secondary" className="ml-auto">
                                  {requests.length} request{requests.length !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                              <div className="space-y-2 ml-10">
                                {requests.map((r) => (
                                  <div key={r._id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-foreground">
                                        {r.field?.label} <span className="text-muted-foreground font-normal">({r.field?.key})</span>
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        Category: {r.categoryName} · Type: {r.field?.type}
                                        {r.field?.reason && <> · Reason: {r.field.reason}</>}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2 ml-4">
                                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                        r.status === 'completed' ? 'bg-green-100 text-green-700' :
                                          'bg-muted text-muted-foreground'
                                        }`}>
                                        {r.status}
                                      </span>
                                      {r.status === 'pending' && (
                                        <div className="flex gap-1">
                                          <Button size="sm" variant="outline" className="text-green-600 border-green-300 h-7 px-2 text-xs" onClick={() => handleApproveFieldRequest(r._id)}>
                                            <Check size={12} className="mr-1" /> Complete
                                          </Button>
                                          <Button size="sm" variant="outline" className="text-destructive h-7 px-2 text-xs" onClick={() => handleRejectFieldRequest(r._id)}>
                                            <X size={12} className="mr-1" /> Reject
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()
                  )}
                </div>
              </Card>
            </div>
          ) : (
            /* Create/Edit Mode - Full FormBuilderCanvas */
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => { setFormBuilderMode('list'); setSelectedCategory(null); fetchFormBuilder(); }}>
                  <ArrowLeft size={20} />
                </Button>
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    {formBuilderMode === 'edit' ? 'Edit Category' : 'Create Category'}
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    {formBuilderMode === 'edit' ? `Editing: ${selectedCategory?.categoryName}` : 'Define fields for this category'}
                  </p>
                </div>
              </div>
              <FormBuilderCanvas
                categoryName={selectedCategory?.categoryName || ''}
                initialFields={selectedCategory?.fields?.map((f, idx) => ({
                  id: `field-${Date.now()}-${idx}`,
                  key: f.key,
                  type: f.type === 'dropdown' ? 'select' : f.type,
                  label: f.label || f.key,
                  placeholder: '',
                  required: !!f.required,
                  validation: f.regex ? { pattern: f.regex } : {},
                  options: f.dropdownOptions?.length
                    ? f.dropdownOptions.map((opt, i) => ({ id: `opt-${i}`, value: opt, label: opt }))
                    : undefined,
                  helpText: '',
                })) || []}
                onSave={async (payload) => {
                  if (formBuilderMode === 'edit' && selectedCategory?._id) {
                    await adminApi.updateFormCategory(selectedCategory._id, payload);
                  } else {
                    await adminApi.createFormCategory({ organizationId: id, ...payload });
                  }
                  setFormBuilderMode('list');
                  setSelectedCategory(null);
                  fetchFormBuilder();
                }}
                onCancel={() => { setFormBuilderMode('list'); setSelectedCategory(null); }}
              />
            </div>
          )}
        </TabsContent>
        <TabsContent value="audit" className="mt-6">
          <Card>
            <div className="p-4 border-b border-border">
              <h2 className="text-lg font-bold text-foreground">Audit log for {org.name}</h2>
              <p className="text-sm text-muted-foreground mt-1">Recent activity in this organization</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Time</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Action</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Actor</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                        No audit entries yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log._id} className="border-b border-border hover:bg-secondary/30">
                        <td className="px-6 py-3 text-sm text-muted-foreground">
                          {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                        </td>
                        <td className="px-6 py-3 text-sm font-medium text-foreground">
                          {log.action?.replace(/_/g, ' ')}
                        </td>
                        <td className="px-6 py-3 text-sm text-muted-foreground">
                          {log.actor?.email ?? '—'}
                        </td>
                        <td className="px-6 py-3 text-sm text-foreground">
                          {log.target?.description ?? log.module ?? '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
