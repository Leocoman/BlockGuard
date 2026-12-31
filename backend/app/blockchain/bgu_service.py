
import os
from pathlib import Path
from datetime import datetime, timezone
from decimal import Decimal

from dotenv import load_dotenv
from web3 import Web3


# =========================================================
# CONFIGURATION
# =========================================================

BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

RPC_URL = os.getenv("SEPOLIA_RPC_URL")
TOKEN_ADDRESS = os.getenv("BGU_TOKEN_ADDRESS")

EXPECTED_CHAIN_ID = 11155111

# Alchemy RPC range limit
CHUNK_SIZE = 10

# Default history scan
DEFAULT_SCAN_BLOCKS = 1000

ETHERSCAN_TX_URL = "https://sepolia.etherscan.io/tx/"
ETHERSCAN_ADDRESS_URL = "https://sepolia.etherscan.io/address/"


# =========================================================
# ERC20 ABI
# =========================================================

BGU_ABI = [
    {
        "inputs": [],
        "name": "name",
        "outputs": [{"internalType": "string", "name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "symbol",
        "outputs": [{"internalType": "string", "name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "decimals",
        "outputs": [{"internalType": "uint8", "name": "", "type": "uint8"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "totalSupply",
        "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {"internalType": "address", "name": "account", "type": "address"}
        ],
        "name": "balanceOf",
        "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "anonymous": False,
        "inputs": [
            {
                "indexed": True,
                "internalType": "address",
                "name": "from",
                "type": "address"
            },
            {
                "indexed": True,
                "internalType": "address",
                "name": "to",
                "type": "address"
            },
            {
                "indexed": False,
                "internalType": "uint256",
                "name": "value",
                "type": "uint256"
            }
        ],
        "name": "Transfer",
        "type": "event"
    }
]


# =========================================================
# BGU SERVICE
# =========================================================

class BGUService:

    def __init__(self):
        self.w3 = None
        self.contract = None
        self.token_address = None

    # -----------------------------------------------------
    # CONNECTION
    # -----------------------------------------------------

    def connect(self):

        if not RPC_URL:
            raise ValueError("SEPOLIA_RPC_URL is missing in .env")

        if not TOKEN_ADDRESS:
            raise ValueError("BGU_TOKEN_ADDRESS is missing in .env")

        if not Web3.is_address(TOKEN_ADDRESS):
            raise ValueError("Invalid BGU token contract address")

        self.w3 = Web3(
            Web3.HTTPProvider(
                RPC_URL,
                request_kwargs={"timeout": 30}
            )
        )

        if not self.w3.is_connected():
            raise ConnectionError(
                "Unable to connect to Ethereum Sepolia"
            )

        chain_id = self.w3.eth.chain_id

        if chain_id != EXPECTED_CHAIN_ID:
            raise ConnectionError(
                f"Wrong network. Expected Sepolia ({EXPECTED_CHAIN_ID}), "
                f"received chain ID {chain_id}"
            )

        self.token_address = Web3.to_checksum_address(TOKEN_ADDRESS)

        code = self.w3.eth.get_code(self.token_address)

        if not code:
            raise ValueError(
                "No smart contract found at the configured BGU address"
            )

        self.contract = self.w3.eth.contract(
            address=self.token_address,
            abi=BGU_ABI
        )

        return {
            "connected": True,
            "network": "Ethereum Sepolia",
            "chain_id": chain_id,
            "contract_address": self.token_address
        }

    # -----------------------------------------------------
    # GET CONTRACT
    # -----------------------------------------------------

    def get_contract(self):

        if self.contract is None:
            self.connect()

        return self.contract

    # -----------------------------------------------------
    # TOKEN INFORMATION
    # -----------------------------------------------------

    def get_token_info(self):

        contract = self.get_contract()

        name = contract.functions.name().call()
        symbol = contract.functions.symbol().call()
        decimals = contract.functions.decimals().call()
        raw_supply = contract.functions.totalSupply().call()

        total_supply = raw_supply / (10 ** decimals)

        return {
            "name": name,
            "symbol": symbol,
            "decimals": decimals,
            "total_supply": total_supply,
            "raw_total_supply": str(raw_supply),
            "network": "Ethereum Sepolia",
            "chain_id": EXPECTED_CHAIN_ID,
            "contract_address": self.token_address,
            "explorer_url": (
                f"{ETHERSCAN_ADDRESS_URL}{self.token_address}"
            )
        }

    # -----------------------------------------------------
    # WALLET BALANCE
    # -----------------------------------------------------

    def get_balance(self, wallet_address: str):

        if not Web3.is_address(wallet_address):
            raise ValueError("Invalid wallet address")

        contract = self.get_contract()

        wallet_address = Web3.to_checksum_address(wallet_address)

        decimals = contract.functions.decimals().call()

        raw_balance = contract.functions.balanceOf(
            wallet_address
        ).call()

        balance = raw_balance / (10 ** decimals)

        return {
            "wallet_address": wallet_address,
            "balance": balance,
            "raw_balance": str(raw_balance),
            "symbol": contract.functions.symbol().call(),
            "network": "Ethereum Sepolia"
        }

    # -----------------------------------------------------
    # TRANSFER HISTORY
    # -----------------------------------------------------

    def get_transfer_history(
        self,
        from_block=None,
        to_block=None,
        limit=100,
        scan_blocks=DEFAULT_SCAN_BLOCKS
    ):
        """
        Retrieves ERC20 Transfer events from the BGU contract.

        Uses small block chunks to respect RPC provider limits.
        Returns confirmed on-chain transfer events.
        """

        contract = self.get_contract()

        # Validate pagination
        if not isinstance(limit, int) or not 1 <= limit <= 500:
            raise ValueError("limit must be between 1 and 500")

        if not isinstance(scan_blocks, int) or not 1 <= scan_blocks <= 10000:
            raise ValueError("scan_blocks must be between 1 and 10000")

        latest_block = self.w3.eth.block_number

        if to_block is None:
            end_block = latest_block
        else:
            end_block = int(to_block)

        if end_block < 0 or end_block > latest_block:
            raise ValueError(
                f"to_block must be between 0 and {latest_block}"
            )

        if from_block is None:
            start_block = max(
                0,
                end_block - scan_blocks + 1
            )
        else:
            start_block = int(from_block)

        if start_block < 0:
            raise ValueError("from_block cannot be negative")

        if start_block > end_block:
            raise ValueError(
                "from_block cannot be greater than to_block"
            )

        # Protect the RPC from excessively large scans
        if end_block - start_block + 1 > 10000:
            raise ValueError(
                "Maximum supported scan range is 10000 blocks"
            )

        transfer_event = contract.events.Transfer()

        all_events = []

        # -------------------------------------------------
        # SCAN BLOCKS IN SMALL CHUNKS
        # -------------------------------------------------

        current_block = start_block

        while current_block <= end_block:

            chunk_end = min(
                current_block + CHUNK_SIZE - 1,
                end_block
            )

            try:

                events = transfer_event.get_logs(
                    from_block=current_block,
                    to_block=chunk_end
                )

                all_events.extend(events)

            except Exception as error:

                raise RuntimeError(
                    "Failed to retrieve BGU Transfer events. "
                    f"Block range: {current_block}-{chunk_end}. "
                    f"RPC error: {str(error)}"
                ) from error

            current_block = chunk_end + 1

        # -------------------------------------------------
        # SORT NEWEST FIRST
        # -------------------------------------------------

        all_events.sort(
            key=lambda event: (
                event["blockNumber"],
                event["logIndex"]
            ),
            reverse=True
        )

        total_found = len(all_events)

        selected_events = all_events[:limit]

        # -------------------------------------------------
        # BLOCK TIMESTAMP CACHE
        # -------------------------------------------------

        block_timestamps = {}

        transactions = []

        decimals = contract.functions.decimals().call()
        symbol = contract.functions.symbol().call()

        for event in selected_events:

            block_number = event["blockNumber"]

            if block_number not in block_timestamps:

                block = self.w3.eth.get_block(block_number)

                block_timestamps[block_number] = block["timestamp"]

            timestamp = block_timestamps[block_number]

            transaction_datetime = datetime.fromtimestamp(
                timestamp,
                tz=timezone.utc
            ).isoformat()

            raw_value = int(event["args"]["value"])

            amount_decimal = (
                Decimal(raw_value) / Decimal(10 ** decimals)
            )

            amount_formatted = format(
                amount_decimal,
                "f"
            )

            tx_hash = event["transactionHash"].hex()

            if not tx_hash.startswith("0x"):
                tx_hash = "0x" + tx_hash

            from_address = Web3.to_checksum_address(
                event["args"]["from"]
            )

            to_address = Web3.to_checksum_address(
                event["args"]["to"]
            )

            transactions.append({
                "tx_hash": tx_hash,
                "from_address": from_address,
                "to_address": to_address,
                "amount": float(amount_decimal),
                "amount_formatted": amount_formatted,
                "symbol": symbol,
                "block_number": block_number,
                "log_index": event["logIndex"],
                "timestamp": timestamp,
                "datetime": transaction_datetime,
                "status": "confirmed",
                "network": "Ethereum Sepolia",
                "explorer_url": (
                    f"{ETHERSCAN_TX_URL}{tx_hash}"
                )
            })

        return {
            "success": True,
            "network": "Ethereum Sepolia",
            "chain_id": EXPECTED_CHAIN_ID,
            "contract_address": self.token_address,
            "latest_block": latest_block,
            "from_block": start_block,
            "to_block": end_block,
            "scanned_blocks": end_block - start_block + 1,
            "total_found": total_found,
            "returned": len(transactions),
            "limit": limit,
            "transactions": transactions
        }


# =========================================================
# SINGLETON
# =========================================================

bgu_service = BGUService()
