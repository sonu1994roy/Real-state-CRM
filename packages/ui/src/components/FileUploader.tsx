'use client';

import { useRef, useState } from 'react';
import { FileText, Trash2, UploadCloud } from 'lucide-react';
import { cn } from '../utils';

export interface UploadedFileItem {
  id: string;
  name: string;
  sizeBytes: number;
  type: string;
}

export interface FileUploaderProps {
  accept?: string;
  maxSizeMb?: number;
  multiple?: boolean;
  files: UploadedFileItem[];
  onFilesAdd: (files: UploadedFileItem[]) => void;
  onFileRemove: (id: string) => void;
  label?: string;
}

export function FileUploader({
  accept = '.pdf,.png,.jpg,.jpeg,.webp,.csv',
  maxSizeMb = 10,
  multiple = true,
  files,
  onFilesAdd,
  onFileRemove,
  label = 'Upload KYC, brochures, or floor plans',
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileList = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const maxBytes = maxSizeMb * 1024 * 1024;
    const accepted: UploadedFileItem[] = [];
    for (const file of Array.from(list)) {
      if (file.size > maxBytes) {
        setErrorMsg(`${file.name} exceeds ${maxSizeMb} MB limit.`);
        continue;
      }
      accepted.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        sizeBytes: file.size,
        type: file.type || 'application/octet-stream',
      });
    }
    if (accepted.length > 0) {
      setErrorMsg(null);
      onFilesAdd(accepted);
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFileList(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center justify-center rounded-[var(--pc-radius-card)] border-2 border-dashed p-6 text-center transition-colors',
          dragging
            ? 'border-[var(--pc-primary)] bg-[var(--pc-primary-soft)]/40'
            : 'border-[var(--pc-border-strong)] bg-[var(--pc-surface)]',
        )}
      >
        <UploadCloud className="h-8 w-8 text-[var(--pc-primary)]" aria-hidden="true" />
        <p className="mt-2 text-sm font-medium text-[var(--pc-text)]">{label}</p>
        <p className="mt-0.5 text-xs text-[var(--pc-text-muted)]">
          Drag and drop or{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="font-semibold text-[var(--pc-primary)] underline cursor-pointer"
          >
            browse files
          </button>{' '}
          (max {maxSizeMb} MB)
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          aria-label={label}
          onChange={(e) => {
            handleFileList(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {errorMsg ? (
        <p role="alert" className="text-xs font-medium text-[var(--pc-danger)]">
          {errorMsg}
        </p>
      ) : null}

      {files.length > 0 ? (
        <ul className="space-y-1.5">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2 truncate">
                <FileText className="h-4 w-4 shrink-0 text-[var(--pc-primary)]" aria-hidden="true" />
                <span className="truncate font-medium text-[var(--pc-text)]">{file.name}</span>
                <span className="text-[var(--pc-text-muted)]">
                  ({Math.max(1, Math.round(file.sizeBytes / 1024))} KB)
                </span>
              </div>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => onFileRemove(file.id)}
                className="rounded p-1 text-[var(--pc-text-muted)] hover:bg-[var(--pc-danger-soft)] hover:text-[var(--pc-danger)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
