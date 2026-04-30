import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";

type Notif = {
  id: number;
  type: string;
  payload_json: { shift_date?: string; shift_count?: number };
  read_at: string | null;
  created_at: string;
};

export function NotificationsBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);

  const load = async () => {
    if (user?.role !== "admin") return;
    const r = await api<{ items: Notif[] }>("/notifications");
    setItems(r.items);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [user]);

  if (user?.role !== "admin") return null;

  const unread = items.filter((n) => !n.read_at).length;

  const markRead = async (id: number) => {
    await api(`/notifications/${id}/read`, { method: "POST" });
    await load();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded border px-3 py-2 hover:bg-slate-50"
      >
        🔔
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 py-0.5 text-xs text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-10 w-80 rounded-lg bg-white p-2 shadow-lg">
          {items.length === 0 && <div className="p-3 text-slate-500">No notifications</div>}
          {items.map((n) => (
            <div
              key={n.id}
              className={`mb-1 cursor-pointer rounded p-2 text-sm ${
                n.read_at ? "bg-slate-50" : "bg-blue-50"
              }`}
              onClick={() => markRead(n.id)}
            >
              All scorecards submitted for {n.payload_json.shift_date}
              <div className="text-xs text-slate-500">
                {new Date(n.created_at).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
