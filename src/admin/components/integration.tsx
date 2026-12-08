/** Shared building blocks for every integration page: status pill, Test/Live switch, Check connection, settings form. */
import { useEffect, useState, type ReactNode } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { adminApi } from '../services';
import type { IntegrationId, IntegrationState } from '../services/types';
import { missingFor } from '../services/integrationRules';
import { useAdminQuery, useMutate } from '../hooks/useAdminQuery';
import { ago } from '../lib';
import { useUi } from '../../stores/ui';
import { Btn, Card, Check, Loading, Notice, PageHeader, Pill, Segmented, SecretInput, SplitLayout, TextInput } from './ui';

export const isConnected = (s?: IntegrationState) => Boolean(s?.lastCheck?.ok && missingFor(s).length === 0);

export const IntegrationStatus = ({ state }: { state?: IntegrationState }) => {
  if (!state) return null;
  const connected = isConnected(state);
  return (
    <span className="inline-flex items-center gap-1.5">
      {connected && <Pill tone={state.mode === 'live' ? 'ok' : 'warn'}>{state.mode === 'live' ? 'LIVE' : 'TEST'}</Pill>}
      <Pill tone={connected ? 'ok' : 'muted'}>{connected ? 'Connected' : 'Not connected'}</Pill>
    </span>
  );
};

export const keysStillNeeded = (s?: IntegrationState) => (s ? missingFor(s).length : 0);

/** Right-hand "Connection" card: 1. Mode, 2. Check connection. */
export const ConnectionCard = ({ state, testHelp, checkHelp }: { state: IntegrationState; testHelp: ReactNode; checkHelp: ReactNode }) => {
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  const canGoLive = isConnected(state);
  const setMode = (mode: 'test' | 'live') => {
    if (mode === 'live' && !canGoLive) { toast({ text: 'Pass Check connection first, then switch to Live.', tone: 'error' }); return; }
    void run(() => adminApi.integrations.save({ ...state, mode }));
  };
  return (
    <Card title="Connection" sub="Check it, try it in test mode, then go live">
      <p className="a-label">1. Mode</p>
      <Segmented label="Mode" value={state.mode} onChange={setMode} options={[{ value: 'test', label: 'Test mode' }, { value: 'live', label: 'Live' }]} />
      <p className="a-help mt-2"><b className="text-fg">{state.mode === 'test' ? 'Test mode: ' : 'Live: '}</b>{state.mode === 'test' ? testHelp : 'Real customers and real money. Switch back to Test mode any time.'}</p>
      <hr className="my-4 border-line" />
      <p className="a-label">2. Check connection</p>
      <p className="text-[0.9em] text-muted">{checkHelp}</p>
      {state.lastCheck ? (
        <div className="mt-3 rounded-btn border border-line p-3 text-[0.85em]">
          <p className="flex items-center gap-2">
            {state.lastCheck.ok ? <CheckCircle2 className="h-4 w-4 text-success" /> : <XCircle className="h-4 w-4 text-danger" />}
            <Pill tone={state.lastCheck.ok ? 'ok' : 'bad'}>{state.lastCheck.ok ? 'Last check passed' : 'Last check failed'}</Pill>
            <span className="text-muted">{ago(state.lastCheck.at)}</span>
          </p>
          <p className="mt-1.5">{state.lastCheck.message}</p>
        </div>
      ) : <p className="a-help mt-2">Not checked since the keys were last saved.</p>}
      <Btn className="mt-3" busy={busy} onClick={() => void run(() => adminApi.integrations.check(state.id))}>Check connection</Btn>
      <p className="a-help mt-2">When the check passes and test mode works as you expect, switch to Live.</p>
    </Card>
  );
};

export interface IntegrationConfig {
  id: IntegrationId;
  title: string;
  intro: ReactNode;
  formTitle: string;
  formSub: string;
  fields?: { key: string; label: string; placeholder?: string; help?: ReactNode }[];
  secrets?: { key: string; label: string; help?: ReactNode; serverOnly?: boolean }[];
  options?: { key: string; label: string; help?: ReactNode }[];
  testHelp: ReactNode;
  checkHelp: ReactNode;
  notice?: ReactNode;
  above?: ReactNode;
  belowForm?: ReactNode;
  side?: ReactNode;
}

/** A whole integration page from a config: header, settings form, connection card and extra panels. */
export const IntegrationPage = (c: IntegrationConfig) => {
  const { data } = useAdminQuery(() => adminApi.integrations.all());
  const state = data?.[c.id];
  const [fields, setFields] = useState<Record<string, string>>({});
  const [options, setOptions] = useState<Record<string, boolean>>({});
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (state) { setFields(state.fields); setOptions(state.options); } }, [state?.id, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!state) return;
    await run(() => adminApi.integrations.save({ ...state, fields, options }, secrets));
    setSecrets({});
    toast({ text: `${c.title} settings saved.` });
  };

  return (
    <>
      <PageHeader title={c.title} intro={c.intro} back={{ to: '/admin/integrations', label: 'Integrations' }} status={<IntegrationStatus state={state} />} />
      {c.notice && <Notice>{c.notice}</Notice>}
      {c.above}
      {!state ? <Loading /> : (
        <SplitLayout
          main={<>
            <Card title={c.formTitle} sub={c.formSub}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {c.fields?.map((f) => (
                  <TextInput key={f.key} label={f.label} placeholder={f.placeholder} help={f.help} value={fields[f.key] ?? ''} onChange={(e) => setFields((x) => ({ ...x, [f.key]: e.target.value }))} />
                ))}
                {c.secrets?.map((s) => (
                  <SecretInput key={s.key} label={s.label} help={s.help} serverOnly={s.serverOnly} isSet={Boolean(state.secrets[s.key])} value={secrets[s.key] ?? ''} onChange={(v) => setSecrets((x) => ({ ...x, [s.key]: v }))} />
                ))}
              </div>
              {c.options && (
                <div className="mt-5 space-y-3 border-t border-line pt-4">
                  {c.options.map((o) => <Check key={o.key} label={o.label} help={o.help} checked={Boolean(options[o.key])} onChange={(v) => setOptions((x) => ({ ...x, [o.key]: v }))} />)}
                </div>
              )}
              <Btn className="mt-5" busy={busy} onClick={() => void save()}>Save</Btn>
              <p className="a-help mt-3">Keys are never shown again after saving. In this preview they are not stored at all; a real backend keeps them on the server.</p>
            </Card>
            {c.belowForm}
          </>}
          side={<>
            <ConnectionCard state={state} testHelp={c.testHelp} checkHelp={c.checkHelp} />
            {c.side}
          </>}
        />
      )}
    </>
  );
};

/** "Events sent" list used by Pixel and GA4 pages. */
export const EventsCard = ({ events }: { events: { name: string; when: string; where: 'Browser' | 'Server' | 'Both' }[] }) => (
  <Card title="Events sent" bodyClass="p-0">
    <ul>
      {events.map((e) => (
        <li key={e.name} className="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5 last:border-0">
          <div>
            <p className="font-mono text-[0.85em] font-bold">{e.name}</p>
            <p className="text-[0.8em] text-muted">{e.when}</p>
          </div>
          <Pill>{e.where}</Pill>
        </li>
      ))}
    </ul>
  </Card>
);
