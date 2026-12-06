/**
 * Full-page Phanera screen in Jira (top bar: Apps → Phanera).
 *
 * The flow is a small state machine with four screens:
 *   home      a returning user lands on the website they work on: a new test form for it
 *             (explore, or a task, plus personas) and its past tests, with a website switcher.
 *             A first-time user (no analysed site yet) gets the "add a website" page instead.
 *   add       paste another site's URL (Cancel goes back to the site you came from)
 *   scanning  Phanera reads a newly added site; we poll its status and show the stage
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
  Label,
  Link,
  List,
  ListItem,
  LoadingButton,
  Lozenge,
  ProgressBar,
  ProgressTracker,
  RadioGroup,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Strong,
  Text,
  Textfield,
} from '@forge/react';
import { invoke, view } from '@forge/bridge';

// How often to ask Phanera for progress while something runs. Every poll is one Forge
// invocation plus one API call, so don't go much faster than this.
const POLL_MS = 4000;

const TEST_RUNNING = ['queued', 'running', 'evaluating'];
const ANALYSED = ['complete', 'partial'];
const CUSTOM_TASK = '__custom__';

// What each kind of test costs in Phanera credits (matches Phanera's TEST_CREDITS).
const CREDITS = { explore: 3, goal: 1 };

/**
 * Calls a resolver and unwraps `{ ok, data }`, throwing a readable error otherwise. The error
 * keeps the resolver's `code` (e.g. 'not_connected') so screens can react to it.
 */
async function call(name, payload) {
  const result = await invoke(name, payload);
  if (!result?.ok) {
    const error = new Error(result?.message ?? 'Something went wrong. Try again.');
    error.code = result?.code;
    throw error;
  }
  return result.data;
}

// Errors that mean the Jira site has no working Phanera key: show the connect screen.
const CONNECTION_PROBLEMS = ['not_connected', 'unauthorized'];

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
const siteName = (w) => w?.title || w?.domain || 'Website';
const shortDate = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '');

// ---------------------------------------------------------------------------------------
// App: owns which screen is showing and the ids passed between screens.
// ---------------------------------------------------------------------------------------
const App = () => {
  const [screen, setScreen] = useState({ name: 'home' });
  const go = useCallback((name, props = {}) => setScreen({ name, ...props }), []);

  // Jira already shows the app's name above the page, so screens start with their own heading.
  return (
    <Box paddingBlockEnd="space.300">
      {screen.name === 'home' && <Home websiteId={screen.websiteId} go={go} />}
      {screen.name === 'add' && <AddWebsitePage go={go} onCancel={() => go('home', { websiteId: screen.backTo })} />}
      {screen.name === 'scanning' && <Scanning websiteId={screen.websiteId} go={go} />}
      {screen.name === 'running' && <Running testId={screen.testId} go={go} />}
    </Box>
  );
};

// ---------------------------------------------------------------------------------------
// Home: the website you work on (new test + its tests), or "add your site" the first time.
// ---------------------------------------------------------------------------------------
const Home = ({ go, websiteId: requested }) => {
  const [overview, setOverview] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [currentId, setCurrentId] = useState(null);
  // Bumped after connecting, to load the overview again.
  const [loads, setLoads] = useState(0);

  useEffect(() => {
    setLoadError(null);
    call('getOverview').then(
      (o) => {
        setOverview(o);
        // Open on: the site we were sent to, else the one last used on this Jira site, else the
        // site of their latest test, else their most recently analysed site.
        const analysed = o.websites.filter((w) => ANALYSED.includes(w.status));
        const known = (id) => (analysed.some((w) => w.id === id) ? id : null);
        setCurrentId(requested ?? known(o.currentWebsiteId) ?? known(o.tests[0]?.websiteId) ?? analysed[0]?.id ?? null);
      },
      (e) => setLoadError(e),
    );
  }, [requested, loads]);

  // Remember the choice so the page opens on the same site next time.
  useEffect(() => {
    if (currentId && overview && currentId !== overview.currentWebsiteId) invoke('setCurrentWebsite', { id: currentId });
  }, [currentId, overview]);

  if (loadError) {
    if (CONNECTION_PROBLEMS.includes(loadError.code)) {
      return <Connect keyStoppedWorking={loadError.code === 'unauthorized'} onConnected={() => setLoads((n) => n + 1)} />;
    }
    return (
      <SectionMessage appearance="warning" title="Phanera isn't available">
        <Text>{loadError.message}</Text>
      </SectionMessage>
    );
  }
  if (!overview) return <Spinner label="Loading" />;

  const { account, websites, tests } = overview;
  const analysed = websites.filter((w) => ANALYSED.includes(w.status));
  const signedIn = (
    <Stack space="space.050">
      <Text>
        Signed in to Phanera as <Strong>{account.email}</Strong> · {plural(account.tests.remaining, 'test credit')} left on the {account.plan} plan
      </Text>
      <Text>Jira admins can change or disconnect the account in Settings → Apps → Phanera.</Text>
    </Stack>
  );

  // First time: adding a website is the whole page.
  if (!currentId) return <AddWebsitePage go={go} footer={signedIn} />;

  const current = analysed.find((w) => w.id === currentId) ?? websites.find((w) => w.id === currentId);
  const siteOptions = analysed.map((w) => ({ label: `${siteName(w)} (${w.domain})`, value: w.id }));
  const siteTests = tests.filter((t) => t.websiteId === currentId);

  return (
    <Stack space="space.400">
      <Inline spread="space-between" alignBlock="start" shouldWrap space="space.200">
        <Stack space="space.050">
          <Heading as="h2">{siteName(current)}</Heading>
          {current?.url && (
            <Link href={current.url} openNewTab>
              {current.url}
            </Link>
          )}
        </Stack>
        <Inline space="space.100" alignBlock="end">
          {siteOptions.length > 1 && (
            <Stack space="space.050">
              <Label labelFor="website">Switch website</Label>
              <Box xcss={{ width: '260px' }}>
                <Select
                  id="website"
                  inputId="website"
                  name="website"
                  options={siteOptions}
                  value={siteOptions.find((o) => o.value === currentId) ?? null}
                  onChange={(o) => o && setCurrentId(o.value)}
                />
              </Box>
            </Stack>
          )}
          <Button onClick={() => go('add', { backTo: currentId })}>Add a website</Button>
        </Inline>
      </Inline>

      <NewTest key={currentId} websiteId={currentId} go={go} />

      <Stack space="space.100">
        <Heading as="h3">Tests on {siteName(current)}</Heading>
        {siteTests.length ? (
          <DynamicTable
            head={{ cells: [{ key: 'task', content: 'Task' }, { key: 'date', content: 'Started' }, { key: 'status', content: 'Status' }, { key: 'open', content: '' }] }}
            rows={siteTests.map((t) => ({
              key: t.id,
              cells: [
                { key: 'task', content: t.title },
                { key: 'date', content: shortDate(t.createdAt) },
                { key: 'status', content: <TestStatus status={t.status} /> },
                { key: 'open', content: <Button appearance="subtle" onClick={() => go('running', { testId: t.id })}>View</Button> },
              ],
            }))}
          />
        ) : (
          <Text>No tests on this website yet.</Text>
        )}
      </Stack>

      {signedIn}
    </Stack>
  );
};

/**
 * First run: the Jira site isn't connected to Phanera yet (or its key stopped working).
 * Jira admins connect it right here with an API key; everyone else is told who can.
 * Disconnecting lives on the settings page (Settings → Apps → Phanera).
 */
const Connect = ({ keyStoppedWorking, onConnected }) => {
  const [state, setState] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    call('getConnectState').then(setState, (e) => setError(e.message));
  }, []);

  const connect = async () => {
    setBusy(true);
    setError(null);
    try {
      await call('connect', { apiKey });
      onConnected();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  if (!state && !error) return <Spinner label="Loading" />;

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Heading as="h2">Test your website with AI personas</Heading>
        <Text>
          Personas with different motivations use your site in real browsers and report what gets in their way. Their findings become Jira work items, and
          Phanera re-tests each one when it's moved to Done.
        </Text>
      </Stack>

      {keyStoppedWorking && (
        <SectionMessage appearance="warning" title="The Phanera connection stopped working">
          <Text>The saved API key was revoked or deleted in Phanera. Connect again with a new key.</Text>
        </SectionMessage>
      )}

      {state?.isAdmin ? (
        <Stack space="space.200">
          <Heading as="h3">Connect your Phanera account</Heading>
          <List type="ordered">
            <ListItem>
              <Text>
                Sign in or create an account at{' '}
                <Link href={state.phaneraUrl} openNewTab>
                  phanera.com
                </Link>
                .
              </Text>
            </ListItem>
            <ListItem>
              <Text>
                Open{' '}
                <Link href={`${state.phaneraUrl}/dashboard/settings`} openNewTab>
                  Settings → API keys
                </Link>{' '}
                and create a key.
              </Text>
            </ListItem>
            <ListItem>
              <Text>Paste it here. Everyone on this Jira site can then run tests with your account's credits.</Text>
            </ListItem>
          </List>
          <Stack space="space.075">
            <Label labelFor="apiKey">Phanera API key</Label>
            <Box xcss={{ maxWidth: '640px' }}>
              <Inline space="space.100" alignBlock="center">
                <Box xcss={{ flexGrow: 1 }}>
                  <Textfield id="apiKey" name="apiKey" type="password" placeholder="phn_…" value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
                </Box>
                <LoadingButton appearance="primary" isLoading={busy} isDisabled={!apiKey.trim()} onClick={connect}>
                  Connect
                </LoadingButton>
              </Inline>
            </Box>
          </Stack>
        </Stack>
      ) : (
        state && (
          <SectionMessage appearance="information" title="Ask a Jira admin to connect Phanera">
            <Text>A Jira admin can connect a Phanera account here, or in Settings → Apps → Phanera.</Text>
          </SectionMessage>
        )
      )}

      {error && (
        <SectionMessage appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      )}
    </Stack>
  );
};

/**
 * The "add a website" page. First-time users land here (no Cancel: there's nowhere to go
 * back to yet); everyone else reaches it from "Add a website" and can cancel back.
 */
const AddWebsitePage = ({ go, onCancel, footer }) => (
  <Stack space="space.300">
    {onCancel ? (
      <Heading as="h2">Add a website</Heading>
    ) : (
      <Stack space="space.100">
        <Heading as="h2">Test your website with AI personas</Heading>
        <Text>
          Personas with different motivations use your site in real browsers and report what gets in their way. Their findings become Jira work items, and
          Phanera re-tests each one when it's moved to Done.
        </Text>
      </Stack>
    )}
    <AddWebsite go={go} onCancel={onCancel} />
    {footer}
  </Stack>
);

/** Paste a URL; Phanera analyses the site (or reuses its analysis) and it becomes the current site. */
const AddWebsite = ({ go, onCancel }) => {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const scan = async () => {
    setBusy(true);
    setError(null);
    try {
      const { websiteId, reused } = await call('scanWebsite', { url });
      go(reused ? 'home' : 'scanning', { websiteId });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <Stack space="space.100">
      <Label labelFor="url">Website address</Label>
      <Box xcss={{ maxWidth: '640px' }}>
        <Inline space="space.100" alignBlock="center">
          <Box xcss={{ flexGrow: 1 }}>
            <Textfield id="url" name="url" placeholder="https://your-site.com" value={url} onChange={(e) => setUrl(e.target.value)} />
          </Box>
          <LoadingButton appearance="primary" isLoading={busy} isDisabled={!url.trim()} onClick={scan}>
            Analyse website
          </LoadingButton>
          {onCancel && (
            <Button appearance="subtle" isDisabled={busy} onClick={onCancel}>
              Cancel
            </Button>
          )}
        </Inline>
      </Box>
      <Text>Phanera reads the site first (about a minute), then suggests tasks and personas.</Text>
      {error && (
        <SectionMessage appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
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
      if (ANALYSED.includes(w.status)) go('home', { websiteId });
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
// NewTest: what the personas should do (explore, or a task) and who they are, then start.
// ---------------------------------------------------------------------------------------
const NewTest = ({ websiteId, go }) => {
  const [website, setWebsite] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [mode, setMode] = useState('explore');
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

  if (loadError) {
    return (
      <SectionMessage appearance="warning" title="Couldn't load this website">
        <Text>{loadError}</Text>
      </SectionMessage>
    );
  }
  if (!website) return <Spinner label="Loading the website" />;

  const goal = task === CUSTOM_TASK ? customTask.trim() : task;
  const limit = website.limits.personasPerTest;
  const credits = CREDITS[mode];
  const toggle = (i) => setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));

  let blocker = null;
  if (mode === 'goal' && (!goal || goal.length < 5)) blocker = 'Choose a task or describe your own.';
  else if (selected.length === 0) blocker = 'Select at least one persona.';
  else if (selected.length > limit) blocker = `Your ${website.limits.plan} plan allows up to ${limit} personas per test.`;
  else if (website.tests.remaining < credits) blocker = `This test uses ${plural(credits, 'credit')} and you have ${website.tests.remaining} left.`;

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const personas = selected.map((i) => website.suggestedPersonas[i]);
      const { testId } = await call('startTest', { websiteId, mode, goal, personas });
      go('running', { testId });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <Stack space="space.300">
      <Stack space="space.050">
        <Heading as="h3">New test</Heading>
        {website.description && <Text>{website.description}</Text>}
      </Stack>

      <Stack space="space.100">
        <Heading as="h4">1. What should the personas do?</Heading>
        <RadioGroup
          name="mode"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          options={[
            { name: 'mode', value: 'explore', label: `Let them explore (recommended) · ${plural(CREDITS.explore, 'credit')}` },
            { name: 'mode', value: 'goal', label: `Give them a task · ${plural(CREDITS.goal, 'credit')}` },
          ]}
        />
        {mode === 'explore' ? (
          <Text>They roam the site freely and hunt for broken links, errors, dead ends and confusing content.</Text>
        ) : (
          <Stack space="space.100">
            <Text>Every persona attempts the same task, and you learn whether they could do it.</Text>
            <Box paddingInlineStart="space.300">
              <RadioGroup
                name="task"
                value={task}
                onChange={(e) => setTask(e.target.value)}
                options={[
                  ...website.suggestedGoals.map((g) => ({ name: 'task', value: g, label: g })),
                  { name: 'task', value: CUSTOM_TASK, label: 'Write my own task' },
                ]}
              />
            </Box>
            {task === CUSTOM_TASK && (
              <Box xcss={{ maxWidth: '640px' }} paddingInlineStart="space.300">
                <Textfield
                  name="customTask"
                  placeholder="e.g. Can a first-time buyer check out with a discount code?"
                  value={customTask}
                  onChange={(e) => setCustomTask(e.target.value)}
                />
              </Box>
            )}
          </Stack>
        )}
      </Stack>

      <Stack space="space.100">
        <Heading as="h4">2. Who should try it?</Heading>
        <Text>Each persona is driven by a different motivation, which shapes how they browse. Select up to {limit}.</Text>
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
          <Text>{blocker ?? `Uses ${plural(credits, 'credit')} · ${website.tests.remaining} left`}</Text>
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
        <Button appearance="subtle" onClick={() => go('home', { websiteId: test.website?.id })}>
          Back to {test.website?.domain ?? 'your website'}
        </Button>
      </Inline>
    </Stack>
  );
};

/** The finished test: the conclusion, then its findings, ready to file as Jira work items. */
const Result = ({ test }) => {
  if (test.status === 'failed') {
    return (
      <SectionMessage appearance="error" title="The test could not finish">
        <Text>{test.error ?? 'Something went wrong while testing. Any credit used has been refunded.'}</Text>
      </SectionMessage>
    );
  }
  return (
    <Stack space="space.300">
      {test.conclusion && (
        <SectionMessage appearance="information" title="Conclusion">
          <Text>{test.conclusion}</Text>
        </SectionMessage>
      )}
      {test.status === 'partial' && test.error && <Text>{test.error}</Text>}
      <Findings testId={test.id} />
    </Stack>
  );
};

const SEVERITY = {
  critical: { label: 'Critical', appearance: 'removed', isBold: true },
  high: { label: 'High', appearance: 'removed' },
  medium: { label: 'Medium', appearance: 'moved' },
  low: { label: 'Low', appearance: 'default' },
};

/**
 * The findings as a checklist. Selected ones become work items in the chosen project (the
 * problem and its evidence only; the team decides the fix). Already-filed ones show their key.
 */
const Findings = ({ testId }) => {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [siteUrl, setSiteUrl] = useState('');
  const [selected, setSelected] = useState([]);
  const [project, setProject] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    const d = await call('getFindings', { testId });
    setData(d);
    // Pre-select everything not filed yet, and the project used last time (or the first).
    setSelected(d.findings.filter((f) => !d.filed[f.id]).map((f) => f.id));
    const options = d.projects.map((p) => ({ label: `${p.name} (${p.key})`, value: p.id }));
    setProject((current) => current ?? options.find((o) => o.value === d.lastProjectId) ?? options[0] ?? null);
  }, [testId]);

  useEffect(() => {
    load().catch((e) => setLoadError(e.message));
    view.getContext().then((c) => setSiteUrl(c.siteUrl ?? ''), () => undefined);
  }, [load]);

  if (loadError) {
    return (
      <SectionMessage appearance="warning" title="Couldn't load the findings">
        <Text>{loadError}</Text>
      </SectionMessage>
    );
  }
  if (!data) return <Spinner label="Loading findings" />;
  if (!data.findings.length) return <Text>No usability problems were found in this test.</Text>;

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const projectOptions = data.projects.map((p) => ({ label: `${p.name} (${p.key})`, value: p.id }));

  const file = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const { created, failed } = await call('fileFindings', { testId, projectId: project.value, findingIds: selected });
      const parts = [];
      if (created.length) parts.push(`Created ${plural(created.length, 'work item')}: ${created.map((c) => c.key).join(', ')}.`);
      if (failed.length) parts.push(`${plural(failed.length, 'finding')} could not be filed: ${failed[0].message}`);
      setMessage({ appearance: failed.length ? 'warning' : 'success', text: parts.join(' ') || 'Nothing new to file.' });
      await load();
    } catch (e) {
      setMessage({ appearance: 'error', text: e.message });
    }
    setBusy(false);
  };

  return (
    <Stack space="space.200">
      <Heading as="h3">{plural(data.findings.length, 'finding')}</Heading>
      <Text>Select the problems to track in Jira. Each becomes a work item with its severity, who ran into it, where, and what they saw.</Text>
      <Stack space="space.200">
        {data.findings.map((f) => {
          const filed = data.filed[f.id];
          const sev = SEVERITY[f.severity] ?? SEVERITY.low;
          return (
            <Stack key={f.id} space="space.050">
              <Inline space="space.100" alignBlock="center">
                {filed ? (
                  <Link href={`${siteUrl}/browse/${filed.key}`} openNewTab>
                    {filed.key}
                  </Link>
                ) : (
                  <Checkbox name={`finding-${f.id}`} value={f.id} isChecked={selected.includes(f.id)} onChange={() => toggle(f.id)} label="" />
                )}
                <Lozenge appearance={sev.appearance} isBold={sev.isBold}>
                  {sev.label}
                </Lozenge>
                <Strong>{f.title}</Strong>
              </Inline>
              <Box paddingInlineStart="space.400">
                <Text>{f.description}</Text>
              </Box>
            </Stack>
          );
        })}
      </Stack>

      {message && (
        <SectionMessage appearance={message.appearance}>
          <Text>{message.text}</Text>
        </SectionMessage>
      )}

      {data.findings.some((f) => !data.filed[f.id]) &&
        (projectOptions.length ? (
          <Stack space="space.075">
            <Label labelFor="project">Add to Jira space</Label>
            <Inline space="space.150" alignBlock="center">
              <Box xcss={{ width: '320px' }}>
                <Select id="project" inputId="project" name="project" options={projectOptions} value={project} onChange={setProject} placeholder="Choose a space" />
              </Box>
              <LoadingButton appearance="primary" isLoading={busy} isDisabled={!project || !selected.length} onClick={file}>
                {`Create ${plural(selected.length, 'work item')}`}
              </LoadingButton>
            </Inline>
          </Stack>
        ) : (
          <Text>You don't have permission to create work items in any Jira space.</Text>
        ))}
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
