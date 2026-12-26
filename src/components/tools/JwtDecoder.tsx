import React, { useCallback, useState, useMemo } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { ShieldAlert, ShieldCheck, ShieldX, Clock, AlertTriangle, Copy, Check } from 'lucide-react';
import { ErrorNote, Field, ToolPanel } from '../common/ToolParts';
import { useToast, useWork } from '@/hooks';
import { highlightJson } from '@/utils/highlightJson';
import { decodeJwt, verifyJwt } from '@/services/jwt';

// Signed with the example secret, so that checking the signature can be tried too
const SAMPLE_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkZXZlbG9wZXItMTI0NSIsIm5hbWUiOiJBbGV4IFJpdmVyYSIsImFkbWluIjp0cnVlLCJpc3MiOiJodHRwczovL2F1dGguZXhhbXBsZS5jb20iLCJhdWQiOiJkZXZkZXNrLWFwaSIsImlhdCI6MTUxNjIzOTAyMiwiZXhwIjoxOTE2MjM5MDIyfQ.xH892dk7pgnAojJIGqR-AVuryhyQ-6rxlTQLa-Xwszs';
const SAMPLE_SECRET = 'example-secret';

export const JwtDecoder: React.FC = () => {
  const { showToast } = useToast();
  const [token, setToken] = useState<string>(SAMPLE_JWT);
  const [copiedPart, setCopiedPart] = useState<string | null>(null);

  const decoded = useMemo(() => decodeJwt(token), [token]);
  const [key, setKey] = useState('');
  const isReadable = decoded?.error === null;
  const verify = useCallback(async () => (key.trim() && isReadable ? { matches: await verifyJwt(token, key) } : null), [token, key, isReadable]);
  const { value: check, error: keyError } = useWork(verify);

  const copyToClipboard = (text: string, part: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPart(part);
    showToast(`Copied ${part}`, 'success', 1500);
    setTimeout(() => setCopiedPart(null), 1500);
  };

  return (
    <ToolLayout
      toolId="jwt-decoder"
      title="JWT Decoder"
      description="Read a JSON Web Token and check its signature."
      actions={
        <div className="toolbar-group">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setToken(SAMPLE_JWT);
              setKey(SAMPLE_SECRET);
            }}
          >
            Load Sample JWT
          </button>
          <button className="btn btn-subtle btn-sm" onClick={() => setToken('')}>
            Clear
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Token Input Box */}
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>Encoded Token</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Read in this browser. Never sent anywhere.
            </span>
          </div>
          <textarea
            className="tool-editor-area"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            aria-label="JSON Web Token"
            placeholder="Paste JWT here (e.g. eyJhbGci...)..."
            style={{ minHeight: '90px', height: '90px' }}
            spellCheck={false}
          />
        </div>

        {decoded?.error ? (
          <div
            style={{
              backgroundColor: 'var(--danger-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 14px',
              color: 'var(--danger)',
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <AlertTriangle size={16} />
            <span>{decoded.error}</span>
          </div>
        ) : decoded?.error === null ? (
          <>
            {/* Claims & Expiration Status Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {decoded.isExpired === false && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      color: 'var(--success)',
                      fontWeight: 600,
                      fontSize: 13,
                    }}
                  >
                    <Clock size={16} />
                    Not expired
                  </span>
                )}
                {decoded.isExpired === true && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      color: 'var(--danger)',
                      fontWeight: 600,
                      fontSize: 13,
                    }}
                  >
                    <AlertTriangle size={16} />
                    Expired
                  </span>
                )}
                {decoded.isExpired === null && (
                  <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    No expiration (`exp`) claim specified
                  </span>
                )}
                {decoded.expDate && (
                  <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                    Expires: {decoded.expDate.toLocaleString()}
                  </span>
                )}
                {decoded.iatDate && (
                  <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    Issued: {decoded.iatDate.toLocaleString()}
                  </span>
                )}
              </div>

              <span className={check ? (check.matches ? 'good' : 'bad') : 'muted'} role="status" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                {check ? check.matches ? <ShieldCheck size={16} /> : <ShieldX size={16} /> : <ShieldAlert size={16} />}
                {check ? (check.matches ? 'The signature matches the key' : 'The signature does not match the key') : 'Signature not checked yet'}
              </span>
            </div>

            {/* Decoded Sections: Header & Payload & Signature */}
            <div className="tool-split-container" style={{ minHeight: '360px' }}>
              {/* Header */}
              <div className="tool-panel">
                <div className="tool-panel-header">
                  <span>Header (Algorithm & Type)</span>
                  <button
                    className="btn btn-subtle btn-sm"
                    onClick={() =>
                      copyToClipboard(decoded.header, 'Header')
                    }
                  >
                    {copiedPart === 'Header' ? <Check size={16} /> : <Copy size={16} />}
                    <span>{copiedPart === 'Header' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre
                  className="tool-editor-area"
                  style={{ color: 'var(--text-primary)', margin: 0 }}
                >
                  {highlightJson(decoded.header)}
                </pre>
              </div>

              {/* Payload */}
              <div className="tool-panel">
                <div className="tool-panel-header">
                  <span>Payload (Claims & Data)</span>
                  <button
                    className="btn btn-subtle btn-sm"
                    onClick={() =>
                      copyToClipboard(decoded.payload, 'Payload')
                    }
                  >
                    {copiedPart === 'Payload' ? <Check size={16} /> : <Copy size={16} />}
                    <span>{copiedPart === 'Payload' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre
                  className="tool-editor-area"
                  style={{ color: 'var(--text-primary)', margin: 0 }}
                >
                  {highlightJson(decoded.payload)}
                </pre>
              </div>
            </div>

            <ToolPanel title="Check the signature">
              <div className="tool-form">
                <Field label="Shared secret (HS256), or public key as PEM or JWK (RS256, PS256, ES256)">
                  <textarea rows={3} value={key} onChange={(e) => setKey(e.target.value)} placeholder="Paste the secret or -----BEGIN PUBLIC KEY-----" spellCheck={false} autoCapitalize="none" autoComplete="off" />
                </Field>
                {key.trim() && keyError && <ErrorNote>{keyError}</ErrorNote>}
              </div>
            </ToolPanel>

            {/* Signature Block */}
            <div className="tool-panel">
              <div className="tool-panel-header">
                <span>Signature (Raw base64url)</span>
                <button
                  className="btn btn-subtle btn-sm"
                  onClick={() => copyToClipboard(decoded.signature || '', 'Signature')}
                >
                  {copiedPart === 'Signature' ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copiedPart === 'Signature' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div
                style={{
                  padding: '10px 14px',
                  backgroundColor: 'var(--bg-code)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 13,
                  wordBreak: 'break-all',
                  color: 'var(--text-secondary)',
                }}
              >
                {decoded.signature}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </ToolLayout>
  );
};
