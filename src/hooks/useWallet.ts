import { useState, useEffect, useCallback } from "react";
import { BrowserProvider } from "ethers";
import { SEPOLIA_CHAIN_ID } from "@/config/contract";

interface WalletState {
  address: string | null;
  chainId: number | null;
  networkName: string | null;
  provider: BrowserProvider | null;
  isConnecting: boolean;
  error: string | null;
  isCorrectNetwork: boolean;
}

const getNetworkName = (chainId: number): string => {
  const networks: Record<number, string> = {
    1: "Ethereum Mainnet",
    11155111: "Sepolia Testnet",
    137: "Polygon",
    80001: "Mumbai",
    42161: "Arbitrum One",
  };
  return networks[chainId] || `Unknown (${chainId})`;
};

export function useWallet() {
  const [state, setState] = useState<WalletState>({
    address: null,
    chainId: null,
    networkName: null,
    provider: null,
    isConnecting: false,
    error: null,
    isCorrectNetwork: false,
  });

  const hasMetaMask = typeof window !== "undefined" && !!window.ethereum;

  const updateChainInfo = useCallback(async (provider: BrowserProvider) => {
    try {
      const network = await provider.getNetwork();
      const chainId = Number(network.chainId);
      setState((prev) => ({
        ...prev,
        chainId,
        networkName: getNetworkName(chainId),
        isCorrectNetwork: chainId === SEPOLIA_CHAIN_ID,
        error: chainId !== SEPOLIA_CHAIN_ID ? "Please switch to Sepolia Testnet" : null,
      }));
    } catch (error) {
      console.error('Error updating chain info:', error);
    }
  }, []);

  const connect = useCallback(async () => {
    console.log('Connect button clicked');
    console.log('Has MetaMask:', hasMetaMask);
    console.log('Window ethereum:', !!window.ethereum);
    
    if (!hasMetaMask) {
      setState((prev) => ({ ...prev, error: "MetaMask is not installed" }));
      return;
    }

    setState((prev) => ({ ...prev, isConnecting: true, error: null }));

    try {
      console.log('Requesting accounts...');
      const accounts = await window.ethereum.request({ 
        method: 'eth_requestAccounts' 
      });
      
      console.log('Accounts received:', accounts);
      
      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts returned from MetaMask');
      }

      const provider = new BrowserProvider(window.ethereum);
      const address = accounts[0] as string;

      setState((prev) => ({ ...prev, address, provider, isConnecting: false }));
      await updateChainInfo(provider);
    } catch (err: any) {
      console.error('Wallet connection error:', err);
      let message = "Failed to connect wallet";
      
      if (err.code === 4001) {
        message = "Connection rejected by user";
      } else if (err.code === -32002) {
        message = "Connection request already pending";
      } else if (err.message) {
        message = err.message;
      }
      
      setState((prev) => ({ ...prev, isConnecting: false, error: message }));
    }
  }, [hasMetaMask, updateChainInfo]);

  const disconnect = useCallback(async () => {
    try {
      // Try to disconnect from MetaMask if possible
      if (window.ethereum && window.ethereum.request) {
        await window.ethereum.request({
          method: "wallet_revokePermissions",
          params: [{ eth_accounts: {} }]
        });
      }
    } catch (error) {
      // Ignore errors as not all wallets support this method
      console.log('Wallet disconnect method not supported');
    }
    
    setState({
      address: null,
      chainId: null,
      networkName: null,
      provider: null,
      isConnecting: false,
      error: null,
      isCorrectNetwork: false,
    });
  }, []);

  // Listen for account and chain changes
  useEffect(() => {
    if (!hasMetaMask) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnect();
      } else {
        setState((prev) => ({ ...prev, address: accounts[0] }));
      }
    };

    const handleChainChanged = async (chainId: string) => {
      // Update chain info in real-time instead of reloading
      if (state.provider) {
        try {
          await updateChainInfo(state.provider);
        } catch (error) {
          console.error('Error updating chain info:', error);
          // If there's an error, create a new provider
          try {
            const newProvider = new BrowserProvider(window.ethereum);
            setState(prev => ({ ...prev, provider: newProvider }));
            await updateChainInfo(newProvider);
          } catch (providerError) {
            console.error('Error creating new provider:', providerError);
          }
        }
      }
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [hasMetaMask, disconnect, updateChainInfo, state.provider]);

  return {
    ...state,
    hasMetaMask,
    connect,
    disconnect,
  };
}
