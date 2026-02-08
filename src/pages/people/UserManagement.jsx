import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Plus,
  Upload,
  Loader2,
  RefreshCw,
  AlertCircle,
  Users,
  UserCheck,
  UserPlus,
  MoreHorizontal,
  Edit2,
  Trash2,
  Search,
  Filter,
  Building2,
  Eye,
  CalendarX2,
  User,
  Calendar,
  DollarSign
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { DatePicker } from '@/components/ui/date-picker';

const ROLES_FOR_TENANT = [
  { value: 'employee', label: 'Employee' },
  { value: 'manager', label: 'Manager' },
  { value: 'hr', label: 'HR' },
];

const ROLES_WITH_ADMIN = [
  ...ROLES_FOR_TENANT,
  { value: 'admin', label: 'Admin' },
];

function roleLabel(role) {
  return ROLES_WITH_ADMIN.find((r) => r.value === role)?.label ?? role;
}

export default function UserManagement() {
  const { user, isTenant } = useAuth();
  const canManageUsers =
    isTenant  &&
    ['admin', 'hr', 'manager'].includes(user?.role);

  const [users, setUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]); // For manager selection dropdown
  const [departments, setDepartments] = useState([]); // For department selection dropdown
  const [leaveTypes, setLeaveTypes] = useState([]); // For leave type dropdown
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    gender: 'Male',
    dateOfBirth: '',
    employeeId: '',
    phoneNumber: '',
    designation: '',
    departmentId: '',
    employmentType: 'Full-time',
    location: '',
    bloodGroup: '',
    currentAddress: '',
    permanentAddress: '',
    reportingManagerId: '',
    basicSalary: '',
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState(null);

  const [showEditForm, setShowEditForm] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);

  const [showAddDepartment, setShowAddDepartment] = useState(false);
  const [addDeptForm, setAddDeptForm] = useState({ name: '', code: '' });
  const [addDeptLoading, setAddDeptLoading] = useState(false);
  const [addDeptError, setAddDeptError] = useState(null);

  const [showViewUser, setShowViewUser] = useState(false);
  const [viewUser, setViewUser] = useState(null);
  const [viewDefaultTab, setViewDefaultTab] = useState('info');
  const [viewTab, setViewTab] = useState('info');
  const [viewUserLeaveBalances, setViewUserLeaveBalances] = useState([]);
  const [viewUserLeaveLoading, setViewUserLeaveLoading] = useState(false);
  const [allocateLeaveForm, setAllocateLeaveForm] = useState({ leaveTypeId: '', days: '', year: new Date().getFullYear() });
  const [viewUserBasicSalaries, setViewUserBasicSalaries] = useState([]);
  const [viewUserSalaryLoading, setViewUserSalaryLoading] = useState(false);
  const [salaryForm, setSalaryForm] = useState({ amount: '', effectiveFrom: '', effectiveTo: '' });
  const [salarySubmitting, setSalarySubmitting] = useState(false);
  const [salaryError, setSalaryError] = useState('');
  const [allocateLoading, setAllocateLoading] = useState(false);
  const [allocateError, setAllocateError] = useState(null);

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 10 };
      if (searchQuery) params.search = searchQuery;
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.isActive = statusFilter === 'active';

      const res = await tenantApi.getUsers(params);
      setUsers(res?.users ?? []);
      setPagination(res?.pagination ?? { page: 1, limit: 10, total: 0, pages: 0 });

      // Basic stats calculation (if API doesn't provide them yet)
      const total = res?.pagination?.total || 0;
      // Note: This only calculates stats for the current page if filtering client-side, 
      // but ideally backend provides stats. For now using total from pagination.
    } catch (err) {
      setError(err?.response?.data?.message ?? err?.message ?? 'Failed to load users.');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, roleFilter, statusFilter]);

  // Fetch all users once for manager dropdowns
  const fetchAllUsers = useCallback(async () => {
    try {
      const res = await tenantApi.getUsers({ limit: 1000 });
      setAllUsers(res?.users ?? []);
    } catch (err) {
      console.error('Failed to fetch all users for dropdown', err);
    }
  }, []);

  // Fetch departments once for department dropdown
  const fetchDepartments = useCallback(async () => {
    try {
      const res = await tenantApi.getDepartments({ isActive: true });
      setDepartments(res?.departments ?? []);
    } catch (err) {
      console.error('Failed to fetch departments', err);
    }
  }, []);

  const fetchLeaveTypes = useCallback(async () => {
    try {
      const res = await tenantApi.getLeaveTypes();
      setLeaveTypes(res?.leaveTypes ?? []);
    } catch (err) {
      console.error('Failed to fetch leave types', err);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  useEffect(() => {
    fetchAllUsers();
    fetchDepartments();
    fetchLeaveTypes();
  }, [fetchAllUsers, fetchDepartments, fetchLeaveTypes]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError(null);
    if (!createForm.name?.trim() || !createForm.email?.trim() || !createForm.password?.trim() || !createForm.dateOfBirth) {
      setCreateError('Name, Email, Password, and Date of Birth are required.');
      return;
    }
    setCreateLoading(true);
    try {
      const basicSalaryNum = createForm.basicSalary !== '' && createForm.basicSalary != null ? Number(createForm.basicSalary) : undefined;
      await tenantApi.createUser({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: createForm.role,
        gender: createForm.gender,
        dateOfBirth: createForm.dateOfBirth,
        designation: createForm.designation?.trim() || undefined,
        departmentId: createForm.departmentId || undefined,
        employeeId: createForm.employeeId?.trim() || undefined,
        phoneNumber: createForm.phoneNumber?.trim() || undefined,
        employmentType: createForm.employmentType,
        location: createForm.location?.trim() || undefined,
        bloodGroup: createForm.bloodGroup?.trim() || undefined,
        currentAddress: createForm.currentAddress?.trim() || undefined,
        permanentAddress: createForm.permanentAddress?.trim() || undefined,
        joiningDate: createForm.joiningDate || undefined,
        reportingManagerId: createForm.reportingManagerId || undefined,
        basicSalary: basicSalaryNum,
      });
      setCreateForm({
        name: '', email: '', password: '', role: 'employee', gender: 'Male',
        dateOfBirth: '', employeeId: '', phoneNumber: '', designation: '',
        departmentId: '', employmentType: 'Full-time', location: '', bloodGroup: '',
        currentAddress: '', permanentAddress: '', reportingManagerId: '', basicSalary: ''
      });
      setShowCreateForm(false);
      fetchUsers(1);
    } catch (err) {
      setCreateError(err?.response?.data?.message ?? err?.message ?? 'Failed to create user.');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleEditClick = (u) => {
    setEditForm({
      _id: u._id,
      name: u.name || '',
      email: u.email || '',
      role: u.role || 'employee',
      gender: u.gender || 'Male',
      dateOfBirth: u.dateOfBirth ? new Date(u.dateOfBirth).toISOString().split('T')[0] : '',
      employeeId: u.employeeId || '',
      phoneNumber: u.phoneNumber || '',
      designation: u.designation || '',
      departmentId: u.departmentId?._id || u.departmentId || '',
      employmentType: u.employmentType || 'Full-time',
      location: u.location || '',
      bloodGroup: u.bloodGroup || '',
      currentAddress: u.currentAddress || '',
      permanentAddress: u.permanentAddress || '',
      joiningDate: u.joiningDate ? new Date(u.joiningDate).toISOString().split('T')[0] : '',
      isActive: u.isActive !== false,
      reportingManagerId: u.reportingManagerId?._id || u.reportingManagerId || '',
      canViewAudit: !!u.canViewAudit,
      basicSalary: u.basicSalary != null && u.basicSalary !== '' ? String(u.basicSalary) : ''
    });
    setEditError(null);
    setShowEditForm(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError(null);
    if (!editForm.name?.trim() || !editForm.email?.trim() || !editForm.dateOfBirth) {
      setEditError('Name, Email, and Date of Birth are required.');
      return;
    }
    setEditLoading(true);
    try {
      await tenantApi.updateUser(editForm._id, {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        role: editForm.role,
        gender: editForm.gender,
        dateOfBirth: editForm.dateOfBirth,
        employeeId: editForm.employeeId?.trim() || undefined,
        phoneNumber: editForm.phoneNumber?.trim() || undefined,
        designation: editForm.designation?.trim() || undefined,
        departmentId: editForm.departmentId || null,
        employmentType: editForm.employmentType,
        location: editForm.location?.trim() || undefined,
        bloodGroup: editForm.bloodGroup?.trim() || undefined,
        currentAddress: editForm.currentAddress?.trim() || undefined,
        permanentAddress: editForm.permanentAddress?.trim() || undefined,
        joiningDate: editForm.joiningDate || undefined,
        isActive: editForm.isActive,
        reportingManagerId: editForm.reportingManagerId || null,
        canViewAudit: editForm.canViewAudit,
        basicSalary: editForm.basicSalary !== '' && editForm.basicSalary != null ? Number(editForm.basicSalary) : 0
      });
      setShowEditForm(false);
      fetchUsers(pagination.page);
    } catch (err) {
      setEditError(err?.response?.data?.message ?? err?.message ?? 'Failed to update user.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleAddDepartmentSubmit = async (e) => {
    e.preventDefault();
    setAddDeptError(null);
    if (!addDeptForm.name?.trim()) {
      setAddDeptError('Department name is required.');
      return;
    }
    setAddDeptLoading(true);
    try {
      await tenantApi.createDepartment({
        name: addDeptForm.name.trim(),
        code: addDeptForm.code?.trim() || undefined
      });
      setAddDeptForm({ name: '', code: '' });
      setShowAddDepartment(false);
      fetchDepartments();
    } catch (err) {
      setAddDeptError(err?.response?.message ?? err?.message ?? 'Failed to create department.');
    } finally {
      setAddDeptLoading(false);
    }
  };

  const targetUserId = (u) => (u?._id != null ? (typeof u._id === 'string' ? u._id : u._id.toString?.() ?? String(u._id)) : null);

  const handleViewUser = async (u, openToLeaveTab = false) => {
    setViewUser(u);
    const tab = openToLeaveTab ? 'leave' : 'info';
    setViewDefaultTab(tab);
    setViewTab(tab);
    setShowViewUser(true);
    setViewUserLeaveBalances([]);
    setAllocateLeaveForm({ leaveTypeId: '', days: '', year: new Date().getFullYear() });
    setAllocateError(null);
    setViewUserBasicSalaries([]);
    setSalaryForm({ amount: '', effectiveFrom: '', effectiveTo: '' });
    setSalaryError('');
    const uid = targetUserId(u);
    setViewUserLeaveLoading(true);
    setViewUserSalaryLoading(true);
    try {
      const [leaveRes, salaryRes] = await Promise.all([
        tenantApi.getLeaveBalances({ userId: uid, year: new Date().getFullYear() }).catch(() => ({ leaveBalances: [] })),
        tenantApi.getBasicSalaries({ userId: uid }).catch(() => ({ data: {}, basicSalaries: [] })),
      ]);
      setViewUserLeaveBalances(leaveRes?.leaveBalances ?? leaveRes?.data?.leaveBalances ?? []);
      const sal = salaryRes?.data?.basicSalaries ?? salaryRes?.basicSalaries ?? [];
      setViewUserBasicSalaries(Array.isArray(sal) ? sal : []);
    } catch (err) {
      console.error('Failed to fetch view user data:', err);
      setViewUserLeaveBalances([]);
      setViewUserBasicSalaries([]);
    } finally {
      setViewUserLeaveLoading(false);
      setViewUserSalaryLoading(false);
    }
  };

  const handleManageLeave = (u) => handleViewUser(u, true);

  const handleAllocateLeave = async (e) => {
    e.preventDefault();
    setAllocateError(null);
    if (!allocateLeaveForm.leaveTypeId || !allocateLeaveForm.days || !viewUser) {
      setAllocateError('Please fill all required fields.');
      return;
    }
    const uid = targetUserId(viewUser);
    if (!uid) {
      setAllocateError('Invalid user.');
      return;
    }
    const yearUsed = Number(allocateLeaveForm.year);
    setAllocateLoading(true);
    try {
      await tenantApi.allocateLeave({
        userId: uid,
        leaveTypeId: allocateLeaveForm.leaveTypeId,
        year: yearUsed,
        allocated: Number(allocateLeaveForm.days),
      });
      setAllocateLeaveForm({ leaveTypeId: '', days: '', year: new Date().getFullYear() });
      const res = await tenantApi.getLeaveBalances({ userId: uid, year: yearUsed });
      setViewUserLeaveBalances(res?.leaveBalances ?? res?.data?.leaveBalances ?? []);
    } catch (err) {
      setAllocateError(err?.response?.data?.message ?? err?.response?.message ?? err?.message ?? 'Failed to allocate leave.');
    } finally {
      setAllocateLoading(false);
    }
  };

  const handleAddBasicSalary = async (e) => {
    e.preventDefault();
    setSalaryError('');
    const uid = targetUserId(viewUser);
    if (!uid || !salaryForm.amount || !salaryForm.effectiveFrom) {
      setSalaryError('Amount and Effective from date are required.');
      return;
    }
    setSalarySubmitting(true);
    try {
      await tenantApi.createBasicSalary({
        userId: uid,
        amount: Number(salaryForm.amount),
        effectiveFrom: salaryForm.effectiveFrom,
        effectiveTo: salaryForm.effectiveTo || undefined,
      });
      setSalaryForm({ amount: '', effectiveFrom: '', effectiveTo: '' });
      const res = await tenantApi.getBasicSalaries({ userId: uid });
      const sal = res?.data?.basicSalaries ?? res?.basicSalaries ?? [];
      setViewUserBasicSalaries(Array.isArray(sal) ? sal : []);
    } catch (err) {
      setSalaryError(err?.response?.data?.message ?? err?.message ?? 'Failed to add basic salary.');
    } finally {
      setSalarySubmitting(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
    try {
      await tenantApi.deleteUser(id);
      fetchUsers(pagination.page);
    } catch (err) {
      alert(err?.response?.data?.message ?? err?.message ?? 'Failed to delete user.');
    }
  };

  const roleOptions = isTenant ? ROLES_FOR_TENANT : ROLES_WITH_ADMIN;

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight flex items-center gap-3">
            User Management
          </h1>
          <p className="text-muted-foreground mt-1">
            {canManageUsers
              ? 'Comprehensive directory and controls for your organization.'
              : 'View organization directory. Management is restricted to Admin/HR.'}
          </p>
        </div>
        {canManageUsers && (
          <div className="flex items-center gap-3">
            <Button variant="outline" className="gap-2" onClick={() => setShowAddDepartment(true)}>
              <Building2 size={18} /> Add Department
            </Button>
            <Button className="gap-2 shadow-sm" onClick={() => setShowCreateForm(true)}>
              <UserPlus size={18} /> Add New Employee
            </Button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-sm border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-full text-primary">
                <Users size={24} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Strength</p>
                <h3 className="text-2xl font-bold text-foreground">{pagination.total}</h3>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-500/10 rounded-full text-green-600">
                <UserCheck size={24} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Active Now</p>
                <h3 className="text-2xl font-bold text-foreground">{users.filter(u => u.isActive !== false).length}+</h3>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Table Card */}
      <Card className="overflow-hidden border-border/50 shadow-sm">
        <CardHeader className="bg-muted/30 pb-4 border-b border-border/50">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="Search by name, email or designation..."
                className="pl-10 bg-background border-border/60"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-background border rounded-lg">
                <Filter size={14} className="text-muted-foreground" />
                <select
                  className="bg-transparent text-sm focus:outline-none"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="all">Any Role</option>
                  {roleOptions.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-background border rounded-lg">
                <div className={`w-2 h-2 rounded-full ${statusFilter === 'active' ? 'bg-green-500' : statusFilter === 'inactive' ? 'bg-destructive' : 'bg-muted-foreground'}`} />
                <select
                  className="bg-transparent text-sm focus:outline-none"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">Status: All</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>
              <Button variant="ghost" size="icon" onClick={() => fetchUsers(pagination.page)} disabled={loading}>
                <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {error && (
            <div className="m-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm flex items-center gap-3">
              <AlertCircle size={20} />
              {error}
            </div>
          )}

          <Table>
            <TableHeader className="bg-muted/20">
              <TableRow>
                <TableHead className="w-[300px]">Employee Information</TableHead>
                <TableHead>Role & Department</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Basic Salary</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-64 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary/50" />
                    <p className="mt-2 text-muted-foreground">Synchronizing directory...</p>
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-64 text-center text-muted-foreground">
                    No team members found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u._id} className="group hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                          {u.name?.charAt(0) || u.email?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground leading-none">{u.name || 'No Name Set'}</p>
                          <p className="text-xs text-muted-foreground mt-1">{u.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant="outline" className="w-fit text-[10px] uppercase font-bold tracking-tighter px-1.5 leading-tight">
                          {roleLabel(u.role)}
                        </Badge>
                        <p className="text-sm text-muted-foreground pl-1">
                          {u.departmentId?.name || 'No Department'}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-medium">{u.designation || '—'}</TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {u.basicSalary != null && Number(u.basicSalary) > 0 ? `₹${Number(u.basicSalary).toLocaleString()}` : '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.isActive === false ? 'destructive' : 'secondary'} className="rounded-full px-2 py-0 border-none bg-opacity-20">
                        {u.isActive === false ? 'Suspended' : 'Active'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {canManageUsers && (
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={() => handleManageLeave(u)}
                            title="Manage Leave"
                          >
                            <CalendarX2 size={16} />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="group-hover:bg-background h-8 w-8">
                                <MoreHorizontal size={18} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem className="gap-2" onClick={() => handleViewUser(u)}>
                                <Eye size={14} /> View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-2" onClick={() => handleManageLeave(u)}>
                                <CalendarX2 size={14} /> Manage Leave
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-2" onClick={() => handleEditClick(u)}>
                                <Edit2 size={14} /> Edit Profile
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={() => handleDeleteUser(u._id)}>
                                <Trash2 size={14} /> Delete User
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between p-4 bg-muted/10 border-t">
              <p className="text-xs font-medium text-muted-foreground">
                Showing <span className="text-foreground">{(pagination.page - 1) * 10 + 1}-{Math.min(pagination.page * 10, pagination.total)}</span> of <span className="text-foreground">{pagination.total}</span> employees
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => fetchUsers(pagination.page - 1)} disabled={pagination.page <= 1}>Previous</Button>
                <Button variant="outline" size="sm" onClick={() => fetchUsers(pagination.page + 1)} disabled={pagination.page >= pagination.pages}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create User Dialog */}
      <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
        <DialogContent className="sm:max-w-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Onboard New Team Member</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-6 pt-4">
            {createError && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm flex items-center gap-2">
                <AlertCircle size={16} /> {createError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Personal Profile</label>
                <div className="h-px bg-border" />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Full Name *</label>
                <Input
                  placeholder="e.g. Sarah J. Parker"
                  value={createForm.name}
                  onChange={(e) => setCreateForm(f => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Email Address *</label>
                <Input
                  type="email"
                  placeholder="sarah.p@company.com"
                  value={createForm.email}
                  onChange={(e) => setCreateForm(f => ({ ...f, email: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Initial Password *</label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={createForm.password}
                  onChange={(e) => setCreateForm(f => ({ ...f, password: e.target.value }))}
                  required
                  minLength={8}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Gender *</label>
                  <select
                    className="w-full h-10 px-3 bg-background border rounded-md"
                    value={createForm.gender}
                    onChange={(e) => setCreateForm(f => ({ ...f, gender: e.target.value }))}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Date of Birth *</label>
                  <DatePicker
                    value={createForm.dateOfBirth}
                    onChange={(v) => setCreateForm(f => ({ ...f, dateOfBirth: v }))}
                    placeholder="Pick date of birth"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-2 mt-4">
                <label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Professional Assignment</label>
                <div className="h-px bg-border" />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Access Role</label>
                <select
                  className="w-full h-10 px-3 bg-background border rounded-md"
                  value={createForm.role}
                  onChange={(e) => setCreateForm(f => ({ ...f, role: e.target.value }))}
                >
                  {roleOptions.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Reporting To</label>
                <select
                  className="w-full h-10 px-3 bg-background border rounded-md"
                  value={createForm.reportingManagerId}
                  onChange={(e) => setCreateForm(f => ({ ...f, reportingManagerId: e.target.value }))}
                >
                  <option>No Manager (Top Level)</option>
                  {allUsers.map(u => (
                    <option key={u._id} value={u._id}>{u.name || u.email} ({u.designation || 'Staff'})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-medium">Department</label>
                  {canManageUsers && (
                    <Button type="button" variant="ghost" size="sm" className="text-xs h-7" onClick={() => { setShowCreateForm(false); setShowAddDepartment(true); }}>
                      + Add department
                    </Button>
                  )}
                </div>
                <Select
                  value={createForm.departmentId || ''}
                  onValueChange={(value) => setCreateForm(f => ({ ...f, departmentId: value || '' }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem>No Department</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept._id} value={dept._id}>
                        {dept.name} {dept.code ? `(${dept.code})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Designation</label>
                <Input
                  placeholder="e.g. Senior Associate"
                  value={createForm.designation}
                  onChange={(e) => setCreateForm(f => ({ ...f, designation: e.target.value }))}
                />
              </div>

              <div className="md:col-span-2 space-y-2 mt-4">
                <label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Compensation</label>
                <div className="h-px bg-border" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Basic Salary (₹)</label>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  placeholder="e.g. 50000"
                  value={createForm.basicSalary}
                  onChange={(e) => setCreateForm(f => ({ ...f, basicSalary: e.target.value }))}
                />
                <p className="text-[10px] text-muted-foreground">Monthly basic. Used when generating payslips.</p>
              </div>
            </div>

            <DialogFooter className="pt-6 border-t">
              <Button type="button" variant="ghost" onClick={() => setShowCreateForm(false)}>Cancel</Button>
              <Button type="submit" className="px-8 shadow-lg shadow-primary/20" disabled={createLoading}>
                {createLoading ? 'Authenticating...' : 'Add Member to Team'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
        <DialogContent className="sm:max-w-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Recalibrate Employee Profile</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-6 pt-4">
            {editError && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm flex items-center gap-2">
                <AlertCircle size={16} /> {editError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Personal Details</label>
                <div className="h-px bg-border" />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Full Name</label>
                <Input
                  value={editForm?.name || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Email Address</label>
                <Input
                  type="email"
                  value={editForm?.email || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, email: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Gender</label>
                  <select
                    className="w-full h-10 px-3 bg-background border rounded-md"
                    value={editForm?.gender || 'Male'}
                    onChange={(e) => setEditForm(f => ({ ...f, gender: e.target.value }))}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Date of Birth</label>
                  <DatePicker
                    value={editForm?.dateOfBirth ? (typeof editForm.dateOfBirth === 'string' && editForm.dateOfBirth.length >= 10 ? editForm.dateOfBirth.slice(0, 10) : editForm.dateOfBirth) : ''}
                    onChange={(v) => setEditForm(f => ({ ...f, dateOfBirth: v }))}
                    placeholder="Pick date of birth"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-2 mt-4">
                <label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Governance & Assignment</label>
                <div className="h-px bg-border" />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Active Role</label>
                <select
                  className="w-full h-10 px-3 bg-background border rounded-md"
                  value={editForm?.role || 'employee'}
                  onChange={(e) => setEditForm(f => ({ ...f, role: e.target.value }))}
                >
                  {roleOptions.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Reports To</label>
                <select
                  className="w-full h-10 px-3 bg-background border rounded-md"
                  value={editForm?.reportingManagerId || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, reportingManagerId: e.target.value }))}
                >
                  <option>No Manager (Top Level)</option>
                  {allUsers.filter(u => u._id !== editForm?._id).map(u => (
                    <option key={u._id} value={u._id}>{u.name || u.email} ({u.designation || 'Staff'})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-medium">Department</label>
                  {canManageUsers && (
                    <Button type="button" variant="ghost" size="sm" className="text-xs h-7" onClick={() => { setShowEditForm(false); setShowAddDepartment(true); }}>
                      + Add department
                    </Button>
                  )}
                </div>
                <Select
                  value={editForm?.departmentId || ''}
                  onValueChange={(value) => setEditForm(f => ({ ...f, departmentId: value || '' }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem>No Department</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept._id} value={dept._id}>
                        {dept.name} {dept.code ? `(${dept.code})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Current Designation</label>
                <Input
                  value={editForm?.designation || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, designation: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Employee ID</label>
                <Input
                  value={editForm?.employeeId || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, employeeId: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Phone Number</label>
                <Input
                  value={editForm?.phoneNumber || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, phoneNumber: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Employment Type</label>
                <select
                  className="w-full h-10 px-3 bg-background border rounded-md"
                  value={editForm?.employmentType || 'Full-time'}
                  onChange={(e) => setEditForm(f => ({ ...f, employmentType: e.target.value }))}
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Intern">Intern</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Joining Date</label>
                <DatePicker
                  value={editForm?.joiningDate ? (typeof editForm.joiningDate === 'string' && editForm.joiningDate.length >= 10 ? editForm.joiningDate.slice(0, 10) : editForm.joiningDate) : ''}
                  onChange={(v) => setEditForm(f => ({ ...f, joiningDate: v }))}
                  placeholder="Pick joining date"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Location</label>
                <Input
                  value={editForm?.location || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, location: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Blood Group</label>
                <Input
                  value={editForm?.bloodGroup || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, bloodGroup: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-medium">Current Address</label>
                <Input
                  value={editForm?.currentAddress || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, currentAddress: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-medium">Permanent Address</label>
                <Input
                  value={editForm?.permanentAddress || ''}
                  onChange={(e) => setEditForm(f => ({ ...f, permanentAddress: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="md:col-span-2 space-y-2 mt-4">
                <label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Compensation</label>
                <div className="h-px bg-border" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Basic Salary (₹)</label>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={editForm?.basicSalary ?? ''}
                  onChange={(e) => setEditForm(f => ({ ...f, basicSalary: e.target.value }))}
                  placeholder="e.g. 50000"
                />
                <p className="text-[10px] text-muted-foreground">Monthly basic. Used as default when generating payslips.</p>
              </div>
              <div className="md:col-span-2 flex items-center gap-3 p-3 bg-muted/40 border border-border/50 rounded-xl mt-2">
                <input
                  type="checkbox"
                  id="edit-active"
                  className="w-5 h-5 accent-primary cursor-pointer"
                  checked={editForm?.isActive !== false}
                  onChange={(e) => setEditForm(f => ({ ...f, isActive: e.target.checked }))}
                />
                <div className="flex-1">
                  <label htmlFor="edit-active" className="text-sm font-bold block cursor-pointer">Account Status: {editForm?.isActive !== false ? 'Active' : 'Deactivated'}</label>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest leading-none mt-0.5">Determines if user can access the systems</p>
                </div>
              </div>
              {/* {user?.auditEnabled && (
                <div className="md:col-span-2 flex items-center gap-3 p-3 bg-muted/40 border border-border/50 rounded-xl mt-2">
                  <input
                    type="checkbox"
                    id="edit-can-view-audit"
                    className="w-5 h-5 accent-primary cursor-pointer"
                    checked={editForm?.canViewAudit === true}
                    onChange={(e) => setEditForm(f => ({ ...f, canViewAudit: e.target.checked }))}
                  />
                  <div className="flex-1">
                    <label htmlFor="edit-can-view-audit" className="text-sm font-bold block cursor-pointer">Can view audit log</label>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest leading-none mt-0.5">Allow this user to see Audit & Compliance → Audit Log (org audit must be enabled by Platform Admin)</p>
                  </div>
                </div>
              )} */}
            </div>

            <DialogFooter className="pt-6 border-t">
              <Button type="button" variant="ghost" onClick={() => setShowEditForm(false)}>Discard</Button>
              <Button type="submit" className="px-8" disabled={editLoading}>
                {editLoading ? 'Syncing...' : 'Publish Update'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Department Dialog */}
      <Dialog open={showAddDepartment} onOpenChange={setShowAddDepartment}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Add Department</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddDepartmentSubmit} className="space-y-4 pt-2">
            {addDeptError && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm flex items-center gap-2">
                <AlertCircle size={16} /> {addDeptError}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">Name *</label>
              <Input
                placeholder="e.g. Engineering, HR, Sales"
                value={addDeptForm.name}
                onChange={(e) => setAddDeptForm(f => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Code (optional)</label>
              <Input
                placeholder="e.g. ENG, HR"
                value={addDeptForm.code}
                onChange={(e) => setAddDeptForm(f => ({ ...f, code: e.target.value }))}
              />
            </div>
            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="ghost" onClick={() => { setShowAddDepartment(false); setAddDeptError(null); }}>Cancel</Button>
              <Button type="submit" disabled={addDeptLoading}>
                {addDeptLoading ? 'Adding...' : 'Add Department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View User Dialog */}
      <Dialog open={showViewUser} onOpenChange={(open) => { setShowViewUser(open); if (!open) setViewTab('info'); }}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <User size={24} />
              {viewUser?.name || 'User Details'}
            </DialogTitle>
          </DialogHeader>

          <Tabs value={viewTab} onValueChange={setViewTab} className="pt-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="info" className="gap-2">
                <User size={16} /> Profile
              </TabsTrigger>
              <TabsTrigger value="leave" className="gap-2">
                <CalendarX2 size={16} /> Leave Balance
              </TabsTrigger>
              <TabsTrigger value="salary" className="gap-2">
                <DollarSign size={16} /> Basic Salary
              </TabsTrigger>
            </TabsList>

            <TabsContent value="info" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email</p>
                  <p className="text-sm font-medium">{viewUser?.email || '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Employee ID</p>
                  <p className="text-sm font-medium">{viewUser?.employeeId || '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Role</p>
                  <Badge variant="outline" className="w-fit text-xs uppercase font-bold">
                    {roleLabel(viewUser?.role)}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</p>
                  <Badge variant={viewUser?.isActive === false ? 'destructive' : 'secondary'} className="w-fit rounded-full">
                    {viewUser?.isActive === false ? 'Suspended' : 'Active'}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Designation</p>
                  <p className="text-sm font-medium">{viewUser?.designation || '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Department</p>
                  <p className="text-sm font-medium">{viewUser?.departmentId?.name || '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Phone</p>
                  <p className="text-sm font-medium">{viewUser?.phoneNumber || '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Location</p>
                  <p className="text-sm font-medium">{viewUser?.location || '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Basic Salary (₹)</p>
                  <p className="text-sm font-medium tabular-nums">
                    {viewUser?.basicSalary != null && Number(viewUser.basicSalary) > 0 ? `₹${Number(viewUser.basicSalary).toLocaleString()}` : '—'}
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="leave" className="space-y-4 pt-4">
              {['admin', 'hr'].includes(user?.role) && (
                <Card className="border-dashed">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <Calendar size={18} />
                      Allocate Leave
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleAllocateLeave} className="space-y-4">
                      {allocateError && (
                        <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm flex items-center gap-2">
                          <AlertCircle size={16} /> {allocateError}
                        </div>
                      )}
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">Leave Type *</label>
                          <Select
                            value={allocateLeaveForm.leaveTypeId}
                            onValueChange={(v) => setAllocateLeaveForm(f => ({ ...f, leaveTypeId: v }))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              {leaveTypes.map(lt => (
                                <SelectItem key={lt._id} value={lt._id}>{lt.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">Days *</label>
                          <Input
                            type="number"
                            min="0"
                            step="0.5"
                            placeholder="Days"
                            value={allocateLeaveForm.days}
                            onChange={(e) => setAllocateLeaveForm(f => ({ ...f, days: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">Year *</label>
                          <Input
                            type="number"
                            min="2020"
                            max="2100"
                            placeholder="Year"
                            value={allocateLeaveForm.year}
                            onChange={(e) => setAllocateLeaveForm(f => ({ ...f, year: e.target.value }))}
                            required
                          />
                        </div>
                      </div>
                      <Button type="submit" size="sm" disabled={allocateLoading} className="w-full">
                        {allocateLoading ? <><Loader2 size={14} className="animate-spin mr-2" />Allocating...</> : 'Allocate Leave'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}

              <Separator />

              <div className="space-y-3">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Current Balances</h4>
                {viewUserLeaveLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 size={24} className="animate-spin text-muted-foreground" />
                  </div>
                ) : viewUserLeaveBalances.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No leave balances found for this year.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {viewUserLeaveBalances.map(lb => (
                      <Card key={lb._id} className="border shadow-sm">
                        <CardContent className="p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold">{lb.leaveTypeId?.name || 'Leave'}</p>
                            <Badge variant="outline" className="text-xs">{lb.year}</Badge>
                          </div>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Allocated:</span>
                            <span className="font-medium text-foreground">{lb.allocated || 0}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Used:</span>
                            <span className="font-medium text-foreground">{lb.used || 0}</span>
                          </div>
                          <Separator className="my-1" />
                          <div className="flex items-center justify-between text-sm font-bold">
                            <span>Balance:</span>
                            <span className={lb.balance < 0 ? 'text-destructive' : 'text-green-600'}>
                              {lb.balance || 0}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="salary" className="space-y-4 pt-4">
              <p className="text-sm text-muted-foreground">
                Basic salary is stored in a separate table and used when generating payroll.
              </p>
              {['admin', 'hr'].includes(user?.role) && (
                <Card className="border-dashed">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <DollarSign size={18} />
                      Add basic salary record
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleAddBasicSalary} className="space-y-4">
                      {salaryError && (
                        <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm flex items-center gap-2">
                          <AlertCircle size={16} /> {salaryError}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">Amount (₹) *</label>
                          <Input
                            type="number"
                            min="0"
                            step="1"
                            placeholder="Monthly basic"
                            value={salaryForm.amount}
                            onChange={(e) => setSalaryForm(f => ({ ...f, amount: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">Effective from *</label>
                          <DatePicker
                            value={salaryForm.effectiveFrom}
                            onChange={(v) => setSalaryForm(f => ({ ...f, effectiveFrom: v }))}
                            placeholder="Pick start date"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">Effective to (optional)</label>
                          <DatePicker
                            value={salaryForm.effectiveTo}
                            onChange={(v) => setSalaryForm(f => ({ ...f, effectiveTo: v }))}
                            placeholder="Pick end date"
                          />
                        </div>
                      </div>
                      <Button type="submit" size="sm" disabled={salarySubmitting} className="w-full">
                        {salarySubmitting ? <><Loader2 size={14} className="animate-spin mr-2" />Adding...</> : 'Add basic salary'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}
              <Separator />
              <div className="space-y-3">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Salary history</h4>
                {viewUserSalaryLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 size={24} className="animate-spin text-muted-foreground" />
                  </div>
                ) : viewUserBasicSalaries.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No basic salary records.</p>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Effective from</TableHead>
                          <TableHead>Effective to</TableHead>
                          <TableHead className="text-right">Amount (₹)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {viewUserBasicSalaries.map((s) => (
                          <TableRow key={s._id}>
                            <TableCell className="text-sm">{s.effectiveFrom ? new Date(s.effectiveFrom).toLocaleDateString('en-IN') : '—'}</TableCell>
                            <TableCell className="text-sm">{s.effectiveTo ? new Date(s.effectiveTo).toLocaleDateString('en-IN') : 'Ongoing'}</TableCell>
                            <TableCell className="text-right font-medium tabular-nums">₹{Number(s.amount).toLocaleString('en-IN')}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
