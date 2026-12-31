
from pathlib import Path

import pandas as pd


# Dataset directory
DATA_DIR = Path(__file__).resolve().parent.parent / "data"

FEATURES_PATH = DATA_DIR / "elliptic_txs_features.csv"
CLASSES_PATH = DATA_DIR / "elliptic_txs_classes.csv"

# Expected feature columns
FEATURE_COLUMNS = [
    f"feature_{i}" for i in range(1, 166)
]

COLUMNS = ["txId", "timestep"] + FEATURE_COLUMNS

# Read only 10,000 rows at a time
CHUNK_SIZE = 10_000


class EllipticDataset:

    def __init__(self):
        self.features_df = None
        self.classes_df = None

        # Cache individual transactions
        self.transaction_cache = {}

    def load(self):

        if not FEATURES_PATH.exists():
            raise FileNotFoundError(
                f"Features file not found: {FEATURES_PATH}"
            )

        if not CLASSES_PATH.exists():
            raise FileNotFoundError(
                f"Classes file not found: {CLASSES_PATH}"
            )

        # Load only the classes file.
        # The Elliptic classes CSV has no header.
        if self.classes_df is None:

            print("Loading Elliptic classes...")

            self.classes_df = pd.read_csv(
                CLASSES_PATH,
                header=0,
                dtype={
                "txId": "int64",
                "class": "str"
                }
                )

            self.classes_df.set_index(
                "txId",
                drop=False,
                inplace=True
            )

        print("Elliptic classes loaded successfully.")

    def get_transaction(self, tx_id):

        try:
            tx_id = int(tx_id)
        except (ValueError, TypeError):
            return None

        # Return cached transaction if available
        if tx_id in self.transaction_cache:
            return self.transaction_cache[tx_id]

        self.load()

        print(f"Searching transaction {tx_id}...")

        dtype = {
            "txId": "int64",
            "timestep": "int16",
        }

        dtype.update({
            column: "float32"
            for column in FEATURE_COLUMNS
        })

        found_transaction = None

        # Read the large features file in chunks
        for chunk in pd.read_csv(
            FEATURES_PATH,
            header=None,
            names=COLUMNS,
            dtype=dtype,
            chunksize=CHUNK_SIZE
        ):

            matches = chunk[chunk["txId"] == tx_id]

            if not matches.empty:

                row = matches.iloc[0]

                original_class = None

                if tx_id in self.classes_df.index:
                    original_class = self.classes_df.loc[
                        tx_id, "class"
                    ]

                features = {
                    column: float(row[column])
                    for column in FEATURE_COLUMNS
                }

                found_transaction = {
                    "txId": tx_id,
                    "timestep": int(row["timestep"]),
                    "original_class": original_class,
                    "features": features
                }

                break

            # Release the current chunk before reading the next
            del chunk

        if found_transaction is None:
            print(f"Transaction {tx_id} not found.")
            return None

        # Save only the requested transaction in memory
        self.transaction_cache[tx_id] = found_transaction

        print(f"Transaction {tx_id} found successfully.")

        return found_transaction


# Shared dataset instance
elliptic_dataset = EllipticDataset()
