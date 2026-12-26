import { ArrowDownLeft, ArrowRight, ArrowUpRight, CheckCircle2, Clock3, Package, ShieldAlert, Users } from 'lucide-react';
import { Action, Avatar, LoanTable } from './components';
import { availableQuantity, formatDay, outstanding, overdueDays, personDepartmentName, SAMPLE_DAY, type DemoState, type DepartmentId, type RegisterFilter, type Screen } from './previewData';

export function Overview({ state, departmentId, onNavigate, onReturn }: {
  state: DemoState;
  departmentId: DepartmentId;
  onNavigate: (screen: Screen, filter?: RegisterFilter) => void;
  onReturn: (personId: string) => void;
}) {
  const items = state.items.filter((item) => item.departmentId === departmentId);
  const loans = state.loans.filter((loan) => loan.departmentId === departmentId);
  const open = loans.filter((loan) => outstanding(loan) > 0);
  const overdue = open.filter((loan) => overdueDays(loan) > 0);
  const due = open.filter((loan) => loan.dueOn === SAMPLE_DAY);
  const available = items.reduce((sum, item) => sum + availableQuantity(item, loans), 0);
  const withPeople = open.reduce((sum, loan) => sum + outstanding(loan), 0);
  const received = state.returns.filter((entry) => entry.date === SAMPLE_DAY && loans.some((loan) => loan.id === entry.loanId)).reduce((sum, entry) => sum + entry.quantity, 0);
  const issuedToday = loans.filter((loan) => loan.issuedOn === SAMPLE_DAY).reduce((sum, loan) => sum + loan.issued, 0);
  const metrics = [
    { title: 'Available to issue', value: available, detail: `Across ${items.length} item types`, icon: Package, tone: 'blue', action: () => onNavigate('items') },
    { title: 'With labourers', value: withPeople, detail: `${new Set(open.map((loan) => loan.personId)).size} people holding items`, icon: Users, tone: 'violet', action: () => onNavigate('register', 'outstanding') },
    { title: 'Due today', value: due.reduce((sum, loan) => sum + outstanding(loan), 0), detail: `${due.length} issue lines to follow up`, icon: Clock3, tone: 'amber', action: () => onNavigate('register', 'outstanding') },
    { title: 'Overdue items', value: overdue.reduce((sum, loan) => sum + outstanding(loan), 0), detail: `${overdue.length} issue lines need attention`, icon: ShieldAlert, tone: 'red', action: () => onNavigate('register', 'overdue') },
  ];

  return <div className="ir-screen">
    <div className="ir-metrics">{metrics.map(({ title, value, detail, icon: Icon, tone, action }) =>
      <button className={`ir-metric ir-metric-${tone}`} key={title} onClick={action}>
        <div className="ir-between"><span>{title}</span><span className={`ir-icon-tile ir-tint-${tone}`}><Icon size={19} /></span></div>
        <strong>{value}<small> units</small></strong>
        <div className="ir-between"><p>{detail}</p><ArrowUpRight size={15} /></div>
      </button>,
    )}</div>

    <div className="ir-day-strip">
      <span className="ir-day-label"><span className="ir-live-dot" />Today at the store</span>
      <span><ArrowUpRight size={16} /><strong>{issuedToday}</strong> units issued</span>
      <span><ArrowDownLeft size={16} /><strong>{received}</strong> units returned</span>
      <button onClick={() => onNavigate('register')}>Open register <ArrowRight size={15} /></button>
    </div>

    <div className="ir-overview-grid">
      <section className="ir-panel">
        <div className="ir-panel-heading"><h2>Needs attention <span className="ir-count ir-count-red">{overdue.length}</span></h2><Clock3 size={19} className="ir-muted" /></div>
        <div className="ir-attention-list">
          {overdue.length === 0 && <div className="ir-all-clear"><CheckCircle2 size={28} /><h3>All caught up</h3><p>There are no overdue items in this department.</p></div>}
          {overdue.slice(0, 3).map((loan) => {
            const person = state.people.find((entry) => entry.id === loan.personId)!;
            const item = items.find((entry) => entry.id === loan.itemId)!;
            return <div className="ir-attention-row" key={loan.id}>
              <Avatar name={person.name} photo={person.photo} />
              <div className="ir-grow"><strong>{person.name}</strong><small className="ir-person-home">{personDepartmentName(person)}</small><p>{item.name} <span>× {outstanding(loan)}</span></p><small className="ir-danger-text">{overdueDays(loan)} days overdue · Due {formatDay(loan.dueOn)}</small></div>
              <Action variant="secondary" onClick={() => onReturn(person.id)}>Receive<ArrowDownLeft size={14} /></Action>
            </div>;
          })}
        </div>
        <button className="ir-panel-link" onClick={() => onNavigate('register', 'overdue')}>View overdue register <ArrowRight size={15} /></button>
      </section>

      <section className="ir-panel">
        <div className="ir-panel-heading"><h2>Stock at a glance</h2><Package size={19} className="ir-muted" /></div>
        <div className="ir-stock-bars">{items.slice(0, 4).map((item) => {
          const remaining = availableQuantity(item, loans);
          return <div className="ir-stock-bar" key={item.id}>
            <div className="ir-between"><strong>{item.name}</strong><span><b>{remaining}</b> / {item.total} <small>{item.unit}</small></span></div>
            <div className="ir-track"><span style={{ width: `${item.total ? remaining / item.total * 100 : 0}%` }} /></div>
          </div>;
        })}</div>
        <button className="ir-panel-link" onClick={() => onNavigate('items')}>View all department items <ArrowRight size={15} /></button>
      </section>
    </div>

    <section className="ir-panel">
      <div className="ir-panel-heading"><h2>Outstanding issues <span className="ir-count">{open.length}</span></h2><Action variant="quiet" onClick={() => onNavigate('register', 'outstanding')}>View all<ArrowRight size={15} /></Action></div>
      <LoanTable loans={open.slice(0, 4)} state={state} onReturn={onReturn} compact />
      <div className="ir-table-footer">{Math.min(open.length, 4)} of {open.length} outstanding issue lines</div>
    </section>
  </div>;
}
