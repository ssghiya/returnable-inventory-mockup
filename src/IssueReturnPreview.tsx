import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, BookOpen, Building2, CalendarDays, CheckCircle2, ChevronRight, LayoutDashboard, Package, Plus, RotateCcw, Users, X, type LucideIcon } from 'lucide-react';
import { Action, Avatar, Modal } from './components';
import { CardScanner } from './CardScanner';
import { ItemDirectory, PeopleDirectory, type PeopleLayout } from './Directories';
import { IssueForm, type IssueDraft } from './IssueForm';
import { Overview } from './Overview';
import { PhotoEditor } from './PhotoEditor';
import { Register } from './Register';
import { Returns, type ReturnDraft } from './Returns';
import { useDemoState } from './useDemoState';
import { DEPARTMENTS, outstanding, type DepartmentId, type RegisterFilter, type Screen } from './previewData';

const NAV: { id: Screen; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'items', label: 'Items & Stock', icon: Package },
  { id: 'issue', label: 'Issue Items', icon: ArrowUpRight },
  { id: 'returns', label: 'Receive Return', icon: ArrowDownLeft },
  { id: 'register', label: 'Issue Register', icon: BookOpen },
  { id: 'people', label: 'People', icon: Users },
];
const TITLES: Record<Screen, string> = {
  overview: 'Department overview', items: 'Items & Stock', issue: 'Issue Items',
  returns: 'Receive Return', register: 'Issue Register', people: 'People',
};
const screenFromHash = (): Screen => {
  const hash = window.location.hash.slice(1);
  return NAV.find((entry) => entry.id === hash)?.id ?? 'overview';
};

export function IssueReturnPreview() {
  const { state, setState, ready, status: storageStatus, error: storageError, reset } = useDemoState();
  const [departmentId, setDepartmentId] = useState<DepartmentId>('central-store');
  const [screen, setScreen] = useState<Screen>(screenFromHash);
  const [registerFilter, setRegisterFilter] = useState<RegisterFilter>('all');
  const [registerSearch, setRegisterSearch] = useState('');
  const [initialItemId, setInitialItemId] = useState('');
  const [returnPersonId, setReturnPersonId] = useState('');
  const [formVersion, setFormVersion] = useState(0);
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState<'item' | 'person' | null>(null);
  const [modalError, setModalError] = useState('');
  const [peopleLayout, setPeopleLayout] = useState<PeopleLayout>('cards');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [photoPersonId, setPhotoPersonId] = useState<string | null>(null);
  const [photoDraft, setPhotoDraft] = useState<string | undefined>();
  const photoPerson = state.people.find((person) => person.id === photoPersonId);
  const department = DEPARTMENTS.find((entry) => entry.id === departmentId)!;
  const items = state.items.filter((item) => item.departmentId === departmentId);
  const loans = state.loans.filter((loan) => loan.departmentId === departmentId);
  const pending = loans.filter((loan) => outstanding(loan) > 0).length;

  useEffect(() => {
    const onHashChange = () => setScreen(screenFromHash());
    onHashChange();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const navigation = document.querySelector<HTMLElement>('.ir-mobile-navigation');
    const active = navigation?.querySelector<HTMLElement>('[aria-current="page"]');
    if (navigation && active) {
      const offset = active.getBoundingClientRect().left - navigation.getBoundingClientRect().left;
      navigation.scrollLeft += offset - (navigation.clientWidth - active.clientWidth) / 2;
    }
  }, [screen, ready]);

  const navigate = (next: Screen, filter: RegisterFilter = 'all', search = '') => {
    setScreen(next);
    setScannerOpen(false);
    setNotice('');
    if (next === 'register') { setRegisterFilter(filter); setRegisterSearch(search); }
    setFormVersion((value) => value + 1);
    if (window.location.hash !== `#${next}`) window.location.hash = next;
    window.scrollTo({ top: 0, behavior: 'auto' });
  };
  const openIssue = (itemId = '') => { setInitialItemId(itemId); navigate('issue'); };
  const openReturn = (personId = '') => { setReturnPersonId(personId); navigate('returns'); };
  const openModal = (next: 'item' | 'person') => { setModalError(''); setPhotoDraft(undefined); setPhotoPersonId(null); setScannerOpen(false); setModal(next); };
  const openPhoto = (personId: string) => {
    setScannerOpen(false);
    setPhotoDraft(state.people.find((person) => person.id === personId)?.photo);
    setModal(null);
    setPhotoPersonId(personId);
  };
  const savePhoto = () => {
    setState((current) => ({ ...current, people: current.people.map((person) => person.id === photoPersonId ? { ...person, photo: photoDraft } : person) }));
    setPhotoPersonId(null);
    setNotice('Photo saved.');
  };
  const changeDepartment = (id: DepartmentId) => {
    setDepartmentId(id);
    setScannerOpen(false);
    setInitialItemId('');
    setReturnPersonId('');
    setRegisterSearch('');
    setNotice('');
    setModal(null);
    setPhotoPersonId(null);
    setFormVersion((value) => value + 1);
  };
  const resetDemo = async () => {
    if (!window.confirm('Reset this demo? Saved photos and records on this device will be replaced with the sample data.')) return;
    try {
      await reset();
      changeDepartment('central-store');
      setPeopleLayout('cards');
      setPhotoDraft(undefined);
      navigate('overview');
      setNotice('Demo reset.');
    } catch {
      // The storage alert keeps the existing records visible if resetting fails.
    }
  };

  const saveIssue = (draft: IssueDraft) => {
    const slip = `${department.code}/26/${String(124 + loans.length).padStart(4, '0')}`;
    setState((current) => ({
      ...current,
      loans: [...draft.lines.map((line) => ({
        id: crypto.randomUUID(), departmentId, slip, personId: draft.personId,
        itemId: line.itemId, issued: line.quantity, returned: 0,
        issuedOn: draft.issuedOn, dueOn: draft.dueOn, notes: draft.notes,
      })), ...current.loans],
    }));
    navigate('register', 'outstanding', state.people.find((person) => person.id === draft.personId)?.code ?? '');
    setNotice(`Issue ${slip} saved.`);
  };

  const recordReturns = (entries: ReturnDraft[]) => {
    setState((current) => ({
      ...current,
      loans: current.loans.map((loan) => ({
        ...loan, returned: loan.returned + entries.filter((entry) => entry.loanId === loan.id).reduce((sum, entry) => sum + entry.quantity, 0),
      })),
      items: current.items.map((item) => ({
        ...item,
        quarantine: item.quarantine + entries.filter((entry) => entry.condition === 'damaged' && current.loans.find((loan) => loan.id === entry.loanId)?.itemId === item.id).reduce((sum, entry) => sum + entry.quantity, 0),
      })),
      returns: [...entries.map((entry) => ({ ...entry, id: crypto.randomUUID() })), ...current.returns],
    }));
    const total = entries.reduce((sum, entry) => sum + entry.quantity, 0);
    setNotice(`Return saved. ${total} ${total === 1 ? 'unit' : 'units'} received.`);
  };

  const saveMaster = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') || '').trim();
    if (!name) return setModalError('Please enter a name.');
    if (modal === 'item') {
      const total = Number(data.get('total'));
      if (!Number.isInteger(total) || total < 0) return setModalError('Opening stock must be a whole number of zero or more.');
      if (items.some((item) => item.name.toLowerCase() === name.toLowerCase())) return setModalError('This item already exists in the department catalogue.');
      setState((current) => ({
        ...current,
        items: [...current.items, {
          id: crypto.randomUUID(), departmentId, name, code: `${department.code}-${String(items.length + 1).padStart(3, '0')}`,
          category: String(data.get('category')), unit: String(data.get('unit')), total, quarantine: 0,
        }],
      }));
      setNotice(`${name} added to ${department.name}'s sample catalogue.`);
    } else {
      const code = String(data.get('code') || '').trim();
      if (!code) return setModalError('Please enter a person ID.');
      const homeDepartment = DEPARTMENTS.find((entry) => entry.id === data.get('homeDepartmentId'));
      if (!homeDepartment) return setModalError('Select the person’s department.');
      if (state.people.some((person) => person.code.toLowerCase() === code.toLowerCase())) return setModalError('A person with this ID already exists.');
      setState((current) => ({ ...current, people: [...current.people, { id: crypto.randomUUID(), code, name, homeDepartmentId: homeDepartment.id, supervisor: String(data.get('supervisor') || '').trim(), photo: photoDraft }] }));
      setNotice(`${name} added to the sample people directory.`);
    }
    setModal(null);
  };

  const navItems = (mobile = false) => NAV.map(({ id, label, icon: Icon }) => (
    <button key={id} className={`ir-nav-link ${screen === id ? 'is-active' : ''}`} aria-current={screen === id ? 'page' : undefined} onClick={() => id === 'issue' ? openIssue() : id === 'returns' ? openReturn() : navigate(id)}>
      <Icon size={18} /><span>{label}</span>{!mobile && id === 'register' && <small>{pending}</small>}
    </button>
  ));

  if (!ready) return <div className="ir-demo-loading" role="status">Loading demo…</div>;

  return <div className="ir-preview">
    <aside className="ir-sidebar">
      <div className="ir-brand"><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" /><div>Inventory<span>Manager</span></div></div>
      <div className="ir-module-name"><span className="ir-module-icon"><RotateCcw size={21} /></span><strong>Returnable Inventory</strong></div>
      <p className="ir-nav-label">DEPARTMENT WORKSPACE</p>
      <nav aria-label="Returnable inventory screens">{navItems()}</nav>
      <div className="ir-sidebar-user"><Avatar name="Store Operator" small /><div><strong>Store operator</strong><small>{department.name}</small></div><span className="ir-user-dot" /></div>
    </aside>

    <div className="ir-workspace">
      <header className="ir-topbar">
        <div className="ir-breadcrumb"><span>Inventory Manager</span><ChevronRight size={14} /><strong>Returnable Inventory</strong></div>
        <span className="ir-mobile-brand"><RotateCcw size={20} />Returnable Inventory</span>
        <div className="ir-topbar-right"><span className="ir-preview-badge"><span />Design preview</span><label className="ir-department-switch"><Building2 size={16} /><span className="ir-sr-only">Department</span><select aria-label="Department" value={departmentId} onChange={(event) => changeDepartment(event.target.value as DepartmentId)}>{DEPARTMENTS.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label></div>
      </header>
      <nav className="ir-mobile-navigation" aria-label="Mobile returnable inventory screens">{navItems(true)}</nav>
      <main className="ir-content">
        <div className="ir-page-heading"><div><div className="ir-eyebrow">{department.name}</div><h1>{TITLES[screen]}</h1></div><div className="ir-heading-actions">
          {screen === 'overview' && <><Action variant="secondary" onClick={() => openReturn()}><ArrowDownLeft size={17} />Receive return</Action><Action onClick={() => openIssue()}><Plus size={17} />Issue items</Action></>}
          {(screen === 'items' || screen === 'people' || screen === 'register') && <Action onClick={() => openIssue()}><Plus size={17} />Issue items</Action>}
          {(screen === 'issue' || screen === 'returns') && <span className="ir-date-label"><CalendarDays size={16} />23 Dec 2026</span>}
        </div></div>
        {notice && <div className="ir-notice" role="status"><CheckCircle2 size={18} /><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice('')}><X size={17} /></button></div>}
        {storageError && <div className="ir-notice ir-storage-error" role="alert"><span>{storageError}</span><button onClick={() => window.location.reload()}>Reload</button></div>}
        <div key={`${departmentId}-${screen}-${formVersion}`}>
          {screen === 'overview' && <Overview state={state} departmentId={departmentId} onNavigate={navigate} onReturn={openReturn} />}
          {screen === 'items' && <ItemDirectory items={items} loans={loans} onIssue={openIssue} onAdd={() => openModal('item')} />}
          {screen === 'issue' && <IssueForm items={items} loans={loans} people={state.people} initialItemId={initialItemId} onSave={saveIssue} onCancel={() => navigate('overview')} />}
          {screen === 'returns' && <Returns state={state} loans={loans} initialPersonId={returnPersonId} onRecord={recordReturns} />}
          {screen === 'register' && <Register state={state} loans={loans} departmentName={department.name} initialFilter={registerFilter} initialSearch={registerSearch} onReturn={openReturn} />}
          {screen === 'people' && <PeopleDirectory state={state} loans={loans} layout={peopleLayout} onLayoutChange={setPeopleLayout} onPhoto={openPhoto} onScan={() => setScannerOpen(true)} onReturn={openReturn} onHistory={(query) => navigate('register', 'all', query)} onAdd={() => openModal('person')} />}
        </div>
        <footer className="ir-footer"><span>{department.name}</span><div className="ir-storage-controls"><span role="status">{storageStatus === 'saving' ? 'Saving…' : storageStatus === 'saved' ? 'Saved on this device' : storageStatus === 'error' ? 'Local save unavailable' : 'Saves on this device'}</span><Action variant="quiet" disabled={storageStatus === 'saving'} onClick={() => void resetDemo()}><RotateCcw size={13} />Reset demo</Action></div></footer>
      </main>
    </div>

    {scannerOpen && <Modal title="Scan card" className="ir-scan-modal" onClose={() => setScannerOpen(false)}>
      <CardScanner state={state} loans={loans} departmentName={department.name} onOpenItems={(query) => navigate('register', 'all', query)} onReturn={openReturn} />
    </Modal>}
    {modal && <Modal title={modal === 'item' ? 'Add returnable item' : 'Add person'} onClose={() => setModal(null)}>
      <form onSubmit={saveMaster} className="ir-master-form">
        <label className="ir-field">{modal === 'item' ? 'Item name' : 'Full name'}<input name="name" required maxLength={100} placeholder={modal === 'item' ? 'e.g. Kanni' : 'Person’s full name'} autoFocus /></label>
        {modal === 'item' ? <>
          <label className="ir-field">Category<select name="category"><option>Hand tools</option><option>Site equipment</option><option>Safety equipment</option></select></label>
          <div className="ir-field-grid"><label className="ir-field">Opening stock<input name="total" type="number" min="0" step="1" defaultValue="10" required /></label><label className="ir-field">Unit<select name="unit"><option value="pcs">Pieces</option><option value="pairs">Pairs</option><option value="sets">Sets</option></select></label></div>
        </> : <>
          <label className="ir-field">Person ID<input name="code" required maxLength={40} placeholder="e.g. EMP_0123" /></label>
          <label className="ir-field">Home department<select name="homeDepartmentId" defaultValue={departmentId} required>{DEPARTMENTS.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
          <PhotoEditor value={photoDraft} onChange={setPhotoDraft} />
          <details className="ir-optional-note"><summary>Supervisor</summary><label className="ir-field"><span className="ir-sr-only">Supervisor</span><input name="supervisor" maxLength={100} /></label></details>
        </>}
        {modalError && <p className="ir-form-error" role="alert">{modalError}</p>}
        <div className="ir-modal-actions"><Action variant="secondary" onClick={() => setModal(null)}>Cancel</Action><Action type="submit"><Plus size={16} />{modal === 'item' ? 'Add item' : 'Add person'}</Action></div>
      </form>
    </Modal>}
    {photoPerson && <Modal title={`${photoPerson.name} · Photo`} onClose={() => setPhotoPersonId(null)}>
      <PhotoEditor value={photoDraft} onChange={setPhotoDraft} />
      <div className="ir-modal-actions"><Action variant="secondary" onClick={() => setPhotoPersonId(null)}>Cancel</Action><Action onClick={savePhoto}>Save photo</Action></div>
    </Modal>}
  </div>;
}
