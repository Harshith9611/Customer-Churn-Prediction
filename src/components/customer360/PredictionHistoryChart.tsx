import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface PredictionHistoryChartProps {
  chartData: any[];
  loadingPreds: boolean;
}

export function PredictionHistoryChart({ chartData, loadingPreds }: PredictionHistoryChartProps) {
  if (loadingPreds) {
    return <p className="text-xs text-muted-foreground">Retrieving history logs...</p>;
  }

  if (chartData.length === 0) {
    return <p className="text-xs text-muted-foreground">No historical evaluations recorded yet. Run a forecast.</p>;
  }

  return (
    <div className="pr-4">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis dataKey="date" stroke="var(--color-muted-foreground)" fontSize={11} />
          <YAxis domain={[0, 100]} stroke="var(--color-muted-foreground)" fontSize={11} />
          <Tooltip
            contentStyle={{
              background: "var(--color-popover)",
              border: "1px solid var(--color-border)",
              borderRadius: 8,
              color: "var(--color-popover-foreground)",
              fontSize: 11,
            }}
          />
          <Line
            type="monotone"
            dataKey="Risk"
            stroke="var(--color-chart-5)"
            name="Churn Probability (%)"
            strokeWidth={2}
            dot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="Health"
            stroke="var(--color-chart-1)"
            name="Health Index (%)"
            strokeWidth={2}
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
