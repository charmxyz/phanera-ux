/**
 * Full-page Phanera screen in Jira (top bar: Apps → Phanera).
 *
 * The flow is a small state machine with four screens:
 *   home      paste a URL (or pick a recent website / test)
 *   scanning  Phanera reads the site; we poll its status and show the stage
 *   setup     pick the user task and the personas, then start the test
 *   running   live status of each persona; when done, the conclusion and findings
 *
 * All data comes from the resolver functions in src/resolvers/runner.js.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Checkbox,
  DynamicTable,
  Heading,
  Inline,
  Link,
  LoadingButton,
  Lozenge,
  ProgressBar,
  ProgressTracker,
  RadioGroup,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Text,
  Textfield,
} from '@forge/react';
import { invoke } from '@forge/bridge';

// How often to ask Phanera for progress while something runs. Every poll is one Forge
// invocation plus one API call, so don't go much faster than this.
const POLL_MS = 4000;

const SCANNING = ['queued', 'fetching', 'discovering', 'extracting', 'analysing'];
const TEST_RUNNING = ['queued', 'running', 'evaluating'];
const CUSTOM_TASK = '__custom__';

/** Calls a resolver and unwraps `{ ok, data }`, throwing a readable error otherwise. */
async function call(name, payload) {
  const result = await invoke(name, payload);
  if (!result?.ok) throw new Error(result?.message ?? 'Something went wrong. Try again.');
  return result.data;
}

/** Re-runs `fn` every POLL_MS while `active` is true. Stops when the screen changes. */
function usePolling(fn, active) {
  const saved = useRef(fn);
  saved.current = fn;
  useEffect(() => {
    if (!active) return undefined;
    let stopped = false;
    let timer;
    const tick = async () => {
      await saved.current();
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [active]);
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------------------------------
// App: owns which screen is showing and the ids passed between screens.
// ---------------------------------------------------------------------------------------
const App = () => {
  const [screen, setScreen] = useState({ name: 'home' });
  const go = useCallback((name, props = {}) => setScreen({ name, ...props }), []);

  return (
    <Box padding="space.300">
      <Stack space="space.300">
        <Stack space="space.050">
          <Heading as="h1">Phanera</Heading>
          <Text>AI personas test your website in real browsers and report what gets in their way.</Text>
        </Stack>
        {screen.name === 'home' && <Home go={go} />}
        {screen.name === 'scanning' && <Scanning websiteId={screen.websiteId} go={go} />}
        {screen.name === 'setup' && <Setup websiteId={screen.websiteId} go={go} />}
        {screen.name === 'running' && <Running testId={screen.testId} go={go} />}
      </Stack>
    </Box>
  );
};

// ---------------------------------------------------------------------------------------
// Home: paste a URL, or continue from a recent website or test.
// ---------------------------------------------------------------------------------------
const Home = ({ go }) => {
  const [overview, setOverview] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    call('getOverview').then(setOverview, (e) => setLoadError(e.message));
  }, []);

  const scan = async () => {
    setBusy(true);
    setError(null);
    try {
      const { websiteId, reused } = await call('scanWebsite', { url });
      go(reused ? 'setup' : 'scanning', { websiteId });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  if (loadError) {
    return (
      <SectionMessage appearance="warning" title="Phanera isn't available">
        <Text>{loadError}</Text>
        <Text>A Jira admin can connect Phanera in Settings → Apps → Phanera.</Text>
      </SectionMessage>
    );
  }
  if (!overview) return <Spinner label="Loading" />;

  const { account, websites, tests } = overview;
  const analysed = websites.filter((w) => w.status === 'complete' || w.status === 'partial').slice(0, 6);

  return (
    <Stack space="space.400">
      <Stack space="space.150">
        <Heading as="h2">Test a website</Heading>
        <Text>Paste the address of the site you want to test. Phanera reads it first (about a minute), then you pick a task and personas.</Text>
        <Box xcss={{ maxWidth: '640px' }}>
          <Inline space="space.100" alignBlock="center">
            <Box xcss={{ flexGrow: 1 }}>
              <Textfield name="url" placeholder="https://your-site.com" value={url} onChange={(e) => setUrl(e.target.value)} />
            </Box>
            <LoadingButton appearance="primary" isLoading={busy} isDisabled={!url.trim()} onClick={scan}>
              Analyse website
            </LoadingButton>
          </Inline>
        </Box>
        {error && (
          <SectionMessage appearance="error">
            <Text>{error}</Text>
          </SectionMessage>
        )}
        <Text>
          Signed in to Phanera as <Strong>{account.email}</Strong> · {plural(account.tests.remaining, 'test')} left on the {account.plan} plan
        </Text>
      </Stack>

      {analysed.length > 0 && (
        <Stack space="space.100">
          <Heading as="h3">Your analysed websites</Heading>
          <Inline space="space.100" shouldWrap>
            {analysed.map((w) => (
              <Button key={w.id} onClick={() => go('setup', { websiteId: w.id })}>
                {w.title || w.domain}
              </Button>
            ))}
          </Inline>
        </Stack>
      )}

      {tests.length > 0 && (
        <Stack space="space.100">
          <Heading as="h3">Recent tests</Heading>
          <DynamicTable
            head={{ cells: [{ key: 'task', content: 'Task' }, { key: 'site', content: 'Website' }, { key: 'status', content: 'Status' }, { key: 'open', content: '' }] }}
            rows={tests.map((t) => ({
              key: t.id,
              cells: [
                { key: 'task', content: t.title },
                { key: 'site', content: t.domain ?? '' },
                { key: 'status', content: <TestStatus status={t.status} /> },
                { key: 'open', content: <Button appearance="subtle" onClick={() => go('running', { testId: t.id })}>View</Button> },
              ],
            }))}
          />
        </Stack>
      )}
    </Stack>
  );
};

// ---------------------------------------------------------------------------------------
// Scanning: poll the website until its analysis finishes.
// ---------------------------------------------------------------------------------------
const STAGES = [
  { id: 'queued', label: 'Queued', statuses: ['queued'] },
  { id: 'reading', label: 'Reading pages', statuses: ['fetching', 'discovering', 'extracting'] },
  { id: 'analysing', label: 'Understanding the site', statuses: ['analysing'] },
  { id: 'ready', label: 'Ready', statuses: ['complete', 'partial'] },
];

const Scanning = ({ websiteId, go }) => {
  const [website, setWebsite] = useState(null);
  const [error, setError] = useState(null);

  usePolling(async () => {
    try {
      const w = await call('getWebsite', { id: websiteId });
      setWebsite(w);
      if (w.status === 'complete' || w.status === 'partial') go('setup', { websiteId });
    } catch (e) {
      setError(e.message);
    }
  }, !error && website?.status !== 'failed');

  if (error) return <Problem message={error} onBack={() => go('home')} />;
  if (website?.status === 'failed') {
    return <Problem title="Phanera couldn't read this website" message={website.error ?? 'The analysis failed.'} onBack={() => go('home')} />;
  }

  const current = Math.max(0, STAGES.findIndex((s) => s.statuses.includes(website?.status ?? 'queued')));
  return (
    <Stack space="space.200">
      <Heading as="h2">Reading {website?.domain ?? 'the website'}</Heading>
      <Text>Phanera visits the main pages to understand who the site is for, then suggests tasks and personas. This usually takes a minute or two.</Text>
      <ProgressTracker
        items={STAGES.map((s, i) => ({
          id: s.id,
          label: s.label,
          percentageComplete: i < current ? 100 : 0,
          status: i < current ? 'visited' : i === current ? 'current' : 'unvisited',
        }))}
      />
      <ProgressBar isIndeterminate ariaLabel="Analysing the website" />
    </Stack>
  );
};

// ---------------------------------------------------------------------------------------
// Setup: choose the task and personas, then start the test.
// ---------------------------------------------------------------------------------------
const Setup = ({ websiteId, go }) => {
  const [website, setWebsite] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [task, setTask] = useState(null);
  const [customTask, setCustomTask] = useState('');
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    call('getWebsite', { id: websiteId }).then(
      (w) => {
        setWebsite(w);
        setTask(w.suggestedGoals[0] ?? CUSTOM_TASK);
        // Pre-select as many suggested personas as the plan allows.
        setSelected(w.suggestedPersonas.slice(0, w.limits.personasPerTest).map((_, i) => i));
      },
      (e) => setLoadError(e.message),
    );
  }, [websiteId]);

  if (loadError) return <Problem message={loadError} onBack={() => go('home')} />;
  if (!website) return <Spinner label="Loading the website" />;

  const goal = task === CUSTOM_TASK ? customTask.trim() : task;
  const limit = website.limits.personasPerTest;
  const toggle = (i) => setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));

  let blocker = null;
  if (!goal || goal.length < 5) blocker = 'Choose a task or describe your own.';
  else if (selected.length === 0) blocker = 'Select at least one persona.';
  else if (selected.length > limit) blocker = `Your ${website.limits.plan} plan allows up to ${limit} personas per test.`;
  else if (website.tests.remaining < 1) blocker = 'You have no tests left on your Phanera plan.';

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const personas = selected.map((i) => website.suggestedPersonas[i]);
      const { testId } = await call('startTest', { websiteId, goal, personas });
      go('running', { testId });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <Stack space="space.400">
      <Stack space="space.050">
        <Heading as="h2">Set up a test on {website.title || website.domain}</Heading>
        <Text>{website.url}</Text>
      </Stack>

      <Stack space="space.100">
        <Heading as="h3">1. What should the personas try to do?</Heading>
        <RadioGroup
          name="task"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          options={[
            ...website.suggestedGoals.map((g) => ({ name: 'task', value: g, label: g })),
            { name: 'task', value: CUSTOM_TASK, label: 'Write my own task' },
          ]}
        />
        {task === CUSTOM_TASK && (
          <Box xcss={{ maxWidth: '640px' }}>
            <Textfield
              name="customTask"
              placeholder="e.g. Can a first-time buyer check out with a discount code?"
              value={customTask}
              onChange={(e) => setCustomTask(e.target.value)}
            />
          </Box>
        )}
      </Stack>

      <Stack space="space.100">
        <Heading as="h3">2. Who should try it?</Heading>
        <Text>
          Each persona attempts the same task, driven by a different motivation. Select up to {limit}.
        </Text>
        {website.suggestedPersonas.length === 0 && <Text>Phanera did not suggest personas for this site. Re-analyse it in Phanera and try again.</Text>}
        <Stack space="space.150">
          {website.suggestedPersonas.map((p, i) => (
            <Stack key={`${p.name}-${i}`} space="space.025">
              <Checkbox
                name={`persona-${i}`}
                value={String(i)}
                label={`${p.name} · ${p.role}${p.device === 'mobile' ? ' · mobile' : ''}`}
                isChecked={selected.includes(i)}
                onChange={() => toggle(i)}
              />
              <Box paddingInlineStart="space.300">
                <Text>{p.goal}</Text>
              </Box>
            </Stack>
          ))}
        </Stack>
      </Stack>

      <Stack space="space.100">
        {error && (
          <SectionMessage appearance="error">
            <Text>{error}</Text>
          </SectionMessage>
        )}
        <Inline space="space.150" alignBlock="center">
          <LoadingButton appearance="primary" isLoading={busy} isDisabled={Boolean(blocker)} onClick={start}>
            Run test
          </LoadingButton>
          <Button appearance="subtle" onClick={() => go('home')}>
            Back
          </Button>
          <Text>{blocker ?? `Uses 1 test · ${website.tests.remaining} left`}</Text>
        </Inline>
      </Stack>
    </Stack>
  );
};

// ---------------------------------------------------------------------------------------
// Running: live persona progress, then the result.
// ---------------------------------------------------------------------------------------
const OUTCOME = {
  success: { label: 'Succeeded', appearance: 'success' },
  partial_success: { label: 'Partly succeeded', appearance: 'moved' },
  failed: { label: 'Failed', appearance: 'removed' },
  abandoned: { label: 'Gave up', appearance: 'removed' },
  blocked: { label: 'Blocked', appearance: 'removed' },
  inconclusive: { label: 'Inconclusive', appearance: 'default' },
};

const Running = ({ testId, go }) => {
  const [test, setTest] = useState(null);
  const [error, setError] = useState(null);
  const running = !test || TEST_RUNNING.includes(test.status);

  usePolling(async () => {
    try {
      setTest(await call('getTest', { id: testId }));
    } catch (e) {
      setError(e.message);
    }
  }, running && !error);

  if (error) return <Problem message={error} onBack={() => go('home')} />;
  if (!test) return <Spinner label="Loading the test" />;

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center">
          <Heading as="h2">{test.title}</Heading>
          <TestStatus status={test.status} stopping={test.stopping} />
        </Inline>
        <Text>{test.website ? test.website.url : ''}</Text>
        {running && <ProgressBar isIndeterminate ariaLabel="Test in progress" />}
      </Stack>

      <DynamicTable
        head={{ cells: [{ key: 'p', content: 'Persona' }, { key: 's', content: 'Status' }, { key: 'a', content: 'Actions' }, { key: 'n', content: 'Now' }] }}
        rows={test.sessions.map((s) => ({
          key: s.id,
          cells: [
            { key: 'p', content: `${s.persona.name} · ${s.persona.role}` },
            { key: 's', content: <SessionStatus session={s} /> },
            { key: 'a', content: String(s.actions) },
            { key: 'n', content: s.status === 'running' ? s.currentActivity ?? 'Browsing…' : '' },
          ],
        }))}
      />

      {!running && <Result test={test} />}

      <Inline space="space.150">
        <Link href={test.reportUrl} openNewTab>
          {running ? 'Watch it live in Phanera' : 'Open the full report in Phanera'}
        </Link>
        <Button appearance="subtle" onClick={() => go('home')}>
          Run another test
        </Button>
      </Inline>
    </Stack>
  );
};

/** The finished test: conclusion, findings by severity and the top fixes. */
const Result = ({ test }) => {
  if (test.status === 'failed') {
    return (
      <SectionMessage appearance="error" title="The test could not finish">
        <Text>{test.error ?? 'Something went wrong while testing. Any credit used has been refunded.'}</Text>
      </SectionMessage>
    );
  }
  const { bySeverity, total } = test.findings;
  return (
    <Stack space="space.200">
      {test.conclusion && (
        <SectionMessage appearance="information" title="Conclusion">
          <Text>{test.conclusion}</Text>
        </SectionMessage>
      )}
      <Inline space="space.100" alignBlock="center">
        <Strong>{plural(total, 'finding')}</Strong>
        {bySeverity.critical > 0 && <Lozenge appearance="removed" isBold>{`${bySeverity.critical} critical`}</Lozenge>}
        {bySeverity.high > 0 && <Lozenge appearance="removed">{`${bySeverity.high} high`}</Lozenge>}
        {bySeverity.medium > 0 && <Lozenge appearance="moved">{`${bySeverity.medium} medium`}</Lozenge>}
        {bySeverity.low > 0 && <Lozenge>{`${bySeverity.low} low`}</Lozenge>}
      </Inline>
      {test.topFixes.length > 0 && (
        <Stack space="space.050">
          <Strong>Top fixes</Strong>
          {test.topFixes.map((f) => (
            <Text key={f}>• {f}</Text>
          ))}
        </Stack>
      )}
      {test.status === 'partial' && test.error && <Text>{test.error}</Text>}
    </Stack>
  );
};

// ---------------------------------------------------------------------------------------
// Small shared pieces.
// ---------------------------------------------------------------------------------------
const TestStatus = ({ status, stopping }) => {
  if (stopping) return <Lozenge appearance="moved">Stopping</Lozenge>;
  const map = {
    queued: ['Queued', 'default'],
    running: ['Running', 'inprogress'],
    evaluating: ['Writing report', 'inprogress'],
    complete: ['Complete', 'success'],
    partial: ['Partly complete', 'moved'],
    failed: ['Failed', 'removed'],
  };
  const [label, appearance] = map[status] ?? [status, 'default'];
  return <Lozenge appearance={appearance}>{label}</Lozenge>;
};

const SessionStatus = ({ session }) => {
  if (session.status === 'completed' && session.outcome) {
    const o = OUTCOME[session.outcome] ?? { label: session.outcome, appearance: 'default' };
    return <Lozenge appearance={o.appearance}>{o.label}</Lozenge>;
  }
  if (session.status === 'running') return <Lozenge appearance="inprogress">Testing</Lozenge>;
  if (session.status === 'failed') return <Lozenge appearance="removed">Error</Lozenge>;
  return <Lozenge>Waiting</Lozenge>;
};

const Problem = ({ title = 'Something went wrong', message, onBack }) => (
  <Stack space="space.150">
    <SectionMessage appearance="error" title={title}>
      <Text>{message}</Text>
    </SectionMessage>
    <Inline>
      <Button onClick={onBack}>Back</Button>
    </Inline>
  </Stack>
);

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
