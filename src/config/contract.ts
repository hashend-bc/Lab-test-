export const SEPOLIA_CHAIN_ID = 11155111;

export const CONTRACT_ADDRESS = "0x1234567890123456789012345678901234567890"; // Replace with your actual deployed contract address

export const CONTRACT_ABI = [
  "function deposit() payable",
  "function userWithdraw(uint256 amount)",
  "function getUserBalance(address user) view returns (uint256)",
  "function getContractBalance() view returns (uint256)",
  "function emergencyDrain()",
  "function owner() view returns (address)",
] as const;
