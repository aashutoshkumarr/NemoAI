import { buildSampleStatementTransactions } from '../data/demoData';

const DEFAULT_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

/**
 * Uploads a selected PDF bank statement to the Node.js backend for extraction.
 * Falls back cleanly to a realistic editable preview when backend isn't connected.
 */
export async function parseStatementPDF({ file, currency = 'INR', backendUrl }) {
  const base = (backendUrl || DEFAULT_BACKEND_URL || '').trim().replace(/\/+$/, '');

  if (base && file?.uri) {
    try {
      const formData = new FormData();
      formData.append('statement', {
        uri: file.uri,
        name: file.name || 'statement.pdf',
        type: file.mimeType || 'application/pdf',
      });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      const res = await fetch(`${base}/api/statements/parse`, {
        method: 'POST',
        body: formData,
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.transactions) && data.transactions.length > 0) {
          return {
            source: 'backend-pdf',
            filename: data.filename || file.name,
            note: data.note,
            transactions: data.transactions,
          };
        }
        return {
          source: 'backend-empty',
          filename: data.filename || file.name,
          note: data.note || 'No rows matched in this PDF. Showing sample preview so you can test the import flow.',
          transactions: buildSampleStatementTransactions(currency),
        };
      }
    } catch (err) {
      console.warn('PDF backend upload failed, falling back to demo extractor:', err.message);
    }
  }

  // Graceful demo/offline extraction preview
  return {
    source: 'demo-preview',
    filename: file?.name || 'Sample_Bank_Statement.pdf',
    note: base
      ? 'Backend was unreachable, so Nemo loaded a sample extraction preview. Review and edit before importing.'
      : 'Demo extraction mode (connect your Node.js backend URL in Settings for live PDF parsing). Review and edit rows below!',
    transactions: buildSampleStatementTransactions(currency),
  };
}
