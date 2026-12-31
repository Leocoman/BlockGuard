
from app.dataset import elliptic_dataset

# Load dataset and search for a real transaction
transaction = elliptic_dataset.get_transaction(230425980)

if transaction is None:
    print("Transaction not found.")

else:
    print("\nTRANSACTION FOUND")

    print("ID:", transaction["txId"])
    print("Timestep:", transaction["timestep"])
    print("Original class:", transaction["original_class"])

    print(
        "Number of features:",
        len(transaction["features"])
    )

    print("\nFirst five features:")

    for name, value in list(
        transaction["features"].items()
    )[:5]:
        print(name, "=", value)
