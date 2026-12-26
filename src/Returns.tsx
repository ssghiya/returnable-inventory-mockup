import { useState, type FormEvent } from 'react';
import { ArrowDownLeft, CheckCheck, CheckCircle2, PackageCheck, ShieldAlert } from 'lucide-react';
import { Action, Avatar, EmptyState, SearchBox, Status } from './components';
import { formatDay, outstanding, personDepartmentName, SAMPLE_DAY, type DemoState, type Loan, type ReturnRecord } from './previewData';

export type ReturnDraft = Omit<ReturnRecord, 'id'>;

export function Returns({ state, loans, initialPersonId, onRecord }: {
  state: DemoState; loans: Loan[]; initialPersonId: string; onRecord: (returns: ReturnDraft[]) => void;
}) {
  const peopleWithItems = state.people.filter((person) => loans.some((loan) => loan.personId === person.id && outstanding(loan) > 0));
  const [personId, setPersonId] = useState(initialPersonId || peopleWithItems[0]?.id || '');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState(SAMPLE_DAY);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [conditions, setConditions] = useState<Record<string, 'good' | 'damaged'>>({});
  const [error, setError] = useState('');
  const person = state.people.find((entry) => entry.id === personId);
  const open = loans.filter((loan) => loan.personId === personId && outstanding(loan) > 0);
  const visiblePeople = peopleWithItems.filter((entry) => `${entry.name} ${entry.code} ${personDepartmentName(entry)}`.toLowerCase().includes(search.trim().toLowerCase()));
  const selected = open.filter((loan) => Number(quantities[loan.id]) > 0);
  const total = selected.reduce((sum, loan) => sum + Number(quantities[loan.id]), 0);
  const damaged = selected.filter((loan) => conditions[loan.id] === 'damaged').reduce((sum, loan) => sum + Number(quantities[loan.id]), 0);
  const remaining = open.reduce((sum, loan) => sum + outstanding(loan), 0);

  const save = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!selected.length) return setError('Enter a return quantity for at least one item.');
    if (!date || date > SAMPLE_DAY) return setError('Choose a return date on or before the sample day.');
    for (const loan of open) {
      const quantity = Number(quantities[loan.id] || 0);
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > outstanding(loan)) return setError('Return quantities must be whole numbers within the outstanding balance.');
      if (quantity > 0 && date < loan.issuedOn) return setError('The return date cannot be before the original issue date.');
    }
    onRecord(selected.map((loan) => ({ loanId: loan.id, quantity: Number(quantities[loan.id]), condition: conditions[loan.id] || 'good', date })));
    setQuantities({});
    setConditions({});
  };

  return <div className="ir-return-layout ir-screen">
    <section className="ir-panel ir-return-people">
      <div className="ir-panel-heading"><h2>People</h2></div>
      <div className="ir-return-search"><SearchBox value={search} onChange={setSearch} placeholder="Name, ID or department" /></div>
      <div className="ir-person-options">{visiblePeople.map((entry) => {
        const balance = loans.filter((loan) => loan.personId === entry.id).reduce((sum, loan) => sum + outstanding(loan), 0);
        return <button key={entry.id} className={`ir-person-option ${entry.id === personId ? 'is-active' : ''}`} aria-pressed={entry.id === personId} onClick={() => { setPersonId(entry.id); setQuantities({}); setConditions({}); setError(''); }}>
          <Avatar name={entry.name} photo={entry.photo} small /><div><strong>{entry.name}</strong><small>{personDepartmentName(entry)} · {entry.code}</small></div><span>{balance}</span>
        </button>;
      })}</div>
      {!visiblePeople.length && <EmptyState title="No matching people" text="" />}
    </section>
    <form className="ir-return-main" onSubmit={save}>
      <section className="ir-panel">
        <div className="ir-return-person-header"><Avatar name={person?.name || '?'} photo={person?.photo} /><div className="ir-grow"><h2>{person?.name || 'Select person'}</h2><p>{person ? `${personDepartmentName(person)} · ${person.code}` : '—'}</p></div><span className="ir-pill ir-pill-blue">{remaining} units pending</span></div>
        <div className="ir-return-controls"><h3>Items</h3><Action variant="secondary" disabled={!open.length} onClick={() => { setQuantities(Object.fromEntries(open.map((loan) => [loan.id, String(outstanding(loan))]))); setConditions({}); }}><CheckCheck size={16} />Return all</Action></div>
        <div className="ir-return-lines">{open.map((loan) => {
          const item = state.items.find((entry) => entry.id === loan.itemId)!;
          return <article className={`ir-return-line ${Number(quantities[loan.id]) > 0 ? 'is-selected' : ''}`} key={loan.id}>
            <div className="ir-between"><div className="ir-return-item-name"><span className="ir-item-symbol"><PackageCheck size={20} /></span><div><strong>{item.name}</strong><small>{loan.slip} · Issued {formatDay(loan.issuedOn)}</small></div></div><Status loan={loan} /></div>
            <div className="ir-return-line-controls">
              <div className="ir-return-balances"><span>Issued <b>{loan.issued}</b></span><span>Returned <b>{loan.returned}</b></span><span>Pending <b>{outstanding(loan)}</b></span></div>
              <label className="ir-field">Returning<input aria-label={`Return quantity for ${item.name} on ${loan.slip}`} type="number" min="0" step="1" max={outstanding(loan)} placeholder="0" value={quantities[loan.id] ?? ''} onChange={(event) => setQuantities((current) => ({ ...current, [loan.id]: event.target.value }))} /></label>
              <label className="ir-field">Condition<select aria-label={`Return condition for ${item.name} on ${loan.slip}`} value={conditions[loan.id] || 'good'} onChange={(event) => setConditions((current) => ({ ...current, [loan.id]: event.target.value as 'good' | 'damaged' }))}><option value="good">Good</option><option value="damaged">Damaged</option></select></label>
            </div>
          </article>;
        })}</div>
        {!open.length && <div className="ir-all-clear"><CheckCircle2 size={28} /><h3>No pending items</h3></div>}
        <div className="ir-return-date"><label className="ir-field">Return date<input type="date" value={date} max={SAMPLE_DAY} required onChange={(event) => setDate(event.target.value)} /></label></div>
      </section>
      <section className="ir-panel ir-return-summary">
        <div className="ir-return-total"><span className="ir-icon-tile ir-tint-green"><ArrowDownLeft size={22} /></span><div><strong>{total} units</strong><span>Returned</span></div></div>
        <div className="ir-return-impact"><span><CheckCircle2 size={15} />{total - damaged} to stock</span><span className={damaged ? 'ir-danger-text' : ''}><ShieldAlert size={15} />{damaged} damaged</span></div>
        <Action type="submit" variant="success" disabled={!total}><CheckCheck size={17} />Confirm return</Action>
        {error && <p role="alert" className="ir-form-error">{error}</p>}
      </section>
    </form>
  </div>;
}
