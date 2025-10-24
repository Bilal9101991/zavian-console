// ----- CONFIG -----
const API =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://zavian-system.onrender.com";

// ----- DATA LOADERS (server) -----
async function getCapital() {
  const res = await fetch(`${API}/dashboard/summary`, { cache: "no-store" });
  if (!res.ok) throw new Error("capital API error");
  return res.json(); // { capital: { snap_date, nav_usd, pnl_daily_usd } }
}

async function getApprovals() {
  const res = await fetch(`${API}/approvals?status=pending`, { cache: "no-store" });
  if (!res.ok) throw new Error("approvals API error");
  return res.json(); // { approvals: [...] }
}

async function getAurigen() {
  const res = await fetch(`${API}/aurigen/summary`, { cache: "no-store" });
  if (!res.ok) throw new Error("aurigen API error");
  return res.json(); // { aurigen: {...} }
}

// ----- SERVER ACTIONS -----
export async function approveAction(formData: FormData) {
  "use server";
  const id = Number(formData.get("id"));
  await fetch(`${API}/approvals/${id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision: "approve", comment: "OK" }),
  });
  const { revalidatePath } = await import("next/cache");
  revalidatePath("/");
}

export async function declineAction(formData: FormData) {
  "use server";
  const id = Number(formData.get("id"));
  await fetch(`${API}/approvals/${id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision: "decline", comment: "Not now" }),
  });
  const { revalidatePath } = await import("next/cache");
  revalidatePath("/");
}

// ----- PAGE -----
export default async function Home() {
  const [capData, apData, aurData] = await Promise.all([
    getCapital(),
    getApprovals(),
    getAurigen(),
  ]);

  const cap = capData?.capital || null;
  const approvals = apData?.approvals ?? [];
  const aur = aurData?.aurigen || null;

  return (
    <main style={{ padding: 24, fontFamily: "sans-serif", maxWidth: 1000 }}>
      <h1 style={{ marginBottom: 16 }}>Zavian Console</h1>

      {/* CAPITAL */}
      <section style={{ marginBottom: 16, border: "1px solid #eee", borderRadius: 8, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Capital Snapshot</h2>
        {!cap ? (
          <p>No capital snapshot yet.</p>
        ) : (
          <div style={{ lineHeight: 1.6 }}>
            <div><b>Date:</b> {cap.snap_date}</div>
            <div><b>NAV (USD):</b> {cap.nav_usd}</div>
            <div><b>P/L Daily (USD):</b> {cap.pnl_daily_usd}</div>
          </div>
        )}
      </section>

      {/* APPROVALS */}
      <section style={{ border: "1px solid #eee", borderRadius: 8, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Approvals (Pending)</h2>
        {!approvals.length ? (
          <p>No approvals yet.</p>
        ) : (
          <ul style={{ display: "grid", gap: 12, paddingLeft: 0, listStyle: "none" }}>
            {approvals.map((a: any) => (
              <li key={a.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
                <div style={{ marginBottom: 6 }}>
                  <b>ID:</b> {a.id} &nbsp; <b>Kind:</b> {a.kind} &nbsp; <b>Entity:</b> {a.entity_code ?? "-"}
                </div>
                <pre style={{ whiteSpace: "pre-wrap", background: "#f9f9f9", padding: 8, borderRadius: 6, margin: "0 0 8px" }}>
                  {JSON.stringify(a.payload, null, 2)}
                </pre>
                <div style={{ display: "flex", gap: 8 }}>
                  <form action={approveAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #0a0", background: "#eaffea", cursor: "pointer" }}>
                      Approve
                    </button>
                  </form>
                  <form action={declineAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #a00", background: "#ffeaea", cursor: "pointer" }}>
                      Decline
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* AURIGEN */}
      <section style={{ border: "1px solid #eee", borderRadius: 8, padding: 16, marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Aurigen Labs (R&D)</h2>
        {!aur ? (
          <p>No R&D data yet.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, auto)", gap: 16 }}>
            <div><b>Projects:</b><br />{aur.total_projects ?? 0}</div>
            <div><b>Total Budget (USD):</b><br />{aur.total_budget ?? 0}</div>
            <div><b>Total Spent (USD):</b><br />{aur.total_spent ?? 0}</div>
            <div><b>Avg Progress %:</b><br />{aur.avg_progress ?? 0}</div>
          </div>
        )}
      </section>
    </main>
  );
}
