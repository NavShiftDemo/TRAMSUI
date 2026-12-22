import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { uploadsService } from '@/services/modules.service';
import { UploadAssetResponse } from '@/types';
import { useTranslation } from '@/hooks/useTranslation';
import { useToastStore } from '@/store';
import { extractErrorMessage } from '@/utils';
import { Input } from '../ui';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

interface ImageUploadFieldProps {
  id?: string;
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  id,
  label,
  value,
  onChange,
  folder,
  required = false,
  disabled = false,
  error,
  placeholder = 'https://res.cloudinary.com/...',
  hint,
  maxLength = 500,
}) => {
  const { t } = useTranslation();
  const toastSuccess = useToastStore((s) => s.success);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sessionUploadRef = useRef<UploadAssetResponse | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const [previewBroken, setPreviewBroken] = useState(false);

  const trimmedUrl = value.trim();
  const hasPreview = Boolean(trimmedUrl) && /^https?:\/\//i.test(trimmedUrl) && !previewBroken;

  useEffect(() => {
    setPreviewBroken(false);
  }, [trimmedUrl]);

  const cleanupSessionUpload = (target: UploadAssetResponse | null) => {
    if (!target?.url && !target?.publicId) return;
    void uploadsService
      .remove({
        publicId: target.publicId ?? undefined,
        url: target.url || undefined,
        resourceType: target.resourceType ?? undefined,
        deliveryType: target.deliveryType ?? undefined,
      })
      .catch(() => {
        // Best-effort cleanup for unsaved session uploads
      });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadErr('');

    if (!file.type.startsWith('image/')) {
      setUploadErr(t('Please select a valid image file (PNG, JPG, WebP, etc.).'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadErr(t('Image file must be 10 MB or smaller.'));
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadsService.upload(file, folder);
      if (!uploaded.url) {
        setUploadErr(t('Upload succeeded but no image URL was returned by the server.'));
        return;
      }
      if (sessionUploadRef.current && sessionUploadRef.current.url !== uploaded.url) {
        cleanupSessionUpload(sessionUploadRef.current);
      }
      sessionUploadRef.current = uploaded;
      onChange(uploaded.url);
      toastSuccess(t('Image uploaded successfully.'));
    } catch (err) {
      setUploadErr(extractErrorMessage(err, 'Failed to upload image.'));
    } finally {
      setUploading(false);
    }
  };

  const handleClear = () => {
    setUploadErr('');
    if (sessionUploadRef.current && sessionUploadRef.current.url === trimmedUrl) {
      cleanupSessionUpload(sessionUploadRef.current);
      sessionUploadRef.current = null;
    }
    onChange('');
  };

  const combinedError = uploadErr || error;

  return (
    <div className="w-full flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-ink leading-snug">
        <span>{t(label)}</span>
        {required && (
          <span
            className="text-danger-text font-semibold text-sm leading-none ml-0.5"
            title={t('Required')}
            aria-hidden="true"
          >
            *
          </span>
        )}
      </label>

      <div className="rounded-xl border border-line bg-elevated/60 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-14 h-14 rounded-lg border border-line bg-surface flex items-center justify-center overflow-hidden shrink-0">
            {hasPreview ? (
              <img
                src={trimmedUrl}
                alt={t(label)}
                className="w-full h-full object-cover"
                onError={() => setPreviewBroken(true)}
              />
            ) : (
              <ImageIcon className="w-5 h-5 text-muted" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              disabled={disabled || uploading}
              onChange={(e) => void handleFileChange(e)}
            />
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent text-accent-ink hover:bg-accent-hover transition-colors disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>
                {uploading
                  ? t('Uploading...')
                  : trimmedUrl
                    ? t('Replace Image')
                    : t('Upload Image')}
              </span>
            </button>

            {trimmedUrl && (
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-line bg-surface text-secondary hover:text-danger-text hover:border-danger/40 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('Remove')}</span>
              </button>
            )}
          </div>
        </div>

        <Input
          id={id}
          type="url"
          inputMode="url"
          maxLength={maxLength}
          disabled={disabled || uploading}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            setUploadErr('');
            onChange(e.target.value);
          }}
        />
      </div>

      {combinedError && <p className="text-xs text-danger-text">{t(combinedError)}</p>}
      {!combinedError && hint && <p className="text-xs text-secondary">{t(hint)}</p>}
    </div>
  );
};

export default ImageUploadField;
