import pandas as pd
import numpy as np

np.random.seed(42)

n = 5000

data = pd.DataFrame({
    "age": np.random.randint(18, 70, n),
    "tenure_months": np.random.randint(1, 72, n),
    "monthly_charges": np.random.randint(20, 500, n),
    "login_frequency": np.random.randint(0, 30, n),
    "purchase_frequency": np.random.randint(0, 15, n),
    "support_tickets": np.random.randint(0, 10, n),
    "gender": np.random.choice(["Male", "Female"], n),
    "city": np.random.choice(
        ["Bangalore", "Kolar", "Mysore", "Chennai", "Hyderabad"],
        n
    ),
    "subscription_plan": np.random.choice(
        ["Basic", "Standard", "Premium"],
        n
    ),
    "contract_type": np.random.choice(
        ["Monthly", "Quarterly", "Annual"],
        n
    )
})

score = (
    (data["tenure_months"] < 6) * 3 +
    (data["support_tickets"] > 5) * 2 +
    (data["login_frequency"] < 5) * 2 +
    (data["purchase_frequency"] < 2) * 2 +
    (data["monthly_charges"] > 300) * 1
)

data["churned"] = (score >= 4).astype(int)

data.to_csv("data/customer_churn.csv", index=False)

print("Dataset generated successfully!")
print(data.head())