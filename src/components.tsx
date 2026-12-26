import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, Clock3, Package, Search, X } from 'lucide-react';
import { formatDay, initials, outstanding, overdueDays, personDepartmentName, SAMPLE_DAY, type DemoState, type Loan } from './previewData';

export function Action({ children, variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'quiet' | 'success';
}) {
  return <button type="button" className={`ir-button ir-button-${variant} ${className}`} {...props}>{children}</button>;
}

export function Avatar({ name, small = false, photo }: { name: string; small?: boolean; photo?: string }) {
  return <span aria-hidden="true" className={`ir-avatar ${small ? 'ir-avatar-small' : ''}`}>{photo ? <img src={photo} alt="" /> : initials(name)}</span>;
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="ir-search"><Search size={17} /><input aria-label={placeholder} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></label>;
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="ir-empty"><Package size={30} /><h3>{title}</h3><p>{text}</p></div>;
}

export function Status({ loan }: { loan: Loan }) {
  const days = overdueDays(loan);
  if (outstanding(loan) === 0) return <span className="ir-pill ir-pill-green"><Check size={12} />Returned</span>;
  return <div className="ir-status-group">
    {days > 0
      ? <span className="ir-pill ir-pill-red"><Clock3 size={12} />Overdue {days}d</span>
      : loan.dueOn === SAMPLE_DAY
        ? <span className="ir-pill ir-pill-amber">Due today</span>
        : <span className="ir-pill ir-pill-blue">On loan</span>}
    {loan.returned > 0 && <span className="ir-partial">Partial return</span>}
  </div>;
}

export function LoanTable({ loans, state, onReturn, compact = false }: {
  loans: Loan[]; state: DemoState; onReturn: (personId: string) => void; compact?: boolean;
}) {
  if (compact) return <IssueRows loans={loans} state={state} compact onReturn={onReturn} />;
  const groups = new Map<string, Loan[]>();
  loans.forEach((loan) => groups.set(loan.personId, [...(groups.get(loan.personId) ?? []), loan]));
  if (!loans.length) return <EmptyState title="No issues to show" text="Try another filter, or issue an item to get started." />;
  return <div className="ir-person-groups">{[...groups].map(([personId, personLoans]) => {
    const person = state.people.find((entry) => entry.id === personId)!;
    const balance = personLoans.reduce((sum, loan) => sum + outstanding(loan), 0);
    return <section className="ir-panel ir-person-group" key={personId} aria-labelledby={`person-${personId}`}>
      <header className="ir-person-group-header">
        <Avatar name={person.name} photo={person.photo} />
        <div className="ir-grow"><h2 id={`person-${personId}`}>{person.name}</h2><p>{personDepartmentName(person)} · {person.code}</p></div>
        <span className="ir-group-total"><strong>{balance}</strong> units pending</span>
        {balance > 0 && <Action variant="secondary" onClick={() => onReturn(person.id)}>Receive return</Action>}
      </header>
      <IssueRows loans={personLoans} state={state} compact={false} onReturn={onReturn} />
    </section>;
  })}</div>;
}

function IssueRows({ loans, state, compact, onReturn }: { loans: Loan[]; state: DemoState; compact: boolean; onReturn: (personId: string) => void }) {
  if (!loans.length) return <EmptyState title="No issues to show" text="Try another filter, or issue an item to get started." />;
  return <>
    <div className="ir-table-scroll ir-desktop-table">
      <table className={`ir-table ${compact ? 'ir-table-compact' : ''}`}>
        <thead><tr>{compact && <th>Person</th>}<th>Item / Slip</th><th className="ir-number">Issued</th><th className="ir-number">Returned</th><th className="ir-number">Pending</th>{!compact && <th>Issued on</th>}<th>Due date</th><th>Status</th>{compact && <th><span className="ir-sr-only">Action</span></th>}</tr></thead>
        <tbody>{loans.map((loan) => {
          const person = state.people.find((entry) => entry.id === loan.personId)!;
          const item = state.items.find((entry) => entry.id === loan.itemId)!;
          return <tr key={loan.id}>
            {compact && <td><div className="ir-person-cell"><Avatar name={person.name} photo={person.photo} small /><div><strong>{person.name}</strong><small>{personDepartmentName(person)} · {person.code}</small></div></div></td>}
            <td><strong>{item.name}</strong><small>{loan.slip}</small></td>
            <td className="ir-number">{loan.issued}</td><td className="ir-number ir-muted">{loan.returned}</td>
            <td className="ir-number"><b className={outstanding(loan) ? 'ir-balance' : 'ir-muted'}>{outstanding(loan)}</b></td>
            {!compact && <td className="ir-date">{formatDay(loan.issuedOn)}</td>}
            <td className={`ir-date ${overdueDays(loan) ? 'ir-danger-text' : ''}`}>{formatDay(loan.dueOn)}</td>
            <td><Status loan={loan} /></td>
            {compact && <td><Action variant="quiet" onClick={() => onReturn(person.id)}>Return</Action></td>}
          </tr>;
        })}</tbody>
      </table>
    </div>
    <div className="ir-mobile-loans">{loans.map((loan) => {
      const person = state.people.find((entry) => entry.id === loan.personId)!;
      const item = state.items.find((entry) => entry.id === loan.itemId)!;
      return <article className="ir-loan-card" key={loan.id}>
        {compact && <div className="ir-between"><div><strong>{person.name}</strong><small>{personDepartmentName(person)} · {person.code}</small></div><Action variant="secondary" onClick={() => onReturn(person.id)}>Return</Action></div>}
        <div className="ir-between ir-loan-item"><div><strong>{item.name}</strong><small>{loan.slip} · Issued {formatDay(loan.issuedOn)}</small></div><Status loan={loan} /></div>
        <div className="ir-between ir-loan-bottom"><span>Issued {loan.issued} · Returned {loan.returned}<br />Due {formatDay(loan.dueOn)}</span><b>{outstanding(loan)} pending</b></div>
      </article>;
    })}</div>
  </>;
}

export function Modal({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog className={`ir-modal ${className}`} ref={ref} aria-labelledby="ir-modal-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="ir-modal-content">
      <div className="ir-between"><h2 id="ir-modal-title">{title}</h2><button className="ir-icon-button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button></div>
      {children}
    </div>
  </dialog>;
}
