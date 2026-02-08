import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Layers, PlusCircle, ArrowRight, DollarSign, TrendingDown, FileText } from 'lucide-react';

const DEFAULT_EARNINGS = [
  { name: 'Basic', description: 'Base salary', type: 'earning' },
  { name: 'House Rent Allowance', description: 'HRA', type: 'earning' },
  { name: 'Special Allowance', description: 'Other allowances', type: 'earning' },
  { name: 'Transport Allowance', description: 'Conveyance', type: 'earning' },
  { name: 'Medical Allowance', description: 'Medical reimbursement', type: 'earning' },
  { name: 'Performance Bonus', description: 'Variable pay', type: 'earning' },
];

const DEFAULT_DEDUCTIONS = [
  { name: 'Provident Fund', description: 'PF contribution', type: 'deduction' },
  { name: 'Income Tax', description: 'TDS / Income tax', type: 'deduction' },
  { name: 'Professional Tax', description: 'PT', type: 'deduction' },
  { name: 'Loss of Pay', description: 'LOP for absent days', type: 'deduction' },
  { name: 'Other Deductions', description: 'Advances, etc.', type: 'deduction' },
];

export default function SalaryStructure() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Layers className="h-7 w-7 text-primary" />
            Salary Structure
          </h1>
          <p className="text-muted-foreground mt-1">
            Standard salary components used in payroll. Use these when adding earnings and deductions in Generate Payroll.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/payroll/generate">
            <PlusCircle size={18} />
            Generate Payroll
            <ArrowRight size={16} />
          </Link>
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <div className="p-4 border-b border-border flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
              <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Earnings</h2>
              <p className="text-sm text-muted-foreground">Components that add to gross pay</p>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Component</TableHead>
                <TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {DEFAULT_EARNINGS.map((row) => (
                <TableRow key={row.name}>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell className="text-muted-foreground">{row.description}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card>
          <div className="p-4 border-b border-border flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <TrendingDown className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Deductions</h2>
              <p className="text-sm text-muted-foreground">Components that reduce net pay</p>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Component</TableHead>
                <TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {DEFAULT_DEDUCTIONS.map((row) => (
                <TableRow key={row.name}>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell className="text-muted-foreground">{row.description}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>

      <Card className="p-5 border-primary/20 bg-primary/5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10">
            <FileText className="h-8 w-8 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground">Run payroll</h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Create or edit payslips for a month, add deductions and bonuses per employee, then generate final payslips.
            </p>
          </div>
          <Button asChild>
            <Link to="/payroll/generate" className="gap-2">
              Open Generate Payroll
              <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
