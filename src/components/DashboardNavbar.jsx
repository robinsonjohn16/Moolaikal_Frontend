import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Menu, LogOut, User, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const PATH_LABELS = {
  dashboard: 'Dashboard',
  people: 'People',
  users: 'User Management',
  'org-chart': 'Organization Chart',
  profiles: 'Profile',
  hub: 'Profile Hub',
  'request-edit': 'Request Edit',
  'employee-profiles': 'Employee Profiles',
  'unlock-requests': 'Edit Requests',
  'field-requests': 'Field Requests',
  form: 'Form',
  attendance: 'Attendance',
  punch: 'Punch In/Out',
  'my-attendance': 'My Attendance',
  review: 'Review & Corrections',
  leave: 'Leave',
  apply: 'Apply Leave',
  types: 'Leave Types',
  approvals: 'Approvals',
  payroll: 'Payroll',
  payslips: 'Payslips',
  operations: 'Operations',
  shifts: 'Shift Management',
  audit: 'Audit',
  log: 'Audit Log',
  announcements: 'Announcements',
  'form-builder': 'Form Builder',
};

function pathToBreadcrumbs(pathname) {
  if (!pathname || pathname === '/') return [{ path: '/dashboard', label: 'Dashboard' }];
  const segments = pathname.split('/').filter(Boolean);
  const items = [{ path: '/dashboard', label: 'Dashboard' }];
  let acc = '';
  for (const seg of segments) {
    acc += `/${seg}`;
    let label = PATH_LABELS[seg];
    if (!label) {
      if (seg === 'dashboard' && acc.startsWith('/attendance')) label = 'Attendance Dashboard';
      else label = seg.replace(/-/g, ' ');
    }
    items.push({ path: acc, label });
  }
  return items;
}

export function DashboardNavbar({ onMenuClick, sidebarCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, organization, logout } = useAuth();
  const breadcrumbs = pathToBreadcrumbs(location.pathname);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-20 flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60',
        sidebarCollapsed ? 'md:pl-4' : 'md:pl-6'
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 md:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu size={20} />
      </Button>

      <Breadcrumb className="flex-1 overflow-hidden">
        <BreadcrumbList>
          {breadcrumbs.map((item, i) => (
            <span key={item.path} className="flex items-center gap-1.5">
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {i === breadcrumbs.length - 1 ? (
                  <BreadcrumbPage className="font-medium text-foreground truncate max-w-[180px] sm:max-w-none">
                    {item.label}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={item.path}>{item.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </span>
          ))}
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-2 shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 pl-2 pr-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 text-primary text-xs font-semibold">
                {user?.name?.slice(0, 2)?.toUpperCase() || user?.email?.slice(0, 2)?.toUpperCase() || 'U'}
              </div>
              <span className="hidden sm:inline text-sm font-medium truncate max-w-[120px]">
                {user?.name || user?.email}
              </span>
              <ChevronDown size={16} className="text-muted-foreground shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{user?.name || 'User'}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
                {user?.role && (
                  <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                )}
                {organization?.name && (
                  <p className="text-xs text-muted-foreground truncate">{organization.name}</p>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/profiles/hub" className="flex items-center gap-2 cursor-pointer">
                <User size={14} /> My profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive focus:bg-destructive/10"
            >
              <LogOut size={14} className="mr-2" /> Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
