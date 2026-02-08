import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Tabs,
    TabsList,
    TabsTrigger,
} from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import {
    Loader2,
    Search,
    User,
    Mail,
    Briefcase,
    CheckCircle2,
    AlertTriangle,
    Eye,
    FileText,
    Clock,
    Users,
    Filter,
    RefreshCw
} from 'lucide-react';
import { format } from 'date-fns';

export default function EmployeeProfiles() {
    const { user } = useAuth();
    const isHrOrManager = ['hr', 'manager', 'admin'].includes(user?.role);

    const [profiles, setProfiles] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');

    const [viewDialog, setViewDialog] = useState({ open: false, profile: null });

    const [error, setError] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const [profilesRes, categoriesRes] = await Promise.all([
                tenantApi.getAllProfiles(),
                tenantApi.getFormCategories({ status: 'active' }),
            ]);
            setProfiles(profilesRes?.profiles ?? []);
            setCategories(categoriesRes?.categories ?? []);
        } catch (err) {
            setError(err?.message || 'Failed to load employee profiles');
        } finally {
            setLoading(false);
        }
    };

    if (!isHrOrManager) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                <AlertTriangle size={48} className="text-destructive" />
                <p className="text-muted-foreground font-medium">Access Denied</p>
                <p className="text-sm text-muted-foreground">Only HR/Managers can view employee profiles</p>
            </div>
        );
    }

    const filteredProfiles = profiles.filter(p => {
        const term = searchQuery.toLowerCase();
        const matchesSearch =
            p.userId?.name?.toLowerCase().includes(term) ||
            p.userId?.email?.toLowerCase().includes(term) ||
            p.userId?.employeeId?.toLowerCase().includes(term) ||
            p.userId?.department?.toLowerCase().includes(term);

        if (!matchesSearch) return false;

        const totalCategories = categories.length;
        const completedCategories = p.lockedCategories?.length ?? 0;
        const progress = totalCategories ? Math.round((completedCategories / totalCategories) * 100) : 0;

        if (filterStatus === 'complete' && progress !== 100) return false;
        if (filterStatus === 'incomplete' && progress === 100) return false;
        if (filterStatus === 'pending' && progress > 0) return false;

        return true;
    });

    const handleViewDetails = (profile) => {
        setViewDialog({ open: true, profile });
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                <Loader2 size={32} className="animate-spin text-primary" />
                <p className="text-muted-foreground font-medium">Loading employee profiles...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-foreground tracking-tight">Employee Profiles</h1>
                    <p className="text-muted-foreground mt-1">View and manage employee profile information</p>
                </div>
                <Button onClick={loadData} variant="outline" size="sm" className="gap-2">
                    <RefreshCw size={14} /> Refresh
                </Button>
            </div>

            {error && (
                <div className="p-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 flex items-center gap-2">
                    <AlertTriangle size={18} />
                    <span className="text-sm font-medium">{error}</span>
                </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="p-5 border-border/50 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-primary/10 rounded-lg">
                            <Users size={20} className="text-primary" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-foreground">{profiles.length}</p>
                            <p className="text-xs text-muted-foreground">Total Employees</p>
                        </div>
                    </div>
                </Card>

                <Card className="p-5 border-border/50 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-green-50 rounded-lg">
                            <CheckCircle2 size={20} className="text-green-700" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-foreground">
                                {profiles.filter(p => {
                                    const total = categories.length;
                                    const completed = p.lockedCategories?.length ?? 0;
                                    return total && completed === total;
                                }).length}
                            </p>
                            <p className="text-xs text-muted-foreground">Complete Profiles</p>
                        </div>
                    </div>
                </Card>

                <Card className="p-5 border-border/50 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-amber-50 rounded-lg">
                            <Clock size={20} className="text-amber-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-foreground">
                                {profiles.filter(p => {
                                    const completed = p.lockedCategories?.length ?? 0;
                                    return completed > 0 && completed < categories.length;
                                }).length}
                            </p>
                            <p className="text-xs text-muted-foreground">In Progress</p>
                        </div>
                    </div>
                </Card>

                <Card className="p-5 border-border/50 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-secondary rounded-lg">
                            <FileText size={20} className="text-foreground" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-foreground">
                                {profiles.filter(p => !p.lockedCategories || p.lockedCategories.length === 0).length}
                            </p>
                            <p className="text-xs text-muted-foreground">Not Started</p>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <Input
                        type="text"
                        placeholder="Search by name, email, employee ID, or department..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>

                <Tabs value={filterStatus} onValueChange={setFilterStatus} className="w-full md:w-auto">
                    <TabsList>
                        <TabsTrigger value="all">All</TabsTrigger>
                        <TabsTrigger value="complete">Complete</TabsTrigger>
                        <TabsTrigger value="incomplete">In Progress</TabsTrigger>
                        <TabsTrigger value="pending">Not Started</TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            {/* Table */}
            <Card className="overflow-hidden border-border/50 shadow-sm">
                {filteredProfiles.length === 0 ? (
                    <div className="py-12 text-center">
                        <User size={40} className="mx-auto mb-3 text-muted-foreground/40" />
                        <p className="text-muted-foreground font-medium">No employee profiles found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border/50">
                                <tr>
                                    <th className="px-6 py-3 font-medium">Employee</th>
                                    <th className="px-6 py-3 font-medium">Department</th>
                                    <th className="px-6 py-3 font-medium">Completion</th>
                                    <th className="px-6 py-3 font-medium">Status</th>
                                    <th className="px-6 py-3 font-medium text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50">
                                {filteredProfiles.map((profile) => {
                                    const totalCategories = categories.length;
                                    const completedCategories = profile.lockedCategories?.length ?? 0;
                                    const progress = totalCategories ? Math.round((completedCategories / totalCategories) * 100) : 0;

                                    return (
                                        <tr key={profile._id} className="bg-card hover:bg-muted/20 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                                                        {profile.userId?.name?.charAt(0)?.toUpperCase() || 'U'}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-foreground">{profile.userId?.name || 'N/A'}</p>
                                                        <p className="text-xs text-muted-foreground">{profile.userId?.email || 'N/A'}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-muted-foreground">
                                                {profile.userId?.department || 'N/A'}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-24 h-2 bg-secondary rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full transition-all ${progress === 100 ? 'bg-green-600' : progress > 0 ? 'bg-primary' : 'bg-muted'
                                                                }`}
                                                            style={{ width: `${progress}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-xs font-medium text-foreground">{progress}%</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {progress === 100 ? (
                                                    <Badge variant="secondary" className="bg-green-50 text-green-700 hover:bg-green-100 font-normal gap-1">
                                                        <CheckCircle2 size={12} /> Complete
                                                    </Badge>
                                                ) : progress > 0 ? (
                                                    <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200 font-normal gap-1">
                                                        <Clock size={12} /> In Progress
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="border-border text-muted-foreground font-normal gap-1">
                                                        <FileText size={12} /> Not Started
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <Button
                                                    onClick={() => handleViewDetails(profile)}
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 gap-2 hover:bg-muted"
                                                >
                                                    <Eye size={14} /> View Details
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* View Details Dialog */}
            <Dialog open={viewDialog.open} onOpenChange={(open) => setViewDialog({ open, profile: null })}>
                <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold">Employee Profile Details</DialogTitle>
                    </DialogHeader>

                    {viewDialog.profile && (
                        <div className="space-y-6 mt-4">
                            {/* Employee Info */}
                            <Card className="p-6 bg-muted/20 border-border/50">
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold shrink-0">
                                        {viewDialog.profile.userId?.name?.charAt(0)?.toUpperCase() || 'U'}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-xl font-bold text-foreground">{viewDialog.profile.userId?.name || 'N/A'}</h3>
                                        <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                                            <span className="flex items-center gap-1.5">
                                                <Mail size={14} /> {viewDialog.profile.userId?.email || 'N/A'}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                <Briefcase size={14} /> {viewDialog.profile.userId?.department || 'N/A'}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                <User size={14} /> {viewDialog.profile.userId?.employeeId || 'N/A'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </Card>

                            {/* Profile Sections */}
                            <div>
                                <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                                    <FileText size={16} /> Profile Information
                                </h4>

                                <div className="space-y-3">
                                    {categories.map((cat) => {
                                        const isLocked = viewDialog.profile.lockedCategories?.includes(cat.categoryName);
                                        const categoryValues = viewDialog.profile.values || {};
                                        const fields = cat.fields || [];

                                        return (
                                            <Card key={cat._id} className="p-4 border-border/50">
                                                <div className="flex items-center justify-between mb-3">
                                                    <h5 className="font-semibold text-foreground">{cat.categoryName}</h5>
                                                    {isLocked ? (
                                                        <Badge variant="secondary" className="bg-green-50 text-green-700 font-normal gap-1">
                                                            <CheckCircle2 size={12} /> Verified
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="border-orange-200 text-orange-600 bg-orange-50 font-normal">
                                                            Pending
                                                        </Badge>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
                                                    {fields.map((field) => (
                                                        <div key={field.key} className={field.type === 'textarea' || field.key.toLowerCase().includes('address') ? 'md:col-span-2' : ''}>
                                                            <p className="text-xs text-muted-foreground mb-1">{field.label}</p>
                                                            <p className="text-sm text-foreground font-medium">
                                                                {categoryValues[field.key] || <span className="text-muted-foreground italic">Not provided</span>}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
