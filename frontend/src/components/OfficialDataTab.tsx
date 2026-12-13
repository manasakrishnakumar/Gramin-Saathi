import { useEffect, useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Search } from "lucide-react";

interface OfficialRow {
  state: string;
  values: (number | null)[];
}

interface OfficialDataset {
  id: string;
  title: string;
  scheme: string;
  unit: string;
  source_file: string;
  columns: string[];
  rows: OfficialRow[];
  total: (number | null)[];
}

const formatNumber = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return "NA";
  return value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
};

/**
 * Official state-wise figures read by the back end from the project's `datasets` folder
 * (GET /api/v1/official-stats). The tab lets the reader pick a dataset and a column and
 * shows the ten leading states, the all-India total and the full state table.
 */
export function OfficialDataTab() {
  const [datasets, setDatasets] = useState<OfficialDataset[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [datasetId, setDatasetId] = useState<string>("");
  const [columnIndex, setColumnIndex] = useState<number>(0);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/official-stats/")
      .then((res) => {
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        return res.json();
      })
      .then((data: OfficialDataset[]) => {
        if (cancelled) return;
        setDatasets(data);
        if (data.length) {
          setDatasetId(data[0].id);
          setColumnIndex(data[0].columns.length - 1);
        }
      })
      .catch((e: Error) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const dataset = useMemo(() => datasets.find((d) => d.id === datasetId), [datasets, datasetId]);

  const ranked = useMemo(() => {
    if (!dataset) return [];
    return dataset.rows
      .map((r) => ({ state: r.state, value: r.values[columnIndex] ?? null }))
      .filter((r) => r.value !== null)
      .sort((a, b) => (b.value as number) - (a.value as number));
  }, [dataset, columnIndex]);

  const tableRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ranked.filter((r) => r.state.toLowerCase().includes(q)) : ranked;
  }, [ranked, query]);

  if (loading) {
    return <div className="text-sm text-muted-foreground">Loading official data…</div>;
  }
  if (error || !dataset) {
    return (
      <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/5 text-sm text-muted-foreground">
        The official datasets could not be loaded{error ? ` (${error})` : ""}. Check that the back end is running.
      </div>
    );
  }

  const totalValue = dataset.total[columnIndex] ?? null;
  const top = ranked.slice(0, 10);
  const columnLabel = dataset.columns[columnIndex];

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl border border-green-500/20 bg-green-500/5 text-sm text-muted-foreground">
        <strong className="text-foreground">Official figures.</strong> State-wise numbers read by the server from the
        project's <code>datasets</code> folder ({dataset.source_file}). Values marked NA were not reported for that period.
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={datasetId}
          onChange={(e) => {
            const next = datasets.find((d) => d.id === e.target.value);
            setDatasetId(e.target.value);
            setColumnIndex(next ? next.columns.length - 1 : 0);
            setQuery("");
          }}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
          aria-label="Dataset"
        >
          {datasets.map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </select>

        {dataset.columns.length > 1 && (
          <select
            value={columnIndex}
            onChange={(e) => setColumnIndex(Number(e.target.value))}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            aria-label="Period"
          >
            {dataset.columns.map((c, i) => (
              <option key={c} value={i}>{c}</option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground">All-India total ({columnLabel})</div>
            <div className="text-xl font-bold">{formatNumber(totalValue)}</div>
            <div className="text-xs text-muted-foreground">{dataset.unit}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground">States and UTs reporting</div>
            <div className="text-xl font-bold">{ranked.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground">Highest</div>
            <div className="text-xl font-bold">{top[0]?.state ?? "NA"}</div>
            <div className="text-xs text-muted-foreground">{formatNumber(top[0]?.value)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground">Scheme</div>
            <div className="text-xl font-bold">{dataset.scheme}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{dataset.title}</CardTitle>
          <CardDescription>Ten leading states for {columnLabel} ({dataset.unit})</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={top} layout="vertical" margin={{ left: 40, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis type="number" tickFormatter={(v) => v.toLocaleString("en-IN", { notation: "compact" })} />
              <YAxis type="category" dataKey="state" width={150} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v: number) => formatNumber(v)} />
              <Bar dataKey="value" name={dataset.unit} fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All states and union territories</CardTitle>
          <div className="relative max-w-xs">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a state"
              className="w-full rounded-md border border-border bg-background pl-8 pr-3 py-2 text-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card">
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-2 w-10">#</th>
                  <th className="py-2 pr-2">State / UT</th>
                  <th className="py-2 text-right">{columnLabel}</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((r, i) => (
                  <tr key={r.state} className="border-t border-border/30">
                    <td className="py-1.5 pr-2 text-muted-foreground">{i + 1}</td>
                    <td className="py-1.5 pr-2">{r.state}</td>
                    <td className="py-1.5 text-right font-mono">{formatNumber(r.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
