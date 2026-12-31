
import json
import os
import threading
from pathlib import Path

from dotenv import load_dotenv
from web3 import Web3


# =========================================================
# PATHS AND ENVIRONMENT
# =========================================================

BACKEND_DIR = Path(__file__).resolve().parents[2]

load_dotenv(BACKEND_DIR / ".env")

ABI_PATH = BACKEND_DIR / "blockchain" / "FraudRegistry.json"

RPC_URL = os.getenv("SEPOLIA_RPC_URL")
CONTRACT_ADDRESS = os.getenv("FRAUD_REGISTRY_ADDRESS")
PRIVATE_KEY = os.getenv("BLOCKCHAIN_PRIVATE_KEY")

EXPECTED_CHAIN_ID = 11155111
EXPLORER_URL = "https://sepolia.etherscan.io"

# Alchemy Free plan: maximum 10 blocks per eth_getLogs request.
CHUNK_SIZE = 10

# Default history scan: last 1,000 blocks.
DEFAULT_SCAN_BLOCKS = 1000

TRANSACTION_LOCK = threading.Lock()


# =========================================================
# HELPERS
# =========================================================

def to_hex(value):

    if value is None:
        return None

    result = value.hex()

    if not result.startswith("0x"):
        result = "0x" + result

    return result


def sanitize_error(error):
    """Extract RPC details without exposing the API key."""

    details = str(error)

    response = getattr(error, "response", None)

    if response is not None:
        try:
            details = (
                f"HTTP {response.status_code}: "
                f"{response.text}"
            )
        except Exception:
            pass

    if RPC_URL:
        details = details.replace(
            RPC_URL,
            "[RPC URL REDACTED]"
        )

    # Hide possible Alchemy keys in URLs.
    prefix = "https://eth-sepolia.g.alchemy.com/v2/"

    if prefix in details:
        parts = details.split(prefix)

        for part in parts[1:]:
            key = part.split('"')[0].split()[0].split(',')[0]
            details = details.replace(
                prefix + key,
                prefix + "[REDACTED]"
            )

    return details


# =========================================================
# BLOCKCHAIN SERVICE
# =========================================================

class BlockchainService:

    def __init__(self):

        self.w3 = None
        self.contract = None
        self.account = None

    # =====================================================
    # CONNECTION
    # =====================================================

    def connect(self):

        if not RPC_URL:
            raise ValueError(
                "SEPOLIA_RPC_URL is missing in backend/.env"
            )

        if not CONTRACT_ADDRESS:
            raise ValueError(
                "FRAUD_REGISTRY_ADDRESS is missing in backend/.env"
            )

        if not ABI_PATH.exists():
            raise FileNotFoundError(
                f"ABI file not found: {ABI_PATH}"
            )

        self.w3 = Web3(
            Web3.HTTPProvider(
                RPC_URL,
                request_kwargs={"timeout": 60}
            )
        )

        if not self.w3.is_connected():
            raise ConnectionError(
                "Could not connect to Sepolia RPC"
            )

        chain_id = self.w3.eth.chain_id

        if chain_id != EXPECTED_CHAIN_ID:
            raise ValueError(
                f"Wrong network. Expected Sepolia "
                f"({EXPECTED_CHAIN_ID}), received {chain_id}"
            )

        with open(ABI_PATH, "r", encoding="utf-8") as file:
            artifact = json.load(file)

        abi = (
            artifact
            if isinstance(artifact, list)
            else artifact.get("abi")
        )

        if not abi:
            raise ValueError(
                "The JSON file does not contain a valid ABI"
            )

        checksum_address = Web3.to_checksum_address(
            CONTRACT_ADDRESS
        )

        self.contract = self.w3.eth.contract(
            address=checksum_address,
            abi=abi
        )

        if PRIVATE_KEY:
            self.account = self.w3.eth.account.from_key(
                PRIVATE_KEY
            )
        else:
            self.account = None

        return {
            "connected": True,
            "network": "Sepolia",
            "chain_id": chain_id,
            "contract_address": checksum_address,
            "wallet_address": (
                self.account.address if self.account else None
            )
        }

    # =====================================================
    # CONNECTION STATUS
    # =====================================================

    def get_connection(self):

        info = self.connect()

        authorized = None

        if self.account:

            authorized = (
                self.contract.functions.authorizedAnalyzers(
                    self.account.address
                ).call()
            )

        return {
            **info,
            "wallet_authorized": authorized
        }

    # =====================================================
    # TRANSACTION KEY
    # =====================================================

    @staticmethod
    def transaction_key(tx_id):

        return Web3.keccak(
            text=f"blockguard:{tx_id}"
        )

    # =====================================================
    # RECORD ANALYSIS
    # =====================================================

    def record_analysis(
        self,
        tx_id,
        risk_score,
        is_illicit,
        model_version
    ):

        self.connect()

        if not PRIVATE_KEY or not self.account:
            raise ValueError(
                "BLOCKCHAIN_PRIVATE_KEY is missing in .env"
            )

        if (
            not isinstance(risk_score, int)
            or not 0 <= risk_score <= 100
        ):
            raise ValueError(
                "risk_score must be an integer between 0 and 100"
            )

        if not isinstance(is_illicit, bool):
            raise ValueError(
                "is_illicit must be a boolean"
            )

        if not model_version:
            raise ValueError(
                "model_version is required"
            )

        authorized = (
            self.contract.functions.authorizedAnalyzers(
                self.account.address
            ).call()
        )

        if not authorized:
            raise PermissionError(
                "This wallet is not an authorized analyzer "
                "in FraudRegistry"
            )

        tx_hash_key = self.transaction_key(tx_id)

        function = self.contract.functions.recordAnalysis(
            tx_hash_key,
            risk_score,
            is_illicit,
            str(model_version)
        )

        with TRANSACTION_LOCK:

            pending_nonce = self.w3.eth.get_transaction_count(
                self.account.address,
                "pending"
            )

            latest_nonce = self.w3.eth.get_transaction_count(
                self.account.address,
                "latest"
            )

            if pending_nonce > latest_nonce:
                raise RuntimeError(
                    "The wallet has pending transactions. "
                    f"Latest confirmed nonce: {latest_nonce}; "
                    f"pending nonce: {pending_nonce}. "
                    "Resolve pending transactions before retrying."
                )

            nonce = pending_nonce

            gas_estimate = function.estimate_gas({
                "from": self.account.address
            })

            transaction = function.build_transaction({
                "from": self.account.address,
                "nonce": nonce,
                "chainId": EXPECTED_CHAIN_ID,
                "gas": int(gas_estimate * 1.20),
                "gasPrice": self.w3.eth.gas_price
            })

            signed_transaction = self.account.sign_transaction(
                transaction
            )

            try:

                tx_hash = self.w3.eth.send_raw_transaction(
                    signed_transaction.raw_transaction
                )

            except Exception as exc:

                raise RuntimeError(
                    "Failed to submit transaction to Sepolia. "
                    "Check pending transactions and wallet nonce. "
                    f"RPC error: {sanitize_error(exc)}"
                ) from exc

            try:

                receipt = self.w3.eth.wait_for_transaction_receipt(
                    tx_hash,
                    timeout=120
                )

            except Exception as exc:

                raise RuntimeError(
                    "Transaction was submitted but confirmation "
                    "was not received. Do not submit it again "
                    "before checking its status. "
                    f"Transaction hash: {to_hex(tx_hash)}. "
                    f"Error: {sanitize_error(exc)}"
                ) from exc

        if receipt.status != 1:

            raise RuntimeError(
                "Blockchain transaction reverted. "
                f"Transaction hash: {to_hex(tx_hash)}"
            )

        return {
            "success": True,
            "tx_id": str(tx_id),
            "transaction_key": to_hex(tx_hash_key),
            "blockchain_tx_hash": to_hex(tx_hash),
            "transaction_hash": to_hex(tx_hash),
            "block_number": receipt.blockNumber,
            "contract_address": self.contract.address,
            "network": "Sepolia",
            "chain_id": EXPECTED_CHAIN_ID,
            "status": "confirmed",
            "etherscan_url": (
                f"{EXPLORER_URL}/tx/{to_hex(tx_hash)}"
            )
        }

    # =====================================================
    # GET ANALYSIS
    # =====================================================

    def get_analysis(self, tx_id):

        self.connect()

        tx_hash_key = self.transaction_key(tx_id)

        result = self.contract.functions.getAnalysis(
            tx_hash_key
        ).call()

        (
            transaction_hash,
            risk_score,
            is_illicit,
            model_version,
            timestamp,
            exists
        ) = result

        return {
            "tx_id": str(tx_id),
            "transaction_key": to_hex(tx_hash_key),
            "transaction_hash": to_hex(transaction_hash),
            "risk_score": int(risk_score),
            "is_illicit": bool(is_illicit),
            "model_version": model_version,
            "timestamp": int(timestamp),
            "exists": bool(exists)
        }

    # =====================================================
    # RECENT BLOCKCHAIN EVENTS
    # =====================================================

    def get_recent_analyses(
        self,
        limit=50,
        from_block=None
    ):

        self.connect()

        if (
            not isinstance(limit, int)
            or isinstance(limit, bool)
            or not 1 <= limit <= 200
        ):
            raise ValueError(
                "limit must be between 1 and 200"
            )

        latest_block = self.w3.eth.block_number

        if from_block is None:

            start_block = max(
                0,
                latest_block - DEFAULT_SCAN_BLOCKS + 1
            )

        else:

            if (
                not isinstance(from_block, int)
                or isinstance(from_block, bool)
                or from_block < 0
            ):
                raise ValueError(
                    "from_block must be a non-negative integer"
                )

            if from_block > latest_block:
                raise ValueError(
                    "from_block cannot be greater than latest block"
                )

            start_block = from_block

        all_events = []

        event_filter = (
            self.contract.events.AnalysisRecorded()
        )

        current_start = start_block

        # Alchemy Free: never request more than 10 blocks.
        while current_start <= latest_block:

            current_end = min(
                current_start + CHUNK_SIZE - 1,
                latest_block
            )

            try:

                events = event_filter.get_logs(
                    from_block=current_start,
                    to_block=current_end
                )

                all_events.extend(events)

            except Exception as error:

                raise RuntimeError(
                    "Failed to retrieve blockchain events. "
                    f"Block range: {current_start}-{current_end}. "
                    f"Details: {sanitize_error(error)}"
                ) from error

            current_start = current_end + 1

        # =================================================
        # FORMAT EVENTS
        # =================================================

        records = []

        for event in all_events:

            args = event["args"]

            blockchain_tx_hash = to_hex(
                event["transactionHash"]
            )

            transaction_key = to_hex(
                args["transactionHash"]
            )

            block_number = int(
                event["blockNumber"]
            )

            timestamp = int(
                args["timestamp"]
            )

            records.append({
                "transaction_key": transaction_key,
                "risk_score": int(args["riskScore"]),
                "is_illicit": bool(args["isIllicit"]),
                "model_version": str(args["modelVersion"]),
                "analyzer": Web3.to_checksum_address(
                    args["analyzer"]
                ),
                "timestamp": timestamp,
                "block_number": block_number,
                "blockchain_tx_hash": blockchain_tx_hash,
                "etherscan_url": (
                    f"{EXPLORER_URL}/tx/{blockchain_tx_hash}"
                ),
                "block_url": (
                    f"{EXPLORER_URL}/block/{block_number}"
                )
            })

        records.sort(
            key=lambda item: (
                item["block_number"],
                item["timestamp"]
            ),
            reverse=True
        )

        return {
            "network": "Sepolia",
            "chain_id": EXPECTED_CHAIN_ID,
            "contract_address": self.contract.address,
            "latest_block": latest_block,
            "scanned_from_block": start_block,
            "scanned_to_block": latest_block,
            "chunk_size": CHUNK_SIZE,
            "count": min(len(records), limit),
            "total_found": len(records),
            "history": records[:limit]
        }


# =========================================================
# SINGLETON
# =========================================================

blockchain_service = BlockchainService()
