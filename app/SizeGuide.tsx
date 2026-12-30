import { SHOP } from "./config";
import type { Chart } from "./shared";

/** Shows once measurements are entered on the owner page. */
export default function SizeGuide({ chart }: { chart: Chart }) {
  const rows = SHOP.sizes.filter((s) => chart[s]?.chest || chart[s]?.length);
  if (!rows.length) return null;
  return (
    <details className="guide">
      <summary>Size guide (cm)</summary>
      <table>
        <thead><tr><th scope="col">Size</th><th scope="col">Chest</th><th scope="col">Length</th></tr></thead>
        <tbody>
          {rows.map((s) => <tr key={s}><th scope="row">{s}</th><td>{chart[s].chest ?? "–"}</td><td>{chart[s].length ?? "–"}</td></tr>)}
        </tbody>
      </table>
    </details>
  );
}
