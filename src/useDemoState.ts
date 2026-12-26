import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { readDemoState, writeDemoState } from './demoStorage';
import { createDemoState, type DemoState } from './previewData';

type StorageStatus = 'loading' | 'ready' | 'saving' | 'saved' | 'error';

export function useDemoState() {
  const [state, setCurrentState] = useState(createDemoState);
  const [ready, setReady] = useState(false);
  const [canSave, setCanSave] = useState(false);
  const [status, setStatus] = useState<StorageStatus>('loading');
  const [error, setError] = useState('');
  const lastSaved = useRef(state);

  useEffect(() => {
    let active = true;
    void readDemoState().then((saved) => {
      if (!active) return;
      const next = saved ?? createDemoState();
      lastSaved.current = next;
      setCurrentState(next);
      setCanSave(true);
      setStatus(saved ? 'saved' : 'ready');
      setReady(true);
    }).catch(() => {
      if (!active) return;
      setError('Saved data could not be loaded. Reload to try again, or reset this demo.');
      setStatus('error');
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || !canSave || state === lastSaved.current) return;
    let active = true;
    void writeDemoState(state).then(() => {
      if (!active) return;
      lastSaved.current = state;
      setError('');
      setStatus('saved');
    }).catch(() => {
      if (!active) return;
      setError('Local save failed. Your latest changes are only in this tab.');
      setStatus('error');
    });
    return () => { active = false; };
  }, [state, ready, canSave]);

  const setState: Dispatch<SetStateAction<DemoState>> = useCallback((update) => {
    if (canSave) setStatus('saving');
    setCurrentState(update);
  }, [canSave]);

  const reset = async () => {
    const next = createDemoState();
    setStatus('saving');
    try {
      await writeDemoState(next);
      lastSaved.current = next;
      setCurrentState(next);
      setCanSave(true);
      setError('');
      setStatus('saved');
    } catch {
      setError('Could not reset local data. Reload and try again.');
      setStatus('error');
      throw new Error('Reset failed.');
    }
  };

  return { state, setState, ready, status, error, reset };
}
