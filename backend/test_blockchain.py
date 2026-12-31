
from app.blockchain.blockchain_service import blockchain_service


def main():
    print("\n========== BLOCKGUARD BLOCKCHAIN TEST ==========\n")

    try:
        result = blockchain_service.get_connection()

        print("Connection successful!")
        print("Network:", result["network"])
        print("Chain ID:", result["chain_id"])
        print("Contract:", result["contract_address"])
        print("Wallet:", result["wallet_address"])
        print("Wallet authorized:", result["wallet_authorized"])

        if result["wallet_authorized"]:
            print("\nSUCCESS: Wallet is authorized!")
        else:
            print("\nWARNING: Wallet is not authorized by FraudRegistry.")

    except Exception as error:
        print("\nBLOCKCHAIN CONNECTION FAILED")
        print("Error:", str(error))


if __name__ == "__main__":
    main()
