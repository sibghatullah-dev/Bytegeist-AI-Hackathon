import { useRef, useState } from 'react';
import { Icon } from './Icon.jsx';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function FileDrop({
  files,
  onChange,
  accept = 'image/*,application/pdf',
  maxFiles = 5,
  maxSize = 5 * 1024 * 1024,
  label = 'Attachments',
  hint = 'Drop images or PDFs here, or click to browse. Max 5 files, 5 MB each.',
}) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState(null);

  function addFiles(incoming) {
    setError(null);
    const list = Array.from(incoming);
    if (files.length + list.length > maxFiles) {
      setError(`Max ${maxFiles} files allowed.`);
      return;
    }
    for (const f of list) {
      if (f.size > maxSize) {
        setError(`${f.name}: exceeds ${formatBytes(maxSize)}.`);
        return;
      }
    }
    onChange([...files, ...list]);
  }

  function removeAt(idx) {
    onChange(files.filter((_, i) => i !== idx));
  }

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">
          {label}
        </label>
      )}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all backdrop-blur-md ${
          dragOver
            ? 'border-primary bg-primary/10'
            : 'border-white/60 dark:border-white/10 bg-white/30 dark:bg-white/5 hover:border-primary/60'
        }`}
      >
        <Icon name="cloud_upload" size={32} className="text-primary mb-2" />
        <p className="text-body-sm text-on-surface dark:text-inverse-on-surface font-medium">
          Click or drop files
        </p>
        <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">
          {hint}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
      {error && <p className="text-body-sm text-error">{error}</p>}
      {files.length > 0 && (
        <ul className="flex flex-col gap-2 mt-1">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon
                  name={f.type.startsWith('image/') ? 'image' : 'description'}
                  className="text-primary shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-body-sm font-medium truncate">{f.name}</p>
                  <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                    {formatBytes(f.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeAt(i)}
                aria-label={`Remove ${f.name}`}
                className="text-on-surface-variant dark:text-outline-variant hover:text-error p-1"
              >
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
