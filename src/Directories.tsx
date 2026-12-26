import { useState } from 'react';
import { ArrowDownLeft, ArrowRight, Camera, LayoutGrid, Package, Plus, ScanLine, Table2, Users, Wrench } from 'lucide-react';
import { Action, Avatar, EmptyState, SearchBox } from './components';
import { availableQuantity, heldQuantity, outstanding, overdueDays, personDepartmentName, type DemoState, type Item, type Loan, type Person } from './previewData';

export function ItemDirectory({ items, loans, onIssue, onAdd }: {
  items: Item[]; loans: Loan[]; onIssue: (itemId: string) => void; onAdd: () => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const filtered = items.filter((item) => `${item.name} ${item.code}`.toLowerCase().includes(search.toLowerCase()) && (category === 'all' || item.category === category));
  return <div className="ir-screen">
    <div className="ir-catalog-note"><Package size={18} /><strong>Returnable items</strong></div>
    <section className="ir-panel">
      <div className="ir-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search item name or code…" /><select aria-label="Filter item category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{[...new Set(items.map((item) => item.category))].map((value) => <option key={value}>{value}</option>)}</select><Action onClick={onAdd}><Plus size={16} />Add item</Action></div>
      <div className="ir-table-scroll ir-desktop-table">
        <table className="ir-table ir-items-table">
          <thead><tr><th>Item</th><th>Category</th><th className="ir-number">Owned</th><th>Available</th><th className="ir-number">With people</th><th className="ir-number">Damaged</th><th><span className="ir-sr-only">Action</span></th></tr></thead>
          <tbody>{filtered.map((item) => {
            const available = availableQuantity(item, loans);
            return <tr key={item.id}>
              <td><div className="ir-person-cell"><span className="ir-item-symbol">{item.category === 'Hand tools' ? <Wrench size={19} /> : <Package size={19} />}</span><div><strong>{item.name}</strong><small>{item.code} · {item.unit}</small></div></div></td>
              <td><span className="ir-pill ir-pill-neutral">{item.category}</span></td>
              <td className="ir-number">{item.total}</td>
              <td><div className="ir-available"><b>{available}</b><div className="ir-track"><span style={{ width: `${item.total ? available / item.total * 100 : 0}%` }} /></div></div></td>
              <td className="ir-number">{heldQuantity(item.id, loans) || '—'}</td>
              <td className={`ir-number ${item.quarantine ? 'ir-danger-text' : 'ir-muted'}`}>{item.quarantine || '—'}</td>
              <td><Action variant="quiet" disabled={!available} onClick={() => onIssue(item.id)}>Issue<ArrowUpRightIcon /></Action></td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <div className="ir-mobile-items">{filtered.map((item) => <article className="ir-mobile-item" key={item.id}>
        <div className="ir-between"><div className="ir-person-cell"><span className="ir-item-symbol"><Package size={18} /></span><div><strong>{item.name}</strong><small>{item.code} · {item.unit}</small></div></div><span className="ir-pill ir-pill-neutral">{item.category}</span></div>
        <div className="ir-mobile-item-balances"><div><span>Available</span><strong>{availableQuantity(item, loans)}</strong></div><div><span>With people</span><strong>{heldQuantity(item.id, loans)}</strong></div><div><span>Damaged</span><strong>{item.quarantine}</strong></div></div>
        <div className="ir-between"><span className="ir-mobile-item-total">{item.total} {item.unit} owned</span><Action variant="secondary" disabled={!availableQuantity(item, loans)} onClick={() => onIssue(item.id)}>Issue item<ArrowRight size={14} /></Action></div>
      </article>)}</div>
      {!filtered.length && <EmptyState title="No matching items" text="Try another name or category." />}
      <div className="ir-table-footer">{filtered.length} item types</div>
    </section>
  </div>;
}

function ArrowUpRightIcon() {
  return <ArrowRight size={14} className="ir-diagonal-arrow" />;
}

export type PeopleLayout = 'cards' | 'table';

function PersonPhoto({ person, small = false, onPhoto }: { person: Person; small?: boolean; onPhoto: (id: string) => void }) {
  const label = `${person.photo ? 'Photo of' : 'Add photo for'} ${person.name}`;
  return <button type="button" className="ir-person-photo-button" aria-label={label} title={label} onClick={() => onPhoto(person.id)}><Avatar name={person.name} photo={person.photo} small={small} /><span className="ir-photo-badge"><Camera size={11} /></span></button>;
}

export function PeopleDirectory({ state, loans, layout, onLayoutChange, onPhoto, onScan, onReturn, onHistory, onAdd }: {
  state: DemoState; loans: Loan[]; onReturn: (id: string) => void; onHistory: (query: string) => void; onAdd: () => void;
  layout: PeopleLayout; onLayoutChange: (layout: PeopleLayout) => void;
  onPhoto: (id: string) => void;
  onScan: () => void;
}) {
  const [search, setSearch] = useState('');
  const filtered = state.people.filter((person) => `${person.name} ${person.code} ${personDepartmentName(person)}`.toLowerCase().includes(search.trim().toLowerCase()));
  const rows = filtered.map((person) => {
    const active = loans.filter((loan) => loan.personId === person.id && outstanding(loan) > 0);
    const balance = active.reduce((sum, loan) => sum + outstanding(loan), 0);
    const overdue = active.filter((loan) => overdueDays(loan) > 0).reduce((sum, loan) => sum + outstanding(loan), 0);
    return { person, active, balance, overdue };
  });
  return <div className="ir-screen">
    <div className="ir-toolbar ir-toolbar-plain ir-people-toolbar">
      <SearchBox value={search} onChange={setSearch} placeholder="Name, ID or department" />
      <span className="ir-directory-count"><Users size={16} />{rows.length} {rows.length === 1 ? 'person' : 'people'}</span>
      <Action variant="secondary" className="ir-scan-trigger" onClick={onScan}><ScanLine size={17} />Scan card</Action>
      <div className="ir-layout-switch" role="group" aria-label="People layout">
        <button type="button" aria-label="Card layout" aria-pressed={layout === 'cards'} onClick={() => onLayoutChange('cards')}><LayoutGrid size={16} />Cards</button>
        <button type="button" aria-label="Table layout" aria-pressed={layout === 'table'} onClick={() => onLayoutChange('table')}><Table2 size={16} />Table</button>
      </div>
      <Action onClick={onAdd}><Plus size={16} />Add person</Action>
    </div>
    {layout === 'cards' && <div className="ir-people-grid">{rows.map(({ person, active, balance, overdue }) => {
      return <article className="ir-panel ir-person-card" key={person.id}>
        <div className="ir-between"><PersonPhoto person={person} onPhoto={onPhoto} /><span className={`ir-pill ${balance ? 'ir-pill-blue' : 'ir-pill-green'}`}>{balance ? `${balance} with person` : 'All returned'}</span></div>
        <h2>{person.name}</h2><p className="ir-person-code">{personDepartmentName(person)} · {person.code}</p>
        <div className="ir-person-supervisor"><span>Supervisor</span><strong>{person.supervisor || 'Not assigned'}</strong></div>
        <div className="ir-person-items">{active.length ? active.slice(0, 2).map((loan) => <div className="ir-between" key={loan.id}><span>{state.items.find((item) => item.id === loan.itemId)?.name}</span><b>× {outstanding(loan)}</b></div>) : <p>No pending items</p>}{active.length > 2 && <small>+ {active.length - 2} more</small>}</div>
        <div className={`ir-person-followup ${overdue ? 'ir-danger-text' : ''}`}>{overdue ? `${overdue} overdue ${overdue === 1 ? 'unit' : 'units'}` : 'No overdue items'}</div>
        <div className="ir-person-actions"><Action variant="quiet" onClick={() => onHistory(person.code)}>View history<ArrowRight size={14} /></Action><Action variant="secondary" disabled={!balance} onClick={() => onReturn(person.id)}><ArrowDownLeft size={15} />Return</Action></div>
      </article>;
    })}</div>}
    {layout === 'table' && rows.length > 0 && <section className="ir-panel">
      <div className="ir-table-scroll ir-people-table-scroll" role="region" aria-label="People table" tabIndex={0}>
        <table className="ir-table ir-people-table">
          <caption className="ir-sr-only">People</caption>
          <thead><tr><th scope="col">Person</th><th scope="col">Department</th><th scope="col">Supervisor</th><th scope="col" className="ir-number">With person</th><th scope="col" className="ir-number">Overdue</th><th scope="col">Actions</th></tr></thead>
          <tbody>{rows.map(({ person, balance, overdue }) => <tr key={person.id}>
            <td><div className="ir-person-cell"><PersonPhoto person={person} onPhoto={onPhoto} small /><div><strong>{person.name}</strong><small>{person.code}</small></div></div></td>
            <td>{personDepartmentName(person)}</td>
            <td>{person.supervisor || '—'}</td>
            <td className="ir-number"><b className="ir-balance">{balance}</b></td>
            <td className={`ir-number ${overdue ? 'ir-danger-text' : 'ir-muted'}`}>{overdue}</td>
            <td><div className="ir-people-table-actions"><Action variant="quiet" onClick={() => onHistory(person.code)}>View history<ArrowRight size={14} /></Action><Action variant="secondary" disabled={!balance} onClick={() => onReturn(person.id)}><ArrowDownLeft size={15} />Return</Action></div></td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>}
    {!filtered.length && <EmptyState title="No matching people" text="Search by person ID or try a shorter name." />}
  </div>;
}
