import pandas as pd
from pathlib import Path
from app.ml import train_all_models

# Load generated dataset
df = pd.read_csv("data/customer_churn.csv")

model_path = Path("models/model.joblib")

result = train_all_models(
    df=df,
    model_path=model_path
)

print("\nTraining Complete!")
print(result)