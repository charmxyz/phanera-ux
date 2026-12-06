/**
 * The Phanera panel on a Jira work item (open it from the Apps button under the title).
 *
 * For now it shows whether this Jira site is connected to Phanera. Later it will show the
 * persona's steps and screenshots behind a finding, and a button to re-test it.
 */
import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Inline, Link, Lozenge, SectionMessage, Spinner, Stack, Strong, Text } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [connection, setConnection] = useState(null);

  useEffect(() => {
    invoke('getConnection').then(setConnection);
  }, []);

  if (!connection) return <Spinner label="Checking the Phanera connection" />;

  if (!connection.connected) {
    // No key saved yet, or the saved key stopped working (for example, it was revoked).
    const neverConnected = connection.reason === 'not_connected';
    return (
      <SectionMessage appearance={neverConnected ? 'information' : 'warning'} title={neverConnected ? 'Phanera is not connected' : 'Phanera connection problem'}>
        <Text>
          {neverConnected ? 'A Jira admin can connect it in Settings → Apps → Phanera.' : connection.message}
        </Text>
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
        {account.websites} website{account.websites === 1 ? '' : 's'} · {account.tests.remaining} test{account.tests.remaining === 1 ? '' : 's'} left on the {account.plan} plan ·{' '}
        <Link href={`${connection.phaneraUrl}/dashboard`} openNewTab>
          Open Phanera
        </Link>
      </Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
