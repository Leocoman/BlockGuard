
from pathlib import Path
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent / "data"

files = [
    "elliptic_txs_features.csv",
    "elliptic_txs_classes.csv",
    "elliptic_txs_edgelist.csv",
]

print("\n========== ELLIPTIC DATASET VALIDATION ==========\n")

for filename in files:
    filepath = DATA_DIR / filename

    print(f"\nFILE: {filename}")

    if not filepath.exists():
        print("ERROR: File not found!")
        continue

    size_mb = filepath.stat().st_size / (1024 * 1024)
    print(f"Size: {size_mb:.2f} MB")

    try:
        df = pd.read_csv(filepath, header=None, nrows=3)

        print(f"Columns detected: {df.shape[1]}")
        print("\nFirst rows:")
        print(df.to_string(index=False, header=False))

    except Exception as error:
        print(f"ERROR: {error}")

print("\n========== VALIDATION FINISHED ==========")
