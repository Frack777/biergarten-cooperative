'use client';

import { useEffect, useState } from 'react';
import {
  useAccount,
  useConnect,
  useDisconnect,
  usePublicClient,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi';
import { encodeFunctionData } from 'viem';
import { getDeployment, formatTokens, shortAddr, type Deployment } from '@/lib/contracts';
import { tokenAbi, governorAbi, STATES } from '@/lib/abis';

const DEMO_PROPOSAL = 'Maibock Saisonrezept 2026 genehmigen';

export default function Home() {
  const [deployment, setDeployment] = useState<Deployment | null>(null);
  const [proposalId, setProposalId] = useState<bigint | null>(null);
  const [msg, setMsg] = useState('');
  const [lastAction, setLastAction] = useState<'buy' | 'propose' | 'vote' | null>(null);

  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending: connecting } = useConnect();
  const { disconnect } = useDisconnect();
  const publicClient = usePublicClient();

  const { data: price } = useReadContract({
    address: deployment?.token,
    abi: tokenAbi,
    functionName: 'MEMBERSHIP_PRICE',
    query: { enabled: !!deployment },
  });

  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: deployment?.token,
    abi: tokenAbi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: !!deployment && !!address },
  });

  const { data: proposalState, refetch: refetchState } = useReadContract({
    address: deployment?.governor,
    abi: governorAbi,
    functionName: 'state',
    args: proposalId !== null ? [proposalId] : undefined,
    query: { enabled: !!deployment && proposalId !== null },
  });

  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    getDeployment().then(setDeployment);
  }, []);

  useEffect(() => {
    if (error) setMsg(`Fehler: ${error.message.split('\n')[0]}`);
  }, [error]);

  useEffect(() => {
    if (!isSuccess || !hash || !publicClient) return;

    publicClient.waitForTransactionReceipt({ hash }).then(async (receipt) => {
      refetchBalance();
      refetchState();

      if (lastAction === 'propose' && !proposalId) {
        const id = receipt.logs[0]?.topics[1];
        if (id) setProposalId(BigInt(id));
        setMsg('Antrag live — jetzt abstimmen!');
      } else if (lastAction === 'buy') {
        setMsg('1.000 MASS Token erhalten ✓');
      } else if (lastAction === 'vote') {
        setMsg('Stimme gezählt ✓');
      }
    });
  }, [isSuccess, hash, publicClient, lastAction, proposalId, refetchBalance, refetchState]);

  const busy = isPending || confirming;
  const hasMembership = balance !== undefined && balance > 0
  ;
  const canVote = proposalId !== null && proposalState === 1;

  const buyMembership = () => {
    if (!deployment || !price) return;
    setMsg('');
    setLastAction('buy');
    writeContract({
      address: deployment.token,
      abi: tokenAbi,
      functionName: 'buyMembership',
      value: price,
    });
  };

  const startProposal = () => {
    if (!deployment) return;
    setMsg('');
    setLastAction('propose');
    const calldata = encodeFunctionData({ abi: tokenAbi, functionName: 'withdraw' });
    writeContract({
      address: deployment.governor,
      abi: governorAbi,
      functionName: 'propose',
      args: [[deployment.token], [ 

      ], [calldata], DEMO_PROPOSAL],
    });
  };

  const vote = (support: 0 | 1) => {
    if (!deployment || proposalId === null) return;
    setMsg('');
    setLastAction('vote');
    writeContract({
      address: deployment.governor,
      abi: governorAbi,
      functionName: 'castVote',
      args: [proposalId, support],
    });
  };

  if (!deployment) {
    return (
      <main className="wrap">
        <h1>🍺 Biergarten Genossenschaft</h1>
        <p className="warn">
          Keine Verträge gefunden. Starte mit: <code>npm run demo</code>
        </p>
      </main>
    );
  }

  return (
    <main className="wrap">
      <header className="top">
        <div>
          <h1>🍺 {deployment.cooperativeName}</h1>
          <p>Tokenisierte Genossenschaft — Hackathon Demo</p>
        </div>
        {isConnected ? (
          <div className="row">
            <code>{shortAddr(address!)}</code>
            <button onClick={() => disconnect()}>Trennen</button>
          </div>
        ) : (
          <button
            className="primary"
            disabled={connecting}
            onClick={() => connect({ connector: connectors[0] })}
          >
            {connecting ? '…' : 'Wallet verbinden'}
          </button>
        )}
      </header>

      <ol className="steps">
        <li className={isConnected ? 'done' : 'active'}>
          <strong>1. Wallet</strong>
          {!isConnected && <span>MetaMask → localhost:8545 (31337)</span>}
          {isConnected && <span>Verbunden als {shortAddr(address!)}</span>}
        </li>

        <li className={hasMembership ? 'done' : isConnected ? 'active' : ''}>
          <strong>2. Mitgliedschaft</strong>
          <span>
            {hasMembership ? `${formatTokens(balance!)} MASS` : '0,01 ETH → 1.000 MASS Token'}
          </span>
          <button
            className="primary"
            disabled={!isConnected || busy || hasMembership}
            onClick={buyMembership}
          >
            {hasMembership ? 'Mitglied ✓' : busy ? 'Warte…' : 'Mitglied werden'}
          </button>
        </li>

        <li className={canVote ? 'active' : hasMembership ? 'active' : ''}>
          <strong>3. Abstimmen</strong>
          <span className="proposal">„{DEMO_PROPOSAL}"</span>
          {!proposalId ? (
            <button className="primary" disabled={!hasMembership || busy} onClick={startProposal}>
              {busy ? 'Warte…' : 'Antrag starten'}
            </button>
          ) : (
            <div className="row">
              <span className="badge">{STATES[Number(proposalState ?? 0)]}</span>
              {canVote && (
                <>
                  <button className="primary" disabled={busy} onClick={() => vote(1)}>
                    Dafür
                  </button>
                  <button disabled={busy} onClick={() => vote(0)}>
                    Dagegen
                  </button>
                </>
              )}
            </div>
          )}
        </li>
      </ol>

      {msg && <p className="msg">{msg}</p>}

      <footer>
        Token: <code>{shortAddr(deployment.token)}</code> · Governor:{' '}
        <code>{shortAddr(deployment.governor)}</code>
      </footer>
    </main>
  );
}
