import { useState, type FormEvent } from 'react';
import { ArrowRight, CalendarDays, ClipboardList, Plus, Trash2, UserRound } from 'lucide-react';
import { Action, Avatar } from './components';
import { availableQuantity, formatDay, outstanding, personDepartmentName, SAMPLE_DAY, type Item, type Loan, type Person } from './previewData';

export type IssueDraft = {
  personId: string;
  issuedOn: string;
  dueOn: string;
  notes: string;
  lines: { itemId: string; quantity: number }[];
};

export function IssueForm({ items, loans, people, initialItemId, onSave, onCancel }: {
  items: Item[]; loans: Loan[]; people: Person[]; initialItemId: string;
  onSave: (draft: IssueDraft) => void; onCancel: () => void;
}) {
  const [personId, setPersonId] = useState(people[0]?.id ?? '');
  const [issuedOn, setIssuedOn] = useState(SAMPLE_DAY);
  const [dueOn, setDueOn] = useState(SAMPLE_DAY);
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState(() => (initialItemId ? [initialItemId] : items.slice(0, 2).map((item) => item.id)).map((itemId) => ({ id: crypto.randomUUID(), itemId, quantity: '1' })));
  const [error, setError] = useState('');
  const person = people.find((entry) => entry.id === personId);
  const alreadyHolding = loans.filter((loan) => loan.personId === personId).reduce((sum, loan) => sum + outstanding(loan), 0);
  const total = lines.filter((line) => line.itemId).reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);

  const save = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!person) return setError('Choose the person receiving these items.');
    if (!issuedOn || issuedOn > SAMPLE_DAY || !dueOn || dueOn < issuedOn) return setError('Check the issue date and return due date.');
    if (!lines.length) return setError('Add at least one item.');
    if (new Set(lines.map((line) => line.itemId)).size !== lines.length) return setError('Each item can appear only once. Adjust its quantity instead.');
    for (const line of lines) {
      const item = items.find((entry) => entry.id === line.itemId);
      const quantity = Number(line.quantity);
      if (!item) return setError('Choose an item for each line.');
      if (!Number.isInteger(quantity) || quantity < 1) return setError(`Enter a whole quantity greater than zero for ${item.name}.`);
      if (quantity > availableQuantity(item, loans)) return setError(`Only ${availableQuantity(item, loans)} ${item.unit} of ${item.name} are available.`);
    }
    onSave({ personId, issuedOn, dueOn, notes, lines: lines.map((line) => ({ itemId: line.itemId, quantity: Number(line.quantity) })) });
  };

  return <form className="ir-form-layout ir-screen" onSubmit={save}>
    <div className="ir-form-main">
      <section className="ir-panel ir-form-panel">
        <div className="ir-section-title"><span className="ir-step">01</span><h2>Person</h2><UserRound size={20} /></div>
        <label className="ir-field">Name & department<select value={personId} onChange={(event) => setPersonId(event.target.value)} required><option value="">Select person</option>{people.map((entry) => <option value={entry.id} key={entry.id}>{entry.name} · {personDepartmentName(entry)} · {entry.code}</option>)}</select></label>
        {person && <div className="ir-selected-person"><Avatar name={person.name} photo={person.photo} /><div><strong>{person.name}</strong><small>{personDepartmentName(person)} · {person.code}</small></div><span className="ir-pill ir-pill-blue">{alreadyHolding} already held</span></div>}
        <div className="ir-field-grid">
          <label className="ir-field">Issue date<input type="date" value={issuedOn} max={SAMPLE_DAY} required onChange={(event) => setIssuedOn(event.target.value)} /></label>
          <label className="ir-field">Due date<input type="date" value={dueOn} min={issuedOn} required onChange={(event) => setDueOn(event.target.value)} /></label>
        </div>
      </section>
      <section className="ir-panel ir-form-panel">
        <div className="ir-section-title"><span className="ir-step">02</span><h2>Items</h2><ClipboardList size={20} /></div>
        <div className="ir-issue-lines">{lines.map((line, index) => {
          const item = items.find((entry) => entry.id === line.itemId);
          const available = item ? availableQuantity(item, loans) : 0;
          return <div className="ir-issue-line" key={line.id}>
            <span className="ir-line-number">{String(index + 1).padStart(2, '0')}</span>
            <label className="ir-field ir-grow">Item<select aria-label={`Item ${index + 1}`} required value={line.itemId} onChange={(event) => setLines((current) => current.map((entry) => entry.id === line.id ? { ...entry, itemId: event.target.value } : entry))}><option value="">Select item</option>{items.map((entry) => <option key={entry.id} value={entry.id} disabled={lines.some((other) => other.id !== line.id && other.itemId === entry.id) || availableQuantity(entry, loans) === 0}>{entry.name}</option>)}</select><small className="ir-stock-hint">{item ? `${available} ${item.unit} available` : '\u00a0'}</small></label>
            <label className="ir-field ir-quantity-field">Quantity<input aria-label={`Quantity for item ${index + 1}`} type="number" min="1" max={available || undefined} step="1" required value={line.quantity} onChange={(event) => setLines((current) => current.map((entry) => entry.id === line.id ? { ...entry, quantity: event.target.value } : entry))} /><small>{item?.unit ?? 'units'}</small></label>
            <button type="button" className="ir-remove-line" disabled={lines.length === 1} aria-label={`Remove item ${index + 1}`} onClick={() => setLines((current) => current.filter((entry) => entry.id !== line.id))}><Trash2 size={17} /></button>
          </div>;
        })}</div>
        <Action variant="quiet" className="ir-add-line" disabled={lines.length >= items.length} onClick={() => setLines((current) => [...current, { id: crypto.randomUUID(), itemId: '', quantity: '1' }])}><Plus size={16} />Add item</Action>
        <label className="ir-field ir-notes">Notes <span className="ir-optional">optional</span><textarea value={notes} maxLength={500} rows={2} onChange={(event) => setNotes(event.target.value)} /></label>
      </section>
    </div>
    <aside className="ir-form-aside">
      <section className="ir-panel ir-summary">
        <div className="ir-summary-heading"><ClipboardList size={18} /><h2>Issue summary</h2><span className="ir-pill ir-pill-blue">Draft</span></div>
        <div className="ir-summary-person"><span>PERSON</span><strong>{person?.name || 'Select person'}</strong><small>{person ? `${personDepartmentName(person)} · ${person.code}` : '—'}</small></div>
        <div className="ir-summary-lines">{lines.map((line) => <div className="ir-between" key={line.id}><span>{items.find((item) => item.id === line.itemId)?.name ?? 'Select item'}</span><b>× {Number(line.quantity) || 0}</b></div>)}</div>
        <div className="ir-summary-total"><span>Total quantity</span><strong>{total}<small> units</small></strong></div>
        <div className="ir-summary-due"><CalendarDays size={17} /><div><span>Due date</span><strong>{dueOn ? formatDay(dueOn) : '—'} {dueOn === SAMPLE_DAY && '· Today'}</strong></div></div>
        {error && <p role="alert" className="ir-form-error">{error}</p>}
        <Action type="submit" className="ir-full-width">Save issue<ArrowRight size={17} /></Action>
        <Action variant="quiet" className="ir-full-width" onClick={onCancel}>Cancel</Action>
      </section>
    </aside>
  </form>;
}
