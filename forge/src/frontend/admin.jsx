/**
 * Settings page: Jira → Settings (gear) → Apps → Phanera.
 *
 * A Jira admin pastes a Phanera API key here. The backend checks the key with Phanera before
 * saving it, then this page shows which Phanera account the Jira site is connected to.
 */
import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Link,
  List,
  ListItem,
  LoadingButton,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Text,
  Textfield,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  // `settings` is whatever the backend's getSettings/connect/disconnect returned last.
  const [settings, setSettings] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    invoke('getSettings').then(setSettings);
  }, []);

  // Runs a backend function, then shows either its result or its error message.
  const run = async (name, payload) => {
    setBusy(true);
    setError(null);
    const result = await invoke(name, payload);
    setBusy(false);
    if (!result.ok) return setError(result.message);
    setSettings(result);
    setApiKey('');
  };

  if (!settings) return <Spinner label="Loading Phanera settings" />;
  if (!settings.ok) return <SectionMessage appearance="error"><Text>{settings.message}</Text></SectionMessage>;

  const keysUrl = `${settings.phaneraUrl}/dashboard/settings`;

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Heading as="h2">Phanera</Heading>
        <Text>
          Phanera's AI personas test your website in real browsers and report usability problems. Connect a Phanera
          account to run tests from Jira and turn findings into work items.
        </Text>
      </Stack>

      {error && (
        <SectionMessage appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      )}

      {settings.connected ? (
        <Connected settings={settings} busy={busy} onDisconnect={() => run('disconnect')} />
      ) : (
        <Stack space="space.200">
          <Inline space="space.100" alignBlock="center">
            <Strong>Status</Strong>
            <Lozenge>Not connected</Lozenge>
          </Inline>
          <List type="ordered">
            <ListItem>
              <Text>
                In Phanera, open <Link href={keysUrl} openNewTab>Settings → API keys</Link> and create a key.
              </Text>
            </ListItem>
            <ListItem>
              <Text>Paste it below and click Connect.</Text>
            </ListItem>
          </List>
          <Box xcss={{ maxWidth: '480px' }}>
            <Stack space="space.100">
              <Textfield
                name="apiKey"
                type="password"
                placeholder="phn_…"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
              />
              <Inline>
                <LoadingButton appearance="primary" isLoading={busy} isDisabled={!apiKey.trim()} onClick={() => run('connect', { apiKey })}>
                  Connect
                </LoadingButton>
              </Inline>
            </Stack>
          </Box>
        </Stack>
      )}
    </Stack>
  );
};

/** The connected state: which account, its plan and usage, and a way to disconnect. */
const Connected = ({ settings, busy, onDisconnect }) => {
  const { account, problem } = settings;
  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Strong>Status</Strong>
        {account ? <Lozenge appearance="success">Connected</Lozenge> : <Lozenge appearance="removed">Key not working</Lozenge>}
      </Inline>
      {account ? (
        <Stack space="space.050">
          <Text>Phanera account: <Strong>{account.email}</Strong></Text>
          <Text>Plan: {account.plan} · {account.websites} website{account.websites === 1 ? '' : 's'} · {account.tests.remaining} test{account.tests.remaining === 1 ? '' : 's'} left</Text>
        </Stack>
      ) : (
        <SectionMessage appearance="warning">
          <Text>{problem}</Text>
        </SectionMessage>
      )}
      <Inline>
        <Button appearance="subtle" isDisabled={busy} onClick={onDisconnect}>
          Disconnect
        </Button>
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
