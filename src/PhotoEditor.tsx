import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { Action } from './components';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
function photoData(source: CanvasImageSource, width: number, height: number, size: number, quality: number) {
  if (!width || !height) throw new Error('Photo is not ready.');
  const ratio = Math.min(1, size / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to prepare photo.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

export function PhotoEditor({ value, onChange, mode = 'person' }: { value?: string; onChange: (photo: string | undefined) => void; mode?: 'person' | 'card' }) {
  const cardMode = mode === 'card';
  const imageSize = cardMode ? 2200 : 640;
  const imageQuality = cardMode ? 0.92 : 0.85;
  const uploadInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const stopCamera = () => {
    request.current += 1;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setCameraOpen(false);
    setReady(false);
    setBusy(false);
  };

  useEffect(() => () => {
    request.current += 1;
    stream.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (cameraOpen && video.current) video.current.srcObject = stream.current;
  }, [cameraOpen]);

  const takePhoto = async () => {
    setError('');
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (mobile) {
      cameraInput.current?.click();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera unavailable. Use Upload photo.');
      return;
    }
    const attempt = ++request.current;
    setBusy(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cardMode ? 'environment' : 'user' }, audio: false });
      if (attempt !== request.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      setReady(false);
      setCameraOpen(true);
    } catch (reason) {
      if (attempt !== request.current) return;
      setError(reason instanceof DOMException && reason.name === 'NotAllowedError'
        ? 'Camera permission denied. Allow access or use Upload photo.'
        : 'Camera unavailable. Use Upload photo.');
    } finally {
      if (attempt === request.current) setBusy(false);
    }
  };

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    stopCamera();
    setError('');
    if (!file.type.startsWith('image/')) { setError('Select an image file.'); return; }
    if (file.size > MAX_FILE_BYTES) { setError('Choose a photo smaller than 10 MB.'); return; }
    const attempt = ++request.current;
    setBusy(true);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (attempt === request.current) onChange(photoData(image, image.naturalWidth, image.naturalHeight, imageSize, imageQuality));
    } catch {
      if (attempt === request.current) setError('Cannot read this photo. Try JPG or PNG.');
    } finally {
      URL.revokeObjectURL(url);
      if (attempt === request.current) setBusy(false);
    }
  };

  const capture = () => {
    if (!video.current || !ready) return;
    try {
      onChange(photoData(video.current, video.current.videoWidth, video.current.videoHeight, imageSize, imageQuality));
      stopCamera();
    } catch {
      setError('Could not capture the photo. Try again.');
    }
  };

  return <div className={`ir-photo-editor ${cardMode ? 'ir-card-photo' : ''}`}>
    <span className="ir-photo-label">{cardMode ? 'Card image' : 'Photo'}{!cardMode && <small>optional</small>}</span>
    {cameraOpen ? <div className="ir-camera-preview">
      <video ref={video} autoPlay playsInline muted aria-label="Camera preview" onLoadedData={() => setReady(true)} onError={() => { stopCamera(); setError('Camera unavailable. Use Upload photo.'); }} />
      <div className="ir-photo-actions"><Action disabled={!ready} onClick={capture}><Camera size={16} />Capture</Action><Action variant="secondary" onClick={stopCamera}>Cancel camera</Action></div>
    </div> : <div className="ir-photo-field">
      <div className="ir-photo-preview">{value ? <img src={value} alt={cardMode ? 'Card image' : 'Person photo'} /> : <Camera size={28} />}</div>
      <div className="ir-photo-actions">
        <Action variant="secondary" disabled={busy} onClick={() => void takePhoto()}><Camera size={16} />{busy ? 'Opening…' : 'Take photo'}</Action>
        <Action variant="secondary" disabled={busy} onClick={() => uploadInput.current?.click()}><ImagePlus size={16} />Upload photo</Action>
        {value && <Action variant="quiet" disabled={busy} onClick={() => onChange(undefined)}><Trash2 size={14} />Remove</Action>}
      </div>
    </div>}
    <input ref={uploadInput} type="file" accept="image/*" aria-label={cardMode ? 'Upload card image' : 'Upload person photo'} hidden onChange={(event) => void loadFile(event)} />
    <input ref={cameraInput} type="file" accept="image/*" capture={cardMode ? 'environment' : 'user'} aria-label={cardMode ? 'Take card photo' : 'Take person photo'} hidden onChange={(event) => void loadFile(event)} />
    {error && <p role="alert" className="ir-form-error">{error}</p>}
  </div>;
}
