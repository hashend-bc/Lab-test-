import { useState, useEffect, useCallback } from "react";
import { Contract, parseEther, formatEther, BrowserProvider } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/config/contract";

interface VaultState {
  userBalance: string;
  contractBalance: string;
  isOwner: boolean;
  isLoading: boolean;
  txPending: boolean;
  txHash: string | null;
  successMsg: string | null;
  errorMsg: string | null;
}

export function useVault(provider: BrowserProvider | null, address: string | null, isCorrectNetwork: boolean) {
  const [state, setState] = useState<VaultState>({
    userBalance: "0",
    contractBalance: "0",
    isOwner: false,
    isLoading: false,
    txPending: false,
    txHash: null,
    successMsg: null,
    errorMsg: null,
  });

  const clearMessages = useCallback(() => {
    setState((prev) => ({ ...prev, txHash: null, successMsg: null, errorMsg: null }));
  }, []);

  const getReadContract = useCallback(async () => {
    if (!provider) return null;
    return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  }, [provider]);

  const getWriteContract = useCallback(async () => {
    if (!provider) return null;
    const signer = await provider.getSigner();
    return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
  }, [provider]);

  const fetchBalances = useCallback(async () => {
    if (!provider || !address || !isCorrectNetwork) return;

    setState((prev) => ({ ...prev, isLoading: true }));
    try {
      const contract = await getReadContract();
      if (!contract) return;

      const [userBal, contractBal, owner] = await Promise.all([
        contract.getUserBalance(address),
        contract.getContractBalance(),
        contract.owner(),
      ]);

      setState((prev) => ({
        ...prev,
        userBalance: formatEther(userBal),
        contractBalance: formatEther(contractBal),
        isOwner: owner.toLowerCase() === address.toLowerCase(),
        isLoading: false,
      }));
    } catch (err: unknown) {
      console.error("Failed to fetch balances:", err);
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [provider, address, isCorrectNetwork, getReadContract]);

  const deposit = useCallback(
    async (amountEth: string) => {
      clearMessages();
      
      // Validation checks
      if (!amountEth || parseFloat(amountEth) <= 0) {
        setState((prev) => ({ ...prev, errorMsg: "Please enter a valid amount" }));
        return;
      }

      if (!address) {
        setState((prev) => ({ ...prev, errorMsg: "Please connect your wallet" }));
        return;
      }

      if (!provider || !isCorrectNetwork) {
        setState((prev) => ({ ...prev, errorMsg: "Vault contract not available" }));
        return;
      }

      const amount = parseFloat(amountEth);
      if (amount > 1) {
        setState((prev) => ({ ...prev, errorMsg: "Maximum deposit is 1 ETH" }));
        return;
      }

      setState((prev) => ({ ...prev, txPending: true }));
      try {
        const contract = await getWriteContract();
        if (!contract) {
          setState((prev) => ({ ...prev, errorMsg: "Vault contract not available", txPending: false }));
          return;
        }

        const tx = await contract.deposit({ value: parseEther(amountEth) });
        setState((prev) => ({ ...prev, txHash: tx.hash }));
        await tx.wait();
        setState((prev) => ({ 
          ...prev, 
          txPending: false, 
          successMsg: `✅ Successfully deposited ${amountEth} ETH!` 
        }));
        await fetchBalances();
      } catch (error: any) {
        const message = error?.message || "Unknown error occurred";
        setState((prev) => ({ 
          ...prev, 
          txPending: false, 
          errorMsg: `❌ Error depositing ETH: ${message}` 
        }));
      } finally {
        // Clear messages after 3 seconds
        setTimeout(() => {
          setState((prev) => ({ ...prev, successMsg: null, errorMsg: null }));
        }, 3000);
      }
    },
    [getWriteContract, fetchBalances, clearMessages, address, provider, isCorrectNetwork]
  );

  const withdraw = useCallback(async (amountEth: string) => {
    clearMessages();
    
    // Validation checks
    if (!amountEth || parseFloat(amountEth) <= 0) {
      setState((prev) => ({ ...prev, errorMsg: "Please enter a valid amount" }));
      return;
    }

    if (parseFloat(amountEth) > parseFloat(state.userBalance)) {
      setState((prev) => ({ 
        ...prev, 
        errorMsg: `Insufficient balance. You have ${state.userBalance} ETH available.` 
      }));
      return;
    }

    if (!provider || !isCorrectNetwork) {
      setState((prev) => ({ ...prev, errorMsg: "Vault contract not available" }));
      return;
    }

    setState((prev) => ({ ...prev, txPending: true }));
    try {
      const contract = await getWriteContract();
      if (!contract) {
        setState((prev) => ({ ...prev, errorMsg: "Vault contract not available", txPending: false }));
        return;
      }

      const tx = await contract.userWithdraw(parseEther(amountEth));
      setState((prev) => ({ ...prev, txHash: tx.hash }));
      await tx.wait();
      setState((prev) => ({ 
        ...prev, 
        txPending: false, 
        successMsg: `✅ Successfully withdrew ${amountEth} ETH!` 
      }));
      await fetchBalances();
    } catch (error: any) {
      const message = error?.message || "Unknown error occurred";
      setState((prev) => ({ 
        ...prev, 
        txPending: false, 
        errorMsg: `❌ Error withdrawing ETH: ${message}` 
      }));
    } finally {
      // Clear messages after 3 seconds
      setTimeout(() => {
        setState((prev) => ({ ...prev, successMsg: null, errorMsg: null }));
      }, 3000);
    }
  }, [getWriteContract, fetchBalances, state.userBalance, clearMessages, provider, isCorrectNetwork]);

  const emergencyDrain = useCallback(async () => {
    clearMessages();
    setState((prev) => ({ ...prev, txPending: true }));
    try {
      const contract = await getWriteContract();
      if (!contract) return;

      const tx = await contract.emergencyDrain();
      setState((prev) => ({ ...prev, txHash: tx.hash }));
      await tx.wait();
      setState((prev) => ({ ...prev, txPending: false, successMsg: "Emergency drain executed!" }));
      await fetchBalances();
    } catch (err: unknown) {
      const message = extractErrorMessage(err);
      setState((prev) => ({ ...prev, txPending: false, errorMsg: message }));
    }
  }, [getWriteContract, fetchBalances, clearMessages]);

  // Auto-fetch balances
  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  return {
    ...state,
    deposit,
    withdraw,
    emergencyDrain,
    fetchBalances,
  };
}

function extractErrorMessage(err: unknown): string {
  if (err && typeof err === "object") {
    // User rejected
    if ("code" in err && (err as { code: string | number }).code === "ACTION_REJECTED") {
      return "Transaction rejected by user";
    }
    // Contract revert
    if ("reason" in err && typeof (err as { reason: string }).reason === "string") {
      return (err as { reason: string }).reason;
    }
    // Nested error
    if ("error" in err && typeof (err as { error: { message: string } }).error?.message === "string") {
      return (err as { error: { message: string } }).error.message;
    }
    if ("message" in err && typeof (err as { message: string }).message === "string") {
      const msg = (err as { message: string }).message;
      if (msg.includes("insufficient funds")) return "Insufficient funds for transaction";
      return msg.length > 120 ? msg.slice(0, 120) + "…" : msg;
    }
  }
  return "An unexpected error occurred";
}
