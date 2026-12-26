import { useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowRight, ScanLine, UserRound } from 'lucide-react';
import type { Worker as OcrWorker } from 'tesseract.js';
import { Action, Avatar } from './components';
import { PhotoEditor } from './PhotoEditor';
import { cardCandidates, normalizeCardNumber, type CardCandidate } from './cardLookup';
import { outstanding, personDepartmentName, type DemoState, type Loan } from './previewData';

export function CardScanner({ state, loans, departmentName, onOpenItems, onReturn }: {
  state: DemoState; loans: Loan[]; departmentName: string;
  onOpenItems: (personCode: string) => void; onReturn: (personId: string) => void;
}) {
  const [image, setImage] = useState<string>();
  const [number, setNumber] = useState('');
  const [candidates, setCandidates] = useState<CardCandidate[]>([]);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const worker = useRef<Promise<OcrWorker> | null>(null);
  const modelDownload = useRef<AbortController | null>(null);
  const request = useRef(0);

  const releaseWorker = () => {
    modelDownload.current?.abort();
    modelDownload.current = null;
    const pending = worker.current;
    worker.current = null;
    if (pending) void pending.then((instance) => instance.terminate()).catch(() => undefined);
  };
  const cancelRead = () => {
    request.current += 1;
    releaseWorker();
    setReading(false);
  };

  useEffect(() => () => {
    request.current += 1;
    modelDownload.current?.abort();
    const pending = worker.current;
    worker.current = null;
    if (pending) void pending.then((instance) => instance.terminate()).catch(() => undefined);
  }, []);

  const readCard = async (source: string) => {
    cancelRead();
    const attempt = request.current;
    setReading(true); setProgress(0); setMessage(''); setNumber(''); setCandidates([]);
    try {
      const { createWorker, OEM, PSM } = await import('tesseract.js');
      if (attempt !== request.current) return;
      const assets = new URL(`${import.meta.env.BASE_URL}ocr/`, window.location.href).href;
      // Fetch first so a failed model download cannot leave worker initialization pending.
      const download = new AbortController();
      modelDownload.current = download;
      const response = await fetch(`${assets}eng.traineddata.gz`, { signal: download.signal, cache: 'force-cache' });
      if (!response.ok) throw new Error('OCR model unavailable.');
      const model = new Uint8Array(await response.arrayBuffer());
      // Static servers may transparently decompress .gz responses.
      if (model.length < 1024 || response.headers.get('content-type')?.includes('text/html')) throw new Error('Invalid OCR model.');
      if (attempt !== request.current) return;
      modelDownload.current = null;
      setProgress(0.1);
      const pending = createWorker('eng', OEM.LSTM_ONLY, {
        workerPath: `${assets}worker.min.js`, corePath: assets, langPath: assets, workerBlobURL: false, cacheMethod: 'none',
        logger: (update) => {
          if (attempt === request.current) {
            const value = update.status === 'recognizing text' ? 0.2 + update.progress * 0.8 : update.progress * 0.2;
            setProgress((current) => Math.max(current, value));
          }
        },
        errorHandler: () => {
          if (attempt === request.current) {
            cancelRead();
            setMessage('Could not read the card. Try again or enter its number.');
          }
        },
      });
      worker.current = pending;
      const instance = await pending;
      if (attempt !== request.current) return;
      await instance.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT, tessedit_char_whitelist: '' });
      const { data } = await instance.recognize(source, {}, { text: true, blocks: true });
      if (attempt !== request.current) return;
      const words = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines.flatMap((line) => line.words)));
      const detected = cardCandidates(data.text, words);
      const knownCodes = new Set(state.people.map((person) => normalizeCardNumber(person.code)));
      const known = detected.filter((candidate) => knownCodes.has(candidate.number));
      const choices = known.length ? known : detected;
      setCandidates(choices);
      if (choices.length === 1) {
        setNumber(choices[0].number);
        if (choices[0].confidence < 80) setMessage('Confirm the card number.');
      } else {
        setMessage(choices.length ? 'Select the card number.' : 'Number not read. Enter it below.');
      }
    } catch {
      if (attempt === request.current) setMessage('Could not read the card. Try again or enter its number.');
    } finally {
      if (attempt === request.current) {
        releaseWorker();
        setReading(false);
      }
    }
  };

  const changeImage = (next: string | undefined) => {
    setImage(next);
    if (next) void readCard(next);
    else { cancelRead(); setNumber(''); setCandidates([]); setMessage(''); }
  };
  const matches = number.trim() ? state.people.filter((person) => normalizeCardNumber(person.code) === normalizeCardNumber(number)) : [];
  const person = matches.length === 1 ? matches[0] : undefined;
  const personLoans = person ? loans.filter((loan) => loan.personId === person.id) : [];
  const balance = personLoans.reduce((sum, loan) => sum + outstanding(loan), 0);

  return <div className="ir-scan-layout">
    <div className="ir-scan-image">
      <PhotoEditor mode="card" value={image} onChange={changeImage} />
      {reading && <div className="ir-scan-progress" role="status"><div><ScanLine size={16} />Reading card… {Math.round(progress * 100)}%</div><progress aria-label="Card reading progress" max={1} value={progress} /><Action variant="quiet" onClick={() => { cancelRead(); setMessage('Scan cancelled.'); }}>Cancel scan</Action></div>}
      {image && !reading && <Action variant="quiet" onClick={() => void readCard(image)}><ScanLine size={16} />Read again</Action>}
    </div>
    <div className="ir-scan-details">
      <label className="ir-field">Card number<input value={number} maxLength={40} autoComplete="off" placeholder="Enter card number" disabled={reading} onChange={(event) => { setNumber(event.target.value); setMessage(''); }} /></label>
      {message && <p className="ir-scan-message" role="status">{message}</p>}
      {!reading && candidates.length > 1 && <div className="ir-scan-candidates" role="group" aria-label="Detected card numbers">{candidates.slice(0, 10).map((candidate) => <Action key={candidate.number} variant="secondary" aria-pressed={number === candidate.number} onClick={() => { setNumber(candidate.number); setMessage(candidate.confidence < 80 ? 'Confirm the card number.' : ''); }}>{candidate.number}</Action>)}</div>}
      {person && !reading ? <section className="ir-scan-result" aria-label="Matched person">
        <div className="ir-scan-person"><Avatar name={person.name} photo={person.photo} /><div><h3>{person.name}</h3><p>{personDepartmentName(person)} · {person.code}</p></div></div>
        {person.supervisor && <p className="ir-scan-supervisor">Supervisor: {person.supervisor}</p>}
        <div className="ir-scan-items-heading"><h3>{departmentName} items</h3><span className="ir-pill ir-pill-blue">{balance} pending</span></div>
        {personLoans.length ? <div className="ir-table-scroll"><table className="ir-table ir-scan-items"><thead><tr><th>Item</th><th className="ir-number">Issued</th><th className="ir-number">Returned</th><th className="ir-number">Pending</th></tr></thead><tbody>{personLoans.map((loan) => <tr key={loan.id}><td><strong>{state.items.find((item) => item.id === loan.itemId)?.name}</strong><small>{loan.slip}</small></td><td className="ir-number">{loan.issued}</td><td className="ir-number">{loan.returned}</td><td className="ir-number"><b>{outstanding(loan)}</b></td></tr>)}</tbody></table></div> : <p className="ir-scan-empty-items">No issued items</p>}
        <div className="ir-scan-result-actions"><Action onClick={() => onOpenItems(person.code)}>Open items<ArrowRight size={16} /></Action><Action variant="secondary" disabled={!balance} onClick={() => onReturn(person.id)}><ArrowDownLeft size={16} />Return</Action></div>
      </section> : !reading && <div className="ir-scan-empty"><UserRound size={30} /><strong>{matches.length > 1 ? 'More than one record uses this number' : number.trim() ? 'Person not found' : 'No person selected'}</strong></div>}
    </div>
  </div>;
}
