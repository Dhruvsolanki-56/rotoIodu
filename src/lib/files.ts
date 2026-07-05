/**
 * File helpers — authenticated upload to /upload and authenticated download+open
 * of files served under /static/uploads/* (which require a Bearer token).
 */
// SDK 54 introduced a new File/Paths API; the classic functions used here
// (downloadAsync, writeAsStringAsync, cacheDirectory, EncodingType) now live
// under the /legacy entry point.
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { API_BASE_URL, resolveUrl, DEMO_MODE } from '../config';
import { getToken } from '../api/storage';

export interface PickedFile {
  uri: string;
  name: string;
  mimeType?: string;
}

export interface UploadResult {
  url: string;
  file_name: string;
  size: number;
}

/** Upload a picked file to the backend and return its served URL. */
export async function uploadFile(
  entityType: 'deal' | 'customer' | 'invoice' | 'project' | 'equipment' | 'production',
  entityId: number,
  file: PickedFile,
  projectId = 0,
): Promise<UploadResult> {
  if (DEMO_MODE) {
    return { url: `/demo/uploads/${file.name}`, file_name: file.name, size: 0 };
  }
  const token = await getToken();
  const form = new FormData();
  // React Native FormData file shape
  form.append('file', {
    uri: file.uri,
    name: file.name,
    type: file.mimeType || 'application/octet-stream',
  } as any);
  form.append('entity_type', entityType);
  form.append('entity_id', String(entityId));
  form.append('project_id', String(projectId));

  const res = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      // NB: do NOT set Content-Type — fetch sets the multipart boundary itself.
    },
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.detail || `Upload failed (${res.status})`);
  }
  return res.json();
}

/** Build a CSV string from an array of objects (columns from the first row's keys, or provided). */
export function toCSV(rows: Record<string, unknown>[], columns?: string[]): string {
  if (rows.length === 0) return '';
  const cols = columns || Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = cols.join(',');
  const body = rows.map((r) => cols.map((c) => esc(r[c])).join(',')).join('\n');
  return `${header}\n${body}`;
}

/** Write a CSV string to a cache file and open the OS share sheet. */
export async function shareCSV(fileName: string, csv: string): Promise<void> {
  const safe = fileName.replace(/[^\w.\-]/g, '_');
  const target = `${FileSystem.cacheDirectory}${safe}${safe.endsWith('.csv') ? '' : '.csv'}`;
  await FileSystem.writeAsStringAsync(target, csv, { encoding: FileSystem.EncodingType.UTF8 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(target, { mimeType: 'text/csv', dialogTitle: fileName });
  }
}

/** Download an invoice PDF (authenticated) and open it. */
export async function openInvoicePdf(invoiceId: number, invoiceNumber?: string): Promise<void> {
  await openAuthedFile(`/api/v1/invoices/${invoiceId}/pdf`, `${invoiceNumber || `invoice-${invoiceId}`}.pdf`);
}

/** Download an authenticated file to a cache path and open the OS share/preview sheet. */
export async function openAuthedFile(fileUrl: string, fileName?: string): Promise<void> {
  if (DEMO_MODE) {
    throw new Error('File preview is disabled in demo mode.');
  }
  const absolute = resolveUrl(fileUrl);
  if (!absolute) throw new Error('Invalid file URL');
  const token = await getToken();
  const safeName = (fileName || absolute.split('/').pop() || 'file').replace(/[^\w.\-]/g, '_');
  const target = `${FileSystem.cacheDirectory}${Date.now()}_${safeName}`;

  const result = await FileSystem.downloadAsync(absolute, target, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (result.status !== 200) {
    throw new Error(`Could not download file (${result.status})`);
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(result.uri);
  }
}
