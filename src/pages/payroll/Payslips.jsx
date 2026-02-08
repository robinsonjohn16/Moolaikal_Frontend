import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  CreditCard,
  Download,
  FileText,
  TrendingUp,
  Calendar,
  DollarSign,
  Eye,
} from 'lucide-react';

const payslips = [
  { id: 1, month: 'January 2025', amount: 4500, netPay: 3825, deductions: 675, status: 'paid', date: '2025-01-31' },
  { id: 2, month: 'December 2024', amount: 4500, netPay: 3825, deductions: 675, status: 'paid', date: '2024-12-31' },
  { id: 3, month: 'November 2024', amount: 4500, netPay: 3825, deductions: 675, status: 'paid', date: '2024-11-30' },
  { id: 4, month: 'October 2024', amount: 4500, netPay: 3825, deductions: 675, status: 'paid', date: '2024-10-31' },
  { id: 5, month: 'September 2024', amount: 4500, netPay: 3825, deductions: 675, status: 'paid', date: '2024-09-30' },
  { id: 6, month: 'August 2024', amount: 4500, netPay: 3825, deductions: 675, status: 'paid', date: '2024-08-31' },
];

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export default function Payslips() {
  const [selectedYear, setSelectedYear] = useState('2025');
  
  const annualGross = payslips.reduce((sum, p) => sum + p.amount, 0);
  const annualNet = payslips.reduce((sum, p) => sum + p.netPay, 0);
  const annualDeductions = payslips.reduce((sum, p) => sum + p.deductions, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Payslips</h1>
          <p className="text-muted-foreground mt-1">View your salary and payment history</p>
        </div>
        <Button variant="outline" className="gap-2">
          <Download size={18} />
          Download All
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <DollarSign size={20} className="text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Annual Gross</p>
              <p className="text-xl font-bold text-foreground">{formatCurrency(annualGross)}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Annual Net</p>
              <p className="text-xl font-bold text-foreground">{formatCurrency(annualNet)}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <CreditCard size={20} className="text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Deductions</p>
              <p className="text-xl font-bold text-foreground">{formatCurrency(annualDeductions)}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-accent/10 rounded-lg">
              <Calendar size={20} className="text-accent" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Pay Periods</p>
              <p className="text-xl font-bold text-foreground">{payslips.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Current Month Summary */}
      <Card className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Latest Payslip</h2>
            <p className="text-sm text-muted-foreground">{payslips[0]?.month}</p>
          </div>
          <Button variant="outline" size="sm" className="gap-2">
            <Download size={14} />
            Download PDF
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Gross Salary</p>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(payslips[0]?.amount || 0)}</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Deductions</p>
            <p className="text-2xl font-bold text-orange-600">-{formatCurrency(payslips[0]?.deductions || 0)}</p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <p className="text-sm text-green-700 mb-1">Net Pay</p>
            <p className="text-2xl font-bold text-green-700">{formatCurrency(payslips[0]?.netPay || 0)}</p>
          </div>
        </div>
      </Card>

      {/* Payslips Table */}
      <Card>
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">Payment History</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Month</TableHead>
              <TableHead>Gross</TableHead>
              <TableHead>Deductions</TableHead>
              <TableHead>Net Pay</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payslips.map((slip) => (
              <TableRow key={slip.id}>
                <TableCell className="font-medium">{slip.month}</TableCell>
                <TableCell>{formatCurrency(slip.amount)}</TableCell>
                <TableCell className="text-orange-600">-{formatCurrency(slip.deductions)}</TableCell>
                <TableCell className="font-semibold text-green-600">{formatCurrency(slip.netPay)}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="bg-green-100 text-green-700">
                    Paid
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{slip.date}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon-sm">
                      <Eye size={14} />
                    </Button>
                    <Button variant="ghost" size="icon-sm">
                      <Download size={14} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Deduction Breakdown */}
      <Card className="p-5">
        <h2 className="text-lg font-semibold text-foreground mb-4">Deduction Breakdown</h2>
        <div className="space-y-3">
          {[
            { name: 'Income Tax', amount: 450, percentage: 10 },
            { name: 'Social Security', amount: 135, percentage: 3 },
            { name: 'Health Insurance', amount: 90, percentage: 2 },
          ].map((item) => (
            <div key={item.name} className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium text-foreground">{item.name}</span>
                  <span className="text-sm font-semibold text-foreground">{formatCurrency(item.amount)}</span>
                </div>
                <div className="w-full h-2 bg-secondary rounded overflow-hidden">
                  <div
                    className="h-full bg-orange-400 transition-all"
                    style={{ width: `${item.percentage * 5}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
