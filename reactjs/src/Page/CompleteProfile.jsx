import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { jwtDecode } from "jwt-decode";
import api, { getApiErrorMessage } from "@/utils/api";
import useAuth from "@/hooks/useAuth";
import useApiCache from "@/hooks/useApiCache";

const initialForm = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
};

export default function CompleteProfile() {
    const navigate = useNavigate();
    const { token } = useAuth();
    const { invalidate } = useApiCache();
    const [form, setForm] = useState(initialForm);
    const [existingFields, setExistingFields] = useState({ age: null, avatar: null, dateCreate: null });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        Promise.resolve()
            .then(async () => {
                const payload = jwtDecode(token);
                const userId = payload.userId || payload.id || payload.sub;
                if (!userId) throw new Error("Could not identify your account.");
                return api.get(`/auth/v1/${userId}`);
            })
            .then((response) => {
                if (!active) return;
                const client = response.data?.data;
                if (!client?.id) {
                    throw new Error("The server returned an invalid profile.");
                }
                setForm({
                    firstName: client.firstName || "",
                    lastName: client.lastName || "",
                    email: client.email || client.Email || "",
                    phone: client.phone || "",
                    address: client.address || client.addras || "",
                });
                setExistingFields({
                    age: Number(client.age) >= 13 ? Number(client.age) : null,
                    avatar: client.avatar || client.Avatar || null,
                    dateCreate: client.dateCreate || client.DateCreate || null,
                });
            })
            .catch((loadError) => {
                if (active) {
                    setError(getApiErrorMessage(loadError));
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [token]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            const payload = jwtDecode(token);
            const userId = payload.userId || payload.id || payload.sub;
            const response = await api.get(`/auth/v1/${userId}`);
            const client = response.data?.data;
            if (!client?.id) {
                throw new Error("Could not identify your account.");
            }

            const updated = await api.put(`/auth/v1/${client.id}`, {
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim(),
                phone: form.phone.trim(),
                address: form.address.trim(),
                ...existingFields,
            });
            if (!updated.data?.data) {
                throw new Error("The server returned an invalid profile.");
            }
            invalidate(`profile:${client.id}`);
            navigate("/", { replace: true });
        } catch (saveError) {
            setError(getApiErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <main className="flex min-h-svh items-center justify-center bg-zinc-50">
                <p role="status" className="flex items-center gap-2 text-sm text-zinc-600">
                    <LoaderCircle size={18} className="animate-spin" />
                    Loading your profile…
                </p>
            </main>
        );
    }

    return (
        <main className="flex min-h-svh items-center justify-center bg-zinc-50 px-4 py-12">
            <section className="w-full max-w-xl rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
                <p className="text-sm font-medium text-zinc-500">One last step</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950">
                    Complete your profile
                </h1>
                <p className="mt-2 text-sm leading-6 text-zinc-600">
                    Add these details to continue shopping. They are required to manage your account and orders.
                </p>

                {error && (
                    <p role="alert" className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </p>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-medium text-zinc-700">
                            First name
                            <input
                                name="firstName"
                                value={form.firstName}
                                onChange={handleChange}
                                required
                                autoComplete="given-name"
                                className="mt-1.5 w-full rounded-md border border-zinc-200 px-3 py-2.5 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200"
                            />
                        </label>
                        <label className="block text-sm font-medium text-zinc-700">
                            Last name
                            <input
                                name="lastName"
                                value={form.lastName}
                                onChange={handleChange}
                                required
                                autoComplete="family-name"
                                className="mt-1.5 w-full rounded-md border border-zinc-200 px-3 py-2.5 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200"
                            />
                        </label>
                    </div>
                    <label className="block text-sm font-medium text-zinc-700">
                        Email
                        <input
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            required
                            autoComplete="email"
                            className="mt-1.5 w-full rounded-md border border-zinc-200 px-3 py-2.5 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200"
                        />
                    </label>
                    <label className="block text-sm font-medium text-zinc-700">
                        Phone
                        <input
                            name="phone"
                            type="tel"
                            pattern="[+]?[0-9]{9,15}"
                            value={form.phone}
                            onChange={handleChange}
                            required
                            autoComplete="tel"
                            title="Enter 9 to 15 digits, optionally starting with +."
                            className="mt-1.5 w-full rounded-md border border-zinc-200 px-3 py-2.5 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200"
                        />
                    </label>
                    <label className="block text-sm font-medium text-zinc-700">
                        Address
                        <input
                            name="address"
                            value={form.address}
                            onChange={handleChange}
                            required
                            minLength={3}
                            maxLength={255}
                            autoComplete="street-address"
                            className="mt-1.5 w-full rounded-md border border-zinc-200 px-3 py-2.5 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200"
                        />
                    </label>
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving && <LoaderCircle size={16} className="animate-spin" />}
                        {saving ? "Saving profile…" : "Save and continue"}
                    </button>
                </form>
            </section>
        </main>
    );
}
