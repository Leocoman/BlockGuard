
from pathlib import Path
import pandas as pd

path = Path("data/elliptic_txs_classes.csv")
backup = Path("data/elliptic_txs_classes_backup.csv")

# Preserve the original file
if not backup.exists():
    backup.write_bytes(path.read_bytes())

print("Reading original CSV...")

df = pd.read_csv(
    path,
    skip_blank_lines=True,
    dtype=str
)

# Remove repeated headers
df = df[df["txId"].str.strip() != "txId"]

# Remove conflict markers and invalid rows
df = df[
    df["txId"].str.fullmatch(r"\d+", na=False)
    & df["class"].isin(["1", "2", "unknown"])
]

# Convert transaction IDs
df["txId"] = df["txId"].astype("int64")

# Remove duplicate transaction IDs
df = df.drop_duplicates(subset="txId", keep="first")

# Save clean CSV
df.to_csv(path, index=False)

print("\nCSV cleaned successfully!")
print("Total transactions:", len(df))
print("\nClass distribution:")
print(df["class"].value_counts())
print("\nFirst records:")
print(df.head())
print("\nBackup:", backup)
