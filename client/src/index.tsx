/**
 * Vault AI — React Native client (iOS / Android / web via react-native-web,
 * one tree). Same surfaces as the declarative product-ui contribution:
 * Summarise, Ask AI, Rewrite, Extract tasks, Generate title, and the
 * settings form (concise / include sources) with its honest states.
 *
 * The host injects everything privileged: function invocation for this
 * product's own release, own-settings storage, and AI provider status.
 * This component never sees a URL, a bearer token, a provider key or a
 * native module, and it never simulates output — no provider means the
 * actions are disabled and it says so. Bridge gates: client/README.md.
 */
import React, {useState} from 'react';
import {View} from 'react-native';
import {ActionButton, Note, Screen, Section, TextField, ToggleRow} from './ui';

export type VaultAiFunction = 'summarise' | 'ask-note' | 'rewrite' | 'extract-tasks' | 'generate-title';
export const VAULT_AI_FUNCTION_IDS: Record<VaultAiFunction, string> = {
  summarise: 'digital.modula.vault-notes.ai.function.summarise',
  'ask-note': 'digital.modula.vault-notes.ai.function.ask-note',
  rewrite: 'digital.modula.vault-notes.ai.function.rewrite',
  'extract-tasks': 'digital.modula.vault-notes.ai.function.extract-tasks',
  'generate-title': 'digital.modula.vault-notes.ai.function.generate-title',
};
export interface VaultAiPreferences { concise: boolean; includeSources: boolean }

export interface VaultAiHost {
  /** null = no AI provider configured. A name is host-written, never a key. */
  providerName: string | null;
  invoke(fn: VaultAiFunction, input: {question?: string}): Promise<{text: string}>;
  savePreferences(p: VaultAiPreferences): Promise<void>;
}

const ACTIONS: readonly {id: VaultAiFunction; label: string}[] = [
  {id: 'summarise', label: 'Summarise'},
  {id: 'rewrite', label: 'Rewrite'},
  {id: 'extract-tasks', label: 'Extract tasks'},
  {id: 'generate-title', label: 'Generate title'},
];

export function VaultAiActions({host, hasSelection}: {host: VaultAiHost; hasSelection: boolean}) {
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState<VaultAiFunction | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!host.providerName) {
    return <Section title="Vault AI"><Note>No AI provider is configured. Vault AI will not generate or simulate output.</Note></Section>;
  }
  const run = (fn: VaultAiFunction) => {
    setBusy(fn); setError(null); setResult(null);
    void host.invoke(fn, fn === 'ask-note' ? {question: question.trim()} : {})
      .then(r => setResult(r.text))
      .catch(() => setError('That did not work. Your note is unchanged — try again.'))
      .finally(() => setBusy(null));
  };
  return (
    <Section title="Vault AI">
      <Note>Provider: {host.providerName}. Only the selected note is sent, and only when you choose an action.</Note>
      <View style={{gap: 8}}>
        {ACTIONS.map(a => (
          <ActionButton key={a.id} label={busy === a.id ? 'Working…' : a.label}
            disabled={busy !== null || !hasSelection} onPress={() => run(a.id)} />
        ))}
      </View>
      {!hasSelection ? <Note>Open or select a note first.</Note> : null}
      <TextField label="Ask AI about this note" value={question} onChange={setQuestion} placeholder="Your question" />
      <ActionButton label={busy === 'ask-note' ? 'Working…' : 'Ask AI'} primary
        disabled={busy !== null || !hasSelection || !question.trim()} onPress={() => run('ask-note')} />
      {error ? <Note danger>{error}</Note> : null}
      {result ? <Note>{result}</Note> : null}
    </Section>
  );
}

export function VaultAiSettings({host, initial}: {host: VaultAiHost; initial: VaultAiPreferences}) {
  const [p, setP] = useState(initial);
  const [status, setStatus] = useState<string | null>(null);
  return (
    <Screen title="Vault AI settings">
      <Section>
        <Note>{host.providerName ? `AI provider: ${host.providerName}` : 'No AI provider is configured. Vault AI will not generate or simulate output.'}</Note>
        <ToggleRow label="Prefer concise responses" value={p.concise}
          onChange={concise => setP({...p, concise})} />
        <ToggleRow label="Include source references when available" value={p.includeSources}
          onChange={includeSources => setP({...p, includeSources})} />
        <ActionButton label="Save AI preferences" primary onPress={() => {
          void host.savePreferences(p).then(() => setStatus('Saved.'))
            .catch(() => setStatus('Vault AI settings are unavailable. Nothing was changed.'));
        }} />
        {status ? <Note>{status}</Note> : null}
      </Section>
    </Screen>
  );
}
