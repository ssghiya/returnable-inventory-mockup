import { useState } from 'react';
import { Download, ListFilter } from 'lucide-react';
import { Action, LoanTable, SearchBox } from './components';
import { matchesLoan, outstanding, overdueDays, personDepartmentName, SAMPLE_DAY, type DemoState, type Loan, type RegisterFilter } from './previewData';

export function Register({ state, loans, initialFilter, initialSearch, departmentName, onReturn }: {
  state: DemoState; loans: Loan[]; initialFilter: RegisterFilter; initialSearch: string;
  departmentName: string; onReturn: (id: string) => void;
}) {
  const [filter, setFilter] = useState(initialFilter);
  const [search, setSearch] = useState(initialSearch);
  const [period, setPeriod] = useState('all');
  const filters: { id: RegisterFilter; label: string; test: (loan: Loan) => boolean }[] = [
    { id: 'all', label: 'All issues', test: () => true },
    { id: 'outstanding', label: 'Outstanding', test: (loan) => outstanding(loan) > 0 },
    { id: 'overdue', label: 'Overdue', test: (loan) => overdueDays(loan) > 0 },
    { id: 'returned', label: 'Returned', test: (loan) => outstanding(loan) === 0 },
  ];
  const filtered = loans.filter((loan) => filters.find((entry) => entry.id === filter)!.test(loan) && matchesLoan(loan, state, search) && (period !== 'today' || loan.issuedOn === SAMPLE_DAY));
  const balance = filtered.reduce((sum, loan) => sum + outstanding(loan), 0);

  const exportCsv = () => {
    const cell = (value: string | number) => {
      const raw = String(value);
      const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replaceAll('"', '""')}"`;
    };
    const rows: (string | number)[][] = [
      ['Issuing department', 'Slip', 'Person ID', 'Person name', 'Person department', 'Item', 'Qty issued', 'Qty returned', 'Balance', 'Issue date', 'Due date', 'Days overdue'],
      ...filtered.map((loan) => {
        const person = state.people.find((entry) => entry.id === loan.personId)!;
        return [departmentName, loan.slip, person.code, person.name, personDepartmentName(person), state.items.find((item) => item.id === loan.itemId)!.name, loan.issued, loan.returned, outstanding(loan), loan.issuedOn, loan.dueOn, overdueDays(loan)];
      }),
    ];
    const url = URL.createObjectURL(new Blob(['\uFEFF', rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${departmentName.toLowerCase().replaceAll(' ', '-')}-sample-register.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <section className="ir-panel ir-screen">
    <div className="ir-register-tabs" aria-label="Register status filters">{filters.map((entry) => <button key={entry.id} aria-pressed={filter === entry.id} className={filter === entry.id ? 'is-active' : ''} onClick={() => setFilter(entry.id)}>{entry.label}<span>{loans.filter(entry.test).length}</span></button>)}</div>
    <div className="ir-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search person, item or slip number…" /><label className="ir-select-with-icon"><ListFilter size={16} /><select aria-label="Issue date range" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="all">All issue dates</option><option value="today">Issued today</option></select></label><Action variant="secondary" onClick={exportCsv}><Download size={16} />Export CSV</Action></div>
    <LoanTable loans={filtered} state={state} onReturn={onReturn} />
    <div className="ir-table-footer"><span>{filtered.length} issue {filtered.length === 1 ? 'line' : 'lines'} · <strong>{balance} units outstanding</strong></span><span>Sample day: 23 Dec 2026</span></div>
  </section>;
}
