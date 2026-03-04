import { useState } from "react";
import { useWallet } from "@/hooks/useWallet";
import { useVault } from "@/hooks/useVault";
import { Shield, Wallet, ArrowDownToLine, ArrowUpFromLine, AlertTriangle, ExternalLink, Loader2, Zap, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function shortenAddress(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function StatusBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
      ok ? "border-primary/30 bg-primary/10 text-primary" : "border-destructive/30 bg-destructive/10 text-destructive"
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-primary animate-pulse-glow" : "bg-destructive"}`} />
      {label}
    </span>
  );
}

export default function VaultDashboard() {
  const wallet = useWallet();
  const vault = useVault(wallet.provider, wallet.address, wallet.isCorrectNetwork);
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [copied, setCopied] = useState(false);

  const copyAddress = () => {
    if (wallet.address) {
      navigator.clipboard.writeText(wallet.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Not connected
  if (!wallet.address) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-grid">
        <div className="mx-4 w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-primary/20 bg-card glow-primary">
            <Shield className="h-10 w-10 text-primary" />
          </div>
          <h1 className="mb-2 font-display text-3xl font-bold tracking-tight text-glow">
            TokenVaultPro
          </h1>
          <p className="mb-8 text-muted-foreground">
            Secure ETH vault on Sepolia Testnet
          </p>
          {!wallet.hasMetaMask ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm text-destructive">MetaMask is not installed. Please install it to continue.</p>
            </div>
          ) : (
            <Button
              onClick={wallet.connect}
              disabled={wallet.isConnecting}
              className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90 glow-primary"
              size="lg"
            >
              {wallet.isConnecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wallet className="h-4 w-4" />
              )}
              {wallet.isConnecting ? "Connecting…" : "Connect Wallet"}
            </Button>
          )}
          {wallet.error && (
            <p className="mt-4 text-sm text-destructive">{wallet.error}</p>
          )}
        </div>
      </div>
    );
  }

  const wrongNetwork = !wallet.isCorrectNetwork;

  return (
    <div className="min-h-screen bg-grid">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-primary" />
            <span className="font-display text-lg font-bold">TokenVaultPro</span>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge ok={!wrongNetwork} label={wallet.networkName || "Unknown"} />
            <button
              onClick={copyAddress}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 py-1.5 font-mono text-xs text-secondary-foreground transition-colors hover:bg-secondary/80"
            >
              {shortenAddress(wallet.address)}
              {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
            </button>
            <Button variant="ghost" size="sm" onClick={wallet.disconnect} className="text-muted-foreground hover:text-foreground">
              Disconnect
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        {/* Network status messages */}
        {wallet.isCorrectNetwork ? (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
            <div className="flex h-5 w-5 items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            </div>
            <div>
              <p className="font-medium text-primary">Successfully Connected</p>
              <p className="text-sm text-muted-foreground">
                Connected to {wallet.networkName} (Chain ID: {wallet.chainId})
              </p>
            </div>
          </div>
        ) : (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-warn/30 bg-warn/5 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-warn" />
            <div>
              <p className="font-medium text-warn">Wrong Network</p>
              <p className="text-sm text-muted-foreground">
                Connected to {wallet.networkName} (Chain ID: {wallet.chainId}). Please switch to Sepolia Testnet.
              </p>
            </div>
          </div>
        )}

        {/* Balance cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Your Vault Balance</p>
            <p className="font-mono text-2xl font-bold text-foreground">
              {vault.isLoading ? "—" : `${parseFloat(vault.userBalance).toFixed(6)} ETH`}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Contract Balance</p>
            <p className="font-mono text-2xl font-bold text-foreground">
              {vault.isLoading ? "—" : `${parseFloat(vault.contractBalance).toFixed(6)} ETH`}
            </p>
          </div>
        </div>

        {/* Feedback messages */}
        {vault.errorMsg && (
          <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {vault.errorMsg}
          </div>
        )}
        {vault.successMsg && (
          <div className="mb-6 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm text-primary">
            {vault.successMsg}
          </div>
        )}
        {vault.txHash && (
          <div className="mb-6 rounded-lg border border-border bg-secondary/50 p-4">
            <p className="mb-1 text-xs font-medium text-muted-foreground">Transaction Hash</p>
            <a
              href={`https://sepolia.etherscan.io/tx/${vault.txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-primary underline-offset-2 hover:underline"
            >
              {vault.txHash.slice(0, 20)}…{vault.txHash.slice(-8)}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Actions */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Deposit */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
              <ArrowDownToLine className="h-5 w-5 text-primary" />
              Deposit ETH
            </h2>
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="0.0 (max 1 ETH)"
                step="0.01"
                min="0"
                max="1"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                disabled={wrongNetwork || vault.txPending}
                className="font-mono bg-secondary border-border"
              />
              <Button
                onClick={async () => {
                  await vault.deposit(depositAmount);
                  setDepositAmount(''); // Clear input after deposit
                }}
                disabled={wrongNetwork || vault.txPending || !depositAmount}
                className="shrink-0 gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {vault.txPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowDownToLine className="h-4 w-4" />}
                Deposit
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Min: 0.001 ETH · Max: 1 ETH per deposit</p>
          </div>

          {/* Withdraw */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
              <ArrowUpFromLine className="h-5 w-5 text-primary" />
              Withdraw ETH
            </h2>
            
            <div className="mb-3 rounded-lg bg-secondary/50 p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1">Available Balance:</p>
              <p className="font-mono text-sm font-bold text-foreground">
                {parseFloat(vault.userBalance).toFixed(6)} ETH
              </p>
            </div>
            
            <div className="flex gap-2 mb-2">
              <div className="flex-1 relative">
                <Input
                  type="number"
                  placeholder="0.0"
                  step="0.01"
                  min="0"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  disabled={wrongNetwork || vault.txPending}
                  className="font-mono bg-secondary border-border pr-12"
                />
                <Button
                  onClick={() => setWithdrawAmount(vault.userBalance)}
                  disabled={wrongNetwork || vault.txPending}
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1 h-7 px-2 text-xs font-medium text-primary hover:bg-primary/10"
                >
                  MAX
                </Button>
              </div>
              <Button
                onClick={async () => {
                  await vault.withdraw(withdrawAmount);
                  setWithdrawAmount('');
                }}
                disabled={wrongNetwork || vault.txPending || !withdrawAmount}
                variant="outline"
                className="shrink-0 gap-2 border-primary/30 hover:bg-primary/10"
              >
                {vault.txPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpFromLine className="h-4 w-4" />}
                Withdraw
              </Button>
            </div>
          </div>
        </div>

        {/* Emergency Drain — owner only */}
        {vault.isOwner && (
          <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-6">
            <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-semibold text-destructive">
              <Zap className="h-5 w-5" />
              Emergency Drain
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Owner-only action. Drains all contract funds to the owner address.
            </p>
            <Button
              onClick={vault.emergencyDrain}
              disabled={wrongNetwork || vault.txPending}
              variant="destructive"
              className="gap-2 glow-danger"
            >
              {vault.txPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
              Execute Emergency Drain
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
