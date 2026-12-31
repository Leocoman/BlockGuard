
import os
import time
from pathlib import Path
from datetime import datetime

from dotenv import load_dotenv
from web3 import Web3
from eth_account import Account


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

RPC_URL = os.getenv("SEPOLIA_RPC_URL")
PRIVATE_KEY = os.getenv("BLOCKCHAIN_PRIVATE_KEY")
TOKEN_ADDRESS = os.getenv("BGU_TOKEN_ADDRESS")

CHAIN_ID = 11155111
TOKEN_DECIMALS = 18
TOTAL_SUPPLY = 100_000_000

RESULTS_FILE = BASE_DIR / "bgu_distribution_results.txt"

ALLOCATIONS = [
    ("Development and ecosystem", "30,000,000", 30_000_000),
    ("Treasury", "20,000,000", 20_000_000),
    ("Team and collaborators", "15,000,000", 15_000_000),
    ("Partnerships and research", "15,000,000", 15_000_000),
    ("Community and adoption", "10,000,000", 10_000_000),
    ("Strategic reserve", "10,000,000", 10_000_000),
]

ERC20_ABI = [
    {
        "constant": True,
        "inputs": [],
        "name": "name",
        "outputs": [{"name": "", "type": "string"}],
        "type": "function",
    },
    {
        "constant": True,
        "inputs": [],
        "name": "symbol",
        "outputs": [{"name": "", "type": "string"}],
        "type": "function",
    },
    {
        "constant": True,
        "inputs": [],
        "name": "decimals",
        "outputs": [{"name": "", "type": "uint8"}],
        "type": "function",
    },
    {
        "constant": True,
        "inputs": [],
        "name": "totalSupply",
        "outputs": [{"name": "", "type": "uint256"}],
        "type": "function",
    },
    {
        "constant": True,
        "inputs": [{"name": "account", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "", "type": "uint256"}],
        "type": "function",
    },
    {
        "constant": False,
        "inputs": [
            {"name": "to", "type": "address"},
            {"name": "value", "type": "uint256"},
        ],
        "name": "transfer",
        "outputs": [{"name": "", "type": "bool"}],
        "type": "function",
    },
    {
        "anonymous": False,
        "inputs": [
            {"indexed": True, "name": "from", "type": "address"},
            {"indexed": True, "name": "to", "type": "address"},
            {"indexed": False, "name": "value", "type": "uint256"},
        ],
        "name": "Transfer",
        "type": "event",
    },
]


# ============================================================
# HELPERS
# ============================================================

def format_bgu(raw_amount):
    return raw_amount / (10 ** TOKEN_DECIMALS)


def save_result(message):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    with open(RESULTS_FILE, "a", encoding="utf-8") as file:
        file.write(f"[{timestamp}] {message}\n")


def validate_environment():
    if not RPC_URL:
        raise ValueError("SEPOLIA_RPC_URL is missing in .env")

    if not PRIVATE_KEY:
        raise ValueError("BLOCKCHAIN_PRIVATE_KEY is missing in .env")

    if not TOKEN_ADDRESS:
        raise ValueError("BGU_TOKEN_ADDRESS is missing in .env")


def read_wallets():
    wallets = []

    print("\nEnter the SIX destination wallet addresses.")
    print("Use the six accounts created in MetaMask.\n")

    for name, _, _ in ALLOCATIONS:
        while True:
            address = input(f"{name} address: ").strip()

            if not Web3.is_address(address):
                print("Invalid Ethereum address. Try again.")
                continue

            address = Web3.to_checksum_address(address)

            wallets.append(address)
            break

    if len(set(wallets)) != 6:
        raise ValueError(
            "The six destination addresses must be different."
        )

    return wallets


# ============================================================
# MAIN
# ============================================================

def main():

    print("=" * 65)
    print("BLOCKGUARD - BGU TOKEN DISTRIBUTION")
    print("=" * 65)

    validate_environment()

    w3 = Web3(Web3.HTTPProvider(RPC_URL, request_kwargs={"timeout": 30}))

    if not w3.is_connected():
        raise ConnectionError("Could not connect to Sepolia RPC.")

    network_id = w3.eth.chain_id

    if network_id != CHAIN_ID:
        raise RuntimeError(
            f"Wrong network. Expected Sepolia ({CHAIN_ID}), got {network_id}."
        )

    account = Account.from_key(PRIVATE_KEY)
    sender = Web3.to_checksum_address(account.address)

    token_address = Web3.to_checksum_address(TOKEN_ADDRESS)

    if w3.eth.get_code(token_address) in (b"", b"\x00"):
        raise RuntimeError("No smart contract found at BGU_TOKEN_ADDRESS.")

    token = w3.eth.contract(
        address=token_address,
        abi=ERC20_ABI
    )

    name = token.functions.name().call()
    symbol = token.functions.symbol().call()
    decimals = token.functions.decimals().call()
    total_supply = token.functions.totalSupply().call()

    if decimals != TOKEN_DECIMALS:
        raise RuntimeError(
            f"Unexpected token decimals: {decimals}"
        )

    expected_supply = TOTAL_SUPPLY * (10 ** TOKEN_DECIMALS)

    if total_supply != expected_supply:
        raise RuntimeError(
            "Unexpected total supply. Distribution stopped."
        )

    print("\nNetwork: Sepolia")
    print("Token:", name)
    print("Symbol:", symbol)
    print("Contract:", token_address)
    print("Sender:", sender)
    print("Total supply:", format_bgu(total_supply), symbol)

    sender_balance = token.functions.balanceOf(sender).call()

    print(
        "\nSender balance:",
        format_bgu(sender_balance),
        symbol
    )

    # --------------------------------------------------------
    # DESTINATION WALLETS
    # --------------------------------------------------------

    wallets = read_wallets()

    if sender in wallets:
        raise RuntimeError(
            "The sender wallet cannot be a destination wallet."
        )

    # --------------------------------------------------------
    # CHECK EXISTING BALANCES
    # --------------------------------------------------------

    print("\nChecking destination balances...\n")

    pending_transfers = []

    for index, (name, amount_text, amount_tokens) in enumerate(ALLOCATIONS):

        wallet = wallets[index]

        target_amount = amount_tokens * (10 ** TOKEN_DECIMALS)

        current_balance = token.functions.balanceOf(wallet).call()

        print(f"{name}:")
        print("  Wallet:", wallet)
        print("  Current balance:", format_bgu(current_balance), symbol)
        print("  Target allocation:", amount_text, symbol)

        if current_balance >= target_amount:

            print("  Status: Allocation already reached. SKIPPING.")

            if current_balance > target_amount:
                print(
                    "  WARNING: Balance exceeds the target allocation."
                )

            continue

        remaining = target_amount - current_balance

        pending_transfers.append({
            "name": name,
            "wallet": wallet,
            "amount": remaining,
            "amount_tokens": format_bgu(remaining),
        })

        print(
            "  Remaining to transfer:",
            format_bgu(remaining),
            symbol
        )

    if not pending_transfers:
        print("\nAll destination wallets already reached their allocations.")
        return

    required_balance = sum(
        item["amount"] for item in pending_transfers
    )

    sender_balance = token.functions.balanceOf(sender).call()

    if sender_balance < required_balance:
        raise RuntimeError(
            "Insufficient BGU balance in sender wallet. "
            "No transfers were sent."
        )

    # --------------------------------------------------------
    # SHOW DISTRIBUTION
    # --------------------------------------------------------

    print("\n" + "=" * 65)
    print("PENDING DISTRIBUTION")
    print("=" * 65)

    for item in pending_transfers:
        print(
            f"{item['name']}: "
            f"{item['amount_tokens']:,.0f} BGU "
            f"-> {item['wallet']}"
        )

    print("\nTotal remaining:", format_bgu(required_balance), symbol)

    print("\nIMPORTANT:")
    print("- Confirm that all six wallet addresses are correct.")
    print("- Transactions confirmed on-chain cannot be reversed.")
    print("- Sepolia ETH is required to pay transaction gas.")

    confirmation = input(
        "\nType DISTRIBUIR to authorize the pending transfers: "
    ).strip()

    if confirmation != "DISTRIBUIR":
        print("\nDistribution cancelled.")
        return

    # --------------------------------------------------------
    # EXECUTE TRANSFERS
    # --------------------------------------------------------

    print("\nStarting BGU distribution...\n")

    for item in pending_transfers:

        name = item["name"]
        wallet = item["wallet"]
        amount = item["amount"]

        print(f"\nSending {format_bgu(amount):,.0f} BGU to {name}...")

        try:

            transfer_function = token.functions.transfer(
                wallet,
                amount
            )

            # Estimate the required gas.
            estimated_gas = transfer_function.estimate_gas({
                "from": sender
            })

            # Add 50% safety margin.
            gas_limit = int(estimated_gas * 1.50)

            print("Estimated gas:", estimated_gas)
            print("Gas limit:", gas_limit)

            nonce = w3.eth.get_transaction_count(
                sender,
                "pending"
            )

            transaction = transfer_function.build_transaction({
                "from": sender,
                "nonce": nonce,
                "gas": gas_limit,
                "gasPrice": w3.eth.gas_price,
                "chainId": CHAIN_ID,
            })

            signed_transaction = account.sign_transaction(transaction)

            tx_hash = w3.eth.send_raw_transaction(
                signed_transaction.raw_transaction
            )

            tx_hash_hex = tx_hash.hex()

            print("Transaction sent:", tx_hash_hex)
            print("Waiting for confirmation...")

            receipt = w3.eth.wait_for_transaction_receipt(
                tx_hash,
                timeout=180
            )

            if receipt.status != 1:

                print("ERROR: Transaction failed on-chain.")

                save_result(
                    f"FAILED | {name} | {wallet} | {tx_hash_hex}"
                )

                print(
                    "Stopping distribution. "
                    "Earlier confirmed transfers remain on-chain."
                )
                return

            # Verify the actual ERC-20 Transfer event.
            transfer_events = token.events.Transfer().process_receipt(
                receipt
            )

            valid_event = False

            for event in transfer_events:

                event_from = Web3.to_checksum_address(
                    event["args"]["from"]
                )

                event_to = Web3.to_checksum_address(
                    event["args"]["to"]
                )

                event_value = event["args"]["value"]

                if (
                    event_from == sender
                    and event_to == wallet
                    and event_value == amount
                ):
                    valid_event = True
                    break

            if not valid_event:

                print(
                    "WARNING: Transaction succeeded, but the expected "
                    "Transfer event was not found."
                )

                save_result(
                    f"VERIFY MANUALLY | {name} | {wallet} | {tx_hash_hex}"
                )

                print("Stopping. Do not repeat this transfer automatically.")
                return

            print("SUCCESS!")
            print("Transaction hash:", tx_hash_hex)
            print("Block:", receipt.blockNumber)
            print("Gas used:", receipt.gasUsed)

            save_result(
                f"SUCCESS | {name} | {wallet} | "
                f"{format_bgu(amount)} BGU | {tx_hash_hex}"
            )

            time.sleep(2)

        except Exception as error:

            print(f"\nERROR during {name}: {error}")

            save_result(
                f"ERROR | {name} | {wallet} | {str(error)}"
            )

            print(
                "\nDistribution stopped. Check the transaction and "
                "destination balance before restarting."
            )

            return

    print("\n" + "=" * 65)
    print("DISTRIBUTION PROCESS FINISHED")
    print("=" * 65)

    print("\nCheck the six destination balances on Sepolia.")

    print(
        "\nResults saved in:",
        RESULTS_FILE
    )


if __name__ == "__main__":
    try:
        main()

    except KeyboardInterrupt:
        print("\nOperation interrupted by user.")

    except Exception as error:
        print("\nFATAL ERROR:", error)
