// Rules-based churn scoring. Mirrors the Python /predict endpoint contract.
// Replace with real ML service later (see backend/ folder).

export interface CustomerFeatures {
  tenure_months: number;
  monthly_charges: number;
  contract_type?: string | null;
  support_tickets: number;
  login_frequency: number;
  purchase_frequency: number;
  last_activity_date?: string | null;
  age?: number | null;
}

export interface ChurnResult {
  churn_probability: number;
  risk_level: "low" | "medium" | "high";
  confidence: number;
  drivers: string[];
}

export function predictChurn(c: CustomerFeatures): ChurnResult {
  let score = 0.05;
  const drivers: string[] = [];

  if (c.tenure_months < 6) { score += 0.25; drivers.push("Low tenure (<6 months)"); }
  else if (c.tenure_months < 12) { score += 0.12; drivers.push("Short tenure (<1 year)"); }

  if ((c.contract_type ?? "").toLowerCase().includes("month")) { score += 0.2; drivers.push("Month-to-month contract"); }

  if (c.support_tickets >= 5) { score += 0.2; drivers.push("High support ticket volume"); }
  else if (c.support_tickets >= 3) { score += 0.1; drivers.push("Elevated support tickets"); }

  if (c.login_frequency <= 2) { score += 0.18; drivers.push("Very low login frequency"); }
  else if (c.login_frequency <= 5) { score += 0.08; drivers.push("Low login frequency"); }

  if (c.purchase_frequency <= 1) { score += 0.12; drivers.push("Low purchase frequency"); }

  if (c.monthly_charges > 100) { score += 0.08; drivers.push("High monthly charges"); }

  if (c.last_activity_date) {
    const days = (Date.now() - new Date(c.last_activity_date).getTime()) / 86400000;
    if (days > 60) { score += 0.18; drivers.push("Inactive for 60+ days"); }
    else if (days > 30) { score += 0.08; drivers.push("Inactive for 30+ days"); }
  }

  const probability = Math.min(0.99, Math.max(0.01, score));
  const risk_level = probability >= 0.7 ? "high" : probability >= 0.4 ? "medium" : "low";
  const confidence = 0.7 + Math.min(0.25, drivers.length * 0.04);

  return {
    churn_probability: Number(probability.toFixed(4)),
    risk_level,
    confidence: Number(confidence.toFixed(4)),
    drivers,
  };
}

export function defaultRecommendation(risk: "low" | "medium" | "high"): string {
  switch (risk) {
    case "high":
      return "Offer a personalized discount and assign a dedicated account manager. Consider a premium feature trial to re-engage.";
    case "medium":
      return "Invite to the loyalty program and send a personalized offer tied to their usage patterns.";
    case "low":
      return "Pursue upselling opportunities and gather feedback to deepen engagement.";
  }
}
