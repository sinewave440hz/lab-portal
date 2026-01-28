import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import DEVICE_CATALOG from "../device-catalog.json";
import "./styles.css";

function parseLocationOptions(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const LOCATION_OPTIONS = parseLocationOptions(import.meta.env.LOCATION_OPTIONS);

const EMPTY_FORM = {
  manufacturer: "",
  device: "",
  serial: "",
  status: "unavailable",
  location: "",
  other_info: "",
  notes: "",
  last_seen: ""
};

export default function App() {
  const [creds, setCreds] = useState(() => {
    const raw = localStorage.getItem("labportal-creds");
    return raw ? JSON.parse(raw) : { username: "", password: "" };
  });
  const [authed, setAuthed] = useState(false);
  const [devices, setDevices] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [yearFilter, setYearFilter] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selected = useMemo(
    () => devices.find((d) => d.id === selectedId) || null,
    [devices, selectedId]
  );
  const manufacturerOptions = useMemo(() => {
    const options = Object.keys(DEVICE_CATALOG);
    if (form.manufacturer && !options.includes(form.manufacturer)) {
      return [form.manufacturer, ...options];
    }
    return options;
  }, [form.manufacturer]);
  const yearOptions = useMemo(() => {
    if (!form.manufacturer) return [];
    const entry = DEVICE_CATALOG[form.manufacturer];
    if (!entry || Array.isArray(entry) || typeof entry !== "object") return [];
    return Object.keys(entry).sort((a, b) => Number(b) - Number(a));
  }, [form.manufacturer]);
  const deviceOptions = useMemo(() => {
    if (!form.manufacturer) return [];
    const entry = DEVICE_CATALOG[form.manufacturer];
    let options = [];
    if (Array.isArray(entry)) {
      options = entry;
    } else if (entry && typeof entry === "object") {
      options = (yearFilter && entry[yearFilter]
        ? entry[yearFilter]
        : Object.keys(entry).flatMap((year) => entry[year] || []));
    }
    if (form.device && !options.includes(form.device)) {
      return [...options, form.device];
    }
    return options;
  }, [form.manufacturer, form.device, yearFilter]);

  useEffect(() => {
    if (!authed) return;
    loadDevices();
  }, [authed]);

  async function loadDevices() {
    setLoading(true);
    setError("");
    try {
      const list = await api.listDevices(creds);
      setDevices(list);
      if (list.length && !selectedId) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    try {
      await api.listDevices(creds);
      localStorage.setItem("labportal-creds", JSON.stringify(creds));
      setAuthed(true);
    } catch (err) {
      setError("Login failed. Check username/password.");
    }
  }

  function handleSelect(device) {
    setSelectedId(device.id);
    setYearFilter("");
    setForm({
      manufacturer: device.manufacturer || "",
      device: device.device || "",
      serial: device.serial || "",
      status: device.status || "unavailable",
      location: device.location || "",
      other_info: device.other_info || "",
      notes: device.notes || "",
      last_seen: device.last_seen || ""
    });
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    try {
      const created = await api.createDevice(form, creds);
      setDevices((prev) =>
        [...prev, created].sort((a, b) => {
          const left = `${a.manufacturer || ""} ${a.device || ""}`.trim();
          const right = `${b.manufacturer || ""} ${b.device || ""}`.trim();
          return left.localeCompare(right);
        })
      );
      setForm({
        manufacturer: created.manufacturer || "",
        device: created.device || "",
        serial: created.serial || "",
        status: created.status || "unavailable",
        location: created.location || "",
        other_info: created.other_info || "",
        notes: created.notes || "",
        last_seen: created.last_seen || ""
      });
      setSelectedId(created.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdate(e) {
    e.preventDefault();
    if (!selectedId) return;
    setError("");
    try {
      const updated = await api.updateDevice(selectedId, form, creds);
      setDevices((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setForm({
        manufacturer: updated.manufacturer || "",
        device: updated.device || "",
        serial: updated.serial || "",
        status: updated.status || "unavailable",
        location: updated.location || "",
        other_info: updated.other_info || "",
        notes: updated.notes || "",
        last_seen: updated.last_seen || ""
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this device?")) return;
    setError("");
    try {
      await api.deleteDevice(id, creds);
      setDevices((prev) => prev.filter((d) => d.id !== id));
      setSelectedId(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleStartCreate() {
    setSelectedId(null);
    setYearFilter("");
    setForm(EMPTY_FORM);
    setError("");
  }

  function handleManufacturerChange(value) {
    const entry = DEVICE_CATALOG[value];
    let nextDevices = [];
    if (Array.isArray(entry)) {
      nextDevices = entry;
    } else if (entry && typeof entry === "object") {
      nextDevices = Object.keys(entry).flatMap((year) => entry[year] || []);
    }
    setYearFilter("");
    setForm((prev) => ({
      ...prev,
      manufacturer: value,
      device: nextDevices.includes(prev.device) ? prev.device : ""
    }));
  }

  if (!authed) {
    return (
      <div className="page login">
        <div className="card">
          <h1>Lab Portal</h1>
          <p>Private access for device administration.</p>
          <form onSubmit={handleLogin}>
            <label>
              Username
              <input
                value={creds.username}
                onChange={(e) => setCreds({ ...creds, username: e.target.value })}
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={creds.password}
                onChange={(e) => setCreds({ ...creds, password: e.target.value })}
                autoComplete="current-password"
                required
              />
            </label>
            {error && <div className="error">{error}</div>}
            <button type="submit">Enter</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header>
        <div>
          <h1>Lab Portal</h1>
          <span>Test lab devices</span>
        </div>
        <button
          className="ghost"
          onClick={() => {
            setAuthed(false);
            setDevices([]);
          }}
        >
          Lock
        </button>
      </header>

      <main>
        <section className="panel list">
          <div className="panel-header">
            <h2>Inventory</h2>
            <button className="ghost" onClick={loadDevices}>
              Refresh
            </button>
          </div>
          {loading ? (
            <p>Loading…</p>
          ) : (
            <ul>
              {devices.map((device) => (
                <li
                  key={device.id}
                  className={device.id === selectedId ? "active" : ""}
                  onClick={() => handleSelect(device)}
                >
                  <div>
                    <strong>{device.manufacturer || device.name}</strong>
                    <span>{device.device || device.model || "Unspecified"}</span>
                  </div>
                  <span className={`status ${device.status}`}>{device.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel detail">
          <div className="panel-header">
            <h2>{selected ? "Device Details" : "Add Device"}</h2>
            {selected ? (
              <div className="actions">
                <button className="ghost" onClick={handleStartCreate}>
                  Add New
                </button>
                <button className="danger" onClick={() => handleDelete(selected.id)}>
                  Delete
                </button>
              </div>
            ) : null}
          </div>

          <form onSubmit={selected ? handleUpdate : handleCreate}>
            <div className="grid">
              <label>
                Manufacturer
                <select
                  value={form.manufacturer}
                  onChange={(e) => handleManufacturerChange(e.target.value)}
                  required
                >
                  <option value="">Select manufacturer</option>
                  {manufacturerOptions.map((maker) => (
                    <option key={maker} value={maker}>
                      {maker}
                    </option>
                  ))}
                </select>
              </label>
              {yearOptions.length > 0 && (
                <label>
                  Year
                  <select
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                  >
                    <option value="">All years</option>
                    {yearOptions.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Device
                <select
                  value={form.device}
                  onChange={(e) => setForm({ ...form, device: e.target.value })}
                  required
                  disabled={!form.manufacturer}
                >
                  <option value="">Select device</option>
                  {deviceOptions.map((device) => (
                    <option key={device} value={device}>
                      {device}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Other device info
                <textarea
                  className="compact"
                  rows="1"
                  value={form.other_info}
                  onChange={(e) => setForm({ ...form, other_info: e.target.value })}
                />
              </label>
              <label>
                Serial
                <input
                  value={form.serial}
                  onChange={(e) => setForm({ ...form, serial: e.target.value })}
                />
              </label>
              <label>
                Status
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                  <option value="busy">Busy</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </label>
              <label>
                Location
                <select
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                >
                  <option value="">Unspecified</option>
                  {LOCATION_OPTIONS.map((location) => (
                    <option key={location} value={location}>
                      {location}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Last Seen (auto)
                <input
                  value={form.last_seen}
                  onChange={(e) => setForm({ ...form, last_seen: e.target.value })}
                  placeholder="2026-01-25T12:30:00Z"
                  readOnly
                />
              </label>
            </div>
            <label>
              Notes
              <textarea
                rows="4"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </label>
            {error && <div className="error">{error}</div>}
            <button type="submit">
              {selected ? "Save Changes" : "Add Device"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
