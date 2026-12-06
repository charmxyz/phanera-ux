/**
 * The Phanera panel on a Jira work item (open it from the Apps button under the title).
 *
 * For a work item filed from a Phanera finding, it shows the evidence: a tab per persona who
 * hit the problem with their outcome, the moments that show the problem, and a step-by-step
 * replay with screenshots. Teammates see this without a Phanera login, because the panel gets
 * it through the site's connection. For other work items it shows the connection status.
 */
import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  Heading,
  Image,
  Inline,
  Link,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const SEVERITY = {
  critical: { label: 'Critical', appearance: 'removed', isBold: true },
  high: { label: 'High', appearance: 'removed' },
  medium: { label: 'Medium', appearance: 'moved' },
  low: { label: 'Low', appearance: 'default' },
};

const OUTCOME = {
  success: { label: 'Succeeded', appearance: 'success' },
  partial_success: { label: 'Partly succeeded', appearance: 'moved' },
  failed: { label: 'Failed', appearance: 'removed' },
  abandoned: { label: 'Gave up', appearance: 'removed' },
  blocked: { label: 'Blocked', appearance: 'removed' },
  inconclusive: { label: 'Inconclusive', appearance: 'default' },
};

// The `retest.state` the re-test flow (lib/retest.js) records on the work item.
const RETEST = {
  running: { label: 'Re-testing', appearance: 'inprogress' },
  fixed: { label: 'Re-test: fixed', appearance: 'success' },
  still_present: { label: 'Re-test: still happening', appearance: 'removed' },
  inconclusive: { label: "Re-test: couldn't confirm", appearance: 'default' },
  failed: { label: 'Re-test failed', appearance: 'default' },
  timed_out: { label: 'Re-test timed out', appearance: 'default' },
};

const ACTION = {
  open: 'Opened',
  click: 'Clicked',
  hover: 'Hovered over',
  type: 'Typed into',
  select: 'Selected',
  scroll_down: 'Scrolled down',
  scroll_up: 'Scrolled up',
  go_back: 'Went back',
  navigate: 'Went to',
  finish: 'Finished the task',
  give_up: 'Gave up',
  error: 'Error',
};

const describeStep = (s) => `${ACTION[s.action] ?? s.action}${s.target ? ` ${s.target}` : ''}`;

/** The screenshot to show for a step: its own, or the last one taken before it. */
const screenshotFor = (steps, stepNumber) => [...steps].reverse().find((s) => s.step <= stepNumber && s.screenshotUrl) ?? null;

/** One persona: outcome, the moments that show the problem, and a step-by-step replay. */
const PersonaEvidence = ({ persona }) => {
  const { steps, evidence } = persona;
  const problemSteps = new Set(evidence.map((e) => e.step).filter((s) => s != null));
  // Start the replay on the first moment that shows the problem.
  const [current, setCurrent] = useState(evidence.find((e) => e.step != null)?.step ?? steps[0]?.step ?? null);
  const index = steps.findIndex((s) => s.step === current);
  const step = steps[index] ?? null;
  const shot = current != null ? screenshotFor(steps, current) : null;
  const outcome = OUTCOME[persona.outcome];

  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Strong>{persona.name}</Strong>
          <Text>
            {persona.role}
            {persona.device ? ` · ${persona.device}` : ''}
          </Text>
          {outcome && <Lozenge appearance={outcome.appearance}>{outcome.label}</Lozenge>}
        </Inline>
        {persona.summary && <Text>{persona.summary}</Text>}
      </Stack>

      {evidence.length > 0 && (
        <Stack space="space.075">
          <Heading size="xsmall">Where it went wrong</Heading>
          {evidence.map((e, i) => (
            <Inline key={i} space="space.100" alignBlock="center" shouldWrap>
              {e.step != null ? (
                <Button appearance={e.step === current ? 'primary' : 'default'} spacing="compact" onClick={() => setCurrent(e.step)}>
                  Step {e.step}
                </Button>
              ) : null}
              <Text>{e.note}</Text>
            </Inline>
          ))}
        </Stack>
      )}

      {step && (
        <Stack space="space.100">
          <Heading size="xsmall">
            Step {step.step} of {steps[steps.length - 1].step}: {describeStep(step)}
          </Heading>
          {step.thought && <Text>“{step.thought}”</Text>}
          {step.error && (
            <SectionMessage appearance="warning">
              <Text>{step.error}</Text>
            </SectionMessage>
          )}
          {shot ? (
            <Image src={shot.screenshotUrl} alt={`What ${persona.name} saw at step ${shot.step}`} width="100%" />
          ) : (
            <Text>No screenshot was recorded for this step.</Text>
          )}
          {shot && shot.step !== step.step && <Text>Screenshot from step {shot.step}, the last one before this step.</Text>}
          <Inline space="space.100" alignBlock="center">
            <Button spacing="compact" isDisabled={index <= 0} onClick={() => setCurrent(steps[index - 1].step)}>
              Previous step
            </Button>
            <Button spacing="compact" isDisabled={index >= steps.length - 1} onClick={() => setCurrent(steps[index + 1].step)}>
              Next step
            </Button>
          </Inline>
        </Stack>
      )}

      {steps.length > 0 && (
        <DynamicTable
          caption={`${persona.name}'s steps`}
          rowsPerPage={10}
          head={{ cells: [{ key: 'step', content: 'Step' }, { key: 'did', content: 'What they did' }, { key: 'view', content: '' }] }}
          rows={steps.map((s) => ({
            key: String(s.step),
            isHighlighted: s.step === current,
            cells: [
              { key: 'step', content: String(s.step) },
              {
                key: 'did',
                content: (
                  <Inline space="space.100" alignBlock="center" shouldWrap>
                    <Text>{describeStep(s)}</Text>
                    {problemSteps.has(s.step) && <Lozenge appearance="removed">Problem</Lozenge>}
                  </Inline>
                ),
              },
              {
                key: 'view',
                content: (
                  <Button appearance="subtle" spacing="compact" isDisabled={s.step === current} onClick={() => setCurrent(s.step)}>
                    {s.step === current ? 'Showing' : 'Show'}
                  </Button>
                ),
              },
            ],
          }))}
        />
      )}
    </Stack>
  );
};

const FindingPanel = ({ data }) => {
  const severity = SEVERITY[data.finding.severity];
  const retest = data.retest ? RETEST[data.retest.state] : null;
  const personas = data.personas.filter((p) => p.steps.length || p.evidence.length);

  return (
    <Stack space="space.200">
      <Stack space="space.075">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          {severity && (
            <Lozenge appearance={severity.appearance} isBold={severity.isBold}>
              {severity.label}
            </Lozenge>
          )}
          {retest && <Lozenge appearance={retest.appearance}>{retest.label}</Lozenge>}
          <Text>
            Found by Phanera{data.website ? ` on ${data.website.domain}` : ''} ·{' '}
            <Link href={data.test.reportUrl} openNewTab>
              Full report
            </Link>
          </Text>
        </Inline>
        <Text>
          Task: <Strong>{data.test.goal}</Strong>
        </Text>
      </Stack>

      {personas.length === 0 ? (
        <Text>No recorded steps for this finding.</Text>
      ) : personas.length === 1 ? (
        <PersonaEvidence persona={personas[0]} />
      ) : (
        <Tabs id="phanera-personas">
          <TabList>
            {personas.map((p) => (
              <Tab key={p.name}>{p.name}</Tab>
            ))}
          </TabList>
          {personas.map((p) => (
            <TabPanel key={p.name}>
              <Box paddingBlockStart="space.200">
                <PersonaEvidence persona={p} />
              </Box>
            </TabPanel>
          ))}
        </Tabs>
      )}
    </Stack>
  );
};

const ConnectionStatus = ({ connection }) => {
  if (!connection.connected) {
    // No key saved yet, or the saved key stopped working (for example, it was revoked).
    const neverConnected = connection.reason === 'not_connected';
    return (
      <SectionMessage appearance={neverConnected ? 'information' : 'warning'} title={neverConnected ? 'Phanera is not connected' : 'Phanera connection problem'}>
        <Text>{neverConnected ? 'A Jira admin can connect it in Settings → Apps → Phanera.' : connection.message}</Text>
      </SectionMessage>
    );
  }
  const { account } = connection;
  return (
    <Stack space="space.100">
      <Inline space="space.100" alignBlock="center">
        <Lozenge appearance="success">Connected</Lozenge>
        <Text>
          to Phanera as <Strong>{account.email}</Strong>
        </Text>
      </Inline>
      <Text>
        This work item didn't come from a Phanera finding. Run a test from Apps → Phanera and file its findings to see the evidence here.
      </Text>
    </Stack>
  );
};

const App = () => {
  const [panel, setPanel] = useState(null);

  useEffect(() => {
    invoke('getPanel').then(setPanel);
  }, []);

  if (!panel) return <Spinner label="Loading Phanera" />;
  if (panel.kind === 'error') {
    return (
      <SectionMessage appearance="warning" title="Couldn't load the Phanera evidence">
        <Text>{panel.message}</Text>
      </SectionMessage>
    );
  }
  if (panel.kind === 'connection') return <ConnectionStatus connection={panel} />;
  return <FindingPanel data={panel} />;
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
