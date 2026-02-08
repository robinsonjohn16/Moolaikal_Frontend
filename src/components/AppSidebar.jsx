import { useState, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Home,
  Users,
  FileText,
  Clock,
  CalendarX2,
  DollarSign,
  Zap,
  BarChart3,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  UserCircle,
  ClipboardCheck,
  Shield,
  Calendar,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const commonMenuItems = [
  { label: 'Dashboard', href: '/dashboard', icon: Home },
  {
    label: 'My Profile',
    icon: UserCircle,
    submenu: [
      { label: 'Profile Hub', href: '/profiles/hub' },
      { label: 'Request Edit', href: '/profiles/request-edit' },
    ],
  },
  {
    label: 'Attendance',
    icon: Clock,
    submenu: [
      { label: 'Punch In/Out', href: '/attendance/punch' },
      { label: 'My Attendance', href: '/attendance/my-attendance' },
    ],
  },
  { label: 'Leave', href: '/leave/apply', icon: CalendarX2 },
  { label: 'My Payslips', href: '/payroll/my-payslips', icon: DollarSign },
];

const adminMenuItems = [
  {
    label: 'People Management',
    icon: Users,
    submenu: [
      { label: 'User Management', href: '/people/users' },
      { label: 'Organization Chart', href: '/people/org-chart' },
    ],
  },
  {
    label: 'Profile Admin',
    icon: FileText,
    submenu: [
      { label: 'Form Builder', href: '/form-builder' },
      { label: 'Employee Profiles', href: '/profiles/employee-profiles' },
      { label: 'Field Requests', href: '/profiles/field-requests' },
    ],
  },
  {
    label: 'Attendance Admin',
    icon: ClipboardCheck,
    submenu: [
      { label: 'Attendance Dashboard', href: '/attendance/dashboard' },
      { label: 'Review & Corrections', href: '/attendance/review' },
    ],
  },
  {
    label: 'Leave Admin',
    icon: CalendarX2,
    submenu: [{ label: 'Leave Types', href: '/leave/types' }],
  },
  {
    label: 'Payroll Admin',
    icon: DollarSign,
    submenu: [
      { label: 'Generate Payroll', href: '/payroll/generate' },
      { label: 'Payroll Run', href: '/payroll/run' },
    ],
  },
  { label: 'Approvals', href: '/approvals', icon: Shield },
  {
    label: 'Operations',
    icon: Zap,
    submenu: [{ label: 'Shift Management', href: '/operations/shifts' }],
  },
  {
    label: 'Audit & Compliance',
    icon: BarChart3,
    submenu: [
      { label: 'Audit Log', href: '/audit/log' },
    ],
  },
];

export function AppSidebar({ isOpen, onOpenChange, isCollapsed, onToggleCollapsed }) {
  const [expandedMenus, setExpandedMenus] = useState(['']);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, organization, logout } = useAuth();
  const isAdminRole = ['hr', 'manager', 'admin'].includes(user?.role);
  const canViewAudit = !!(user?.canViewAudit && user?.auditEnabled);

  const menuItems = useMemo(() => {
    const base = isAdminRole
      ? [...commonMenuItems, { type: 'divider', label: 'Administration' }, ...adminMenuItems]
      : commonMenuItems;
    if (!isAdminRole) return base;
    return base.map((item) => {
      if (item.submenu && item.label === 'Audit & Compliance') {
        return {
          ...item,
          submenu: item.submenu.filter((s) => s.href !== '/audit/log' || canViewAudit),
        };
      }
      return item;
    });
  }, [isAdminRole, canViewAudit]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const toggleExpanded = (label) => {
    setExpandedMenus((prev) =>
      prev.includes(label) ? prev.filter((m) => m !== label) : [...prev, label]
    );
  };

  const isActive = (href) => href && (location.pathname === href || location.pathname.startsWith(href + '/'));

  const wrapWithTooltip = (child, label) =>
    isCollapsed ? (
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>{child}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={8} className="bg-popover text-popover-foreground border">
          {label}
        </TooltipContent>
      </Tooltip>
    ) : (
      child
    );

  return (
    <TooltipProvider delayDuration={0}>
      <button
        type="button"
        onClick={() => onOpenChange(!isOpen)}
        className="fixed top-4 left-4 z-50 md:hidden p-2 hover:bg-secondary rounded-lg transition-colors"
        aria-label="Toggle sidebar"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          role="presentation"
          onClick={() => onOpenChange(false)}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 h-screen border-r border-sidebar-border transition-all duration-300 z-40 flex flex-col bg-sidebar',
          'md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          isCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {/* Logo / brand */}
        <div className={cn('border-b border-sidebar-border shrink-0 flex items-center', isCollapsed ? 'justify-center p-3' : 'p-5')}>
          <Link to="/dashboard" className={cn('flex items-center gap-3', isCollapsed && 'justify-center')}>
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
              <span className="text-white font-bold text-sm">VB</span>
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-sidebar-foreground truncate">Violet Bloom</h1>
                {organization?.name && (
                  <p className="text-xs text-muted-foreground truncate max-w-[140px]">{organization.name}</p>
                )}
              </div>
            )}
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <nav className={cn('space-y-0.5', isCollapsed ? 'p-2' : 'p-3')}>
            {menuItems.map((item, index) => {
              if (item.type === 'divider') {
                if (isCollapsed) return <div key={`div-${index}`} className="my-2 border-t border-sidebar-border" />;
                return (
                  <div key={`divider-${index}`} className="pt-4 pb-2">
                    <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {item.label}
                    </p>
                  </div>
                );
              }

              if (item.submenu) {
                if (isCollapsed) {
                  const hasActive = item.submenu.some((s) => isActive(s.href));
                  return (
                    <div key={item.label} className="py-0.5">
                      <DropdownMenu>
                        <Tooltip delayDuration={0}>
                          <TooltipTrigger asChild>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className={cn(
                                  'w-full flex items-center justify-center rounded-lg p-2.5 transition-colors',
                                  hasActive ? 'bg-sidebar-accent text-sidebar-foreground' : 'hover:bg-sidebar-accent text-sidebar-foreground'
                                )}
                              >
                                <item.icon size={20} className="text-sidebar-primary shrink-0" />
                              </button>
                            </DropdownMenuTrigger>
                          </TooltipTrigger>
                          <TooltipContent side="right" sideOffset={8} className="bg-popover text-popover-foreground border">
                            {item.label}
                          </TooltipContent>
                        </Tooltip>
                        <DropdownMenuContent side="right" align="start" sideOffset={4} className="min-w-[180px]">
                          {item.submenu.map((subitem) => (
                            <DropdownMenuItem key={subitem.href} asChild>
                              <Link
                                to={subitem.href}
                                className={cn(
                                  'cursor-pointer',
                                  isActive(subitem.href) && 'bg-accent font-medium'
                                )}
                              >
                                {subitem.label}
                              </Link>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  );
                }
                return (
                  <div key={item.label}>
                    <button
                      type="button"
                      onClick={() => toggleExpanded(item.label)}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <item.icon size={18} className="text-sidebar-primary shrink-0" />
                        <span className="text-sm font-medium truncate">{item.label}</span>
                      </div>
                      <ChevronDown
                        size={16}
                        className={cn(
                          'shrink-0 transition-transform text-muted-foreground',
                          expandedMenus.includes(item.label) && 'rotate-180'
                        )}
                      />
                    </button>
                    {expandedMenus.includes(item.label) && (
                      <div className="ml-4 pl-4 border-l border-sidebar-border space-y-0.5 mt-0.5">
                        {item.submenu.map((subitem) => (
                          <Link
                            key={subitem.href}
                            to={subitem.href}
                            className={cn(
                              'block px-3 py-2 rounded-lg text-sm transition-colors',
                              isActive(subitem.href)
                                ? 'bg-sidebar-accent text-sidebar-foreground font-medium'
                                : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground'
                            )}
                          >
                            {subitem.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              const link = (
                <Link
                  to={item.href || '#'}
                  className={cn(
                    'flex items-center rounded-lg text-sidebar-foreground transition-colors',
                    isCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5',
                    isActive(item.href) ? 'bg-sidebar-accent font-medium' : 'hover:bg-sidebar-accent'
                  )}
                >
                  <item.icon size={isCollapsed ? 20 : 18} className="text-sidebar-primary shrink-0" />
                  {!isCollapsed && <span className="text-sm font-medium">{item.label}</span>}
                </Link>
              );
              return <div key={item.label}>{wrapWithTooltip(link, item.label)}</div>;
            })}
          </nav>
        </div>

        {/* Collapse toggle (desktop) + User + Logout */}
        <div className={cn('border-t border-sidebar-border shrink-0', isCollapsed ? 'p-2' : 'p-3')}>
          {!isCollapsed && user && (
            <div className="flex items-center gap-3 px-3 py-2 mb-1 min-w-0">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 text-primary text-xs font-semibold">
                {user?.name?.slice(0, 2)?.toUpperCase() || user?.email?.slice(0, 2)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {user?.name || user?.email}
                </p>
                <p className="text-xs text-muted-foreground capitalize">{user?.role || 'Employee'}</p>
              </div>
            </div>
          )}
          <div className={cn('flex gap-1', isCollapsed && 'flex-col')}>
            <button
              type="button"
              onClick={onToggleCollapsed}
              className={cn(
                'hidden md:flex items-center justify-center rounded-lg p-2.5 hover:bg-sidebar-accent text-sidebar-foreground transition-colors',
                isCollapsed ? 'w-full' : 'w-full gap-2'
              )}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight size={20} className="text-muted-foreground" />
              ) : (
                <>
                  <ChevronLeft size={18} className="text-muted-foreground" />
                  <span className="text-sm font-medium">Collapse</span>
                </>
              )}
            </button>
            {wrapWithTooltip(
              <button
                type="button"
                onClick={handleLogout}
                className={cn(
                  'flex items-center rounded-lg hover:bg-destructive/10 text-destructive transition-colors',
                  isCollapsed ? 'justify-center p-2.5 w-full' : 'w-full gap-3 px-3 py-2.5'
                )}
              >
                <LogOut size={isCollapsed ? 20 : 18} className="shrink-0" />
                {!isCollapsed && <span className="text-sm font-medium">Logout</span>}
              </button>,
              'Logout'
            )}
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
