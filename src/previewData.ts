import peopleData from './data/people.json';
import itemsData from './data/items.json';
import loansData from './data/loans.json';
import returnsData from './data/returns.json';

export type DepartmentId = 'central-store' | 'mechanical' | 'museum';
export type Screen = 'overview' | 'items' | 'issue' | 'returns' | 'register' | 'people';
export type RegisterFilter = 'all' | 'outstanding' | 'overdue' | 'returned';

export const DEPARTMENTS: { id: DepartmentId; name: string; code: string }[] = [
  { id: 'central-store', name: 'Central Store', code: 'CS' },
  { id: 'mechanical', name: 'Mechanical', code: 'ME' },
  { id: 'museum', name: 'Museum', code: 'MU' },
];

// A fixed sample day makes the mock's dates and overdue examples reproducible.
export const SAMPLE_DAY = '2026-12-23';
export const formatDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', {
  day: '2-digit', month: 'short', timeZone: 'UTC',
});

export type Item = {
  id: string;
  departmentId: DepartmentId;
  code: string;
  name: string;
  category: string;
  unit: string;
  total: number;
  quarantine: number;
};

export type Person = {
  id: string;
  code: string;
  name: string;
  homeDepartmentId: DepartmentId;
  supervisor: string;
  photo?: string;
};

export const personDepartmentName = (person: Person) =>
  DEPARTMENTS.find((department) => department.id === person.homeDepartmentId)?.name ?? 'Not assigned';

export type Loan = {
  id: string;
  departmentId: DepartmentId;
  slip: string;
  personId: string;
  itemId: string;
  issued: number;
  returned: number;
  issuedOn: string;
  dueOn: string;
  notes: string;
};

export type ReturnRecord = {
  id: string;
  loanId: string;
  quantity: number;
  condition: 'good' | 'damaged';
  date: string;
};

export type DemoState = {
  items: Item[];
  people: Person[];
  loans: Loan[];
  returns: ReturnRecord[];
};

export const outstanding = (loan: Loan) => loan.issued - loan.returned;
export const overdueDays = (loan: Loan) => outstanding(loan) > 0
  ? Math.max(0, Math.round((Date.parse(`${SAMPLE_DAY}T12:00:00Z`) - Date.parse(`${loan.dueOn}T12:00:00Z`)) / 86_400_000))
  : 0;
export const heldQuantity = (itemId: string, loans: Loan[]) =>
  loans.filter((loan) => loan.itemId === itemId).reduce((sum, loan) => sum + outstanding(loan), 0);
export const availableQuantity = (item: Item, loans: Loan[]) => item.total - item.quarantine - heldQuantity(item.id, loans);
export const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('');

export function createDemoState(): DemoState {
  return structuredClone({
    people: peopleData,
    items: itemsData,
    loans: loansData,
    returns: returnsData,
  }) as DemoState;
}

export function matchesLoan(loan: Loan, state: DemoState, search: string) {
  const query = search.trim().toLowerCase();
  const exactPerson = query ? state.people.find((person) => person.code.toLowerCase() === query) : undefined;
  if (exactPerson) return loan.personId === exactPerson.id;
  const person = state.people.find((entry) => entry.id === loan.personId);
  const item = state.items.find((entry) => entry.id === loan.itemId);
  return `${person?.name} ${person?.code} ${person ? personDepartmentName(person) : ''} ${item?.name} ${loan.slip}`.toLowerCase().includes(query);
}
