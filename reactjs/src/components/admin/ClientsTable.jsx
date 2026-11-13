import { useState } from "react";
import { RefreshCw, Search, Trash2, Users } from "lucide-react";
import { formatDate, getClientName, matchesSearch } from "@/utils/Adminhelpers";
import { EmptyState, SkeletonRows } from "@/components/Ui";

export default function ClientsTable({
    clients,
    loading,
    error,
    onRefresh,
    onRoleChange,
    onDelete,
    processingClientId,
}) {
    const [searchTerm, setSearchTerm] = useState("");
    const filteredClients = clients.filter((client) => matchesSearch({
        ...client,
        clientName: getClientName(client),
        formattedJoinDate: formatDate(client.dateCreate),
    }, searchTerm));

    return (
        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-950">Clients</h2>
                    <p className="text-xs text-zinc-500">{filteredClients.length} matching clients</p>
                </div>
                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-60"
                >
                    <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            <div className="border-b border-zinc-100 px-5 py-3">
                <label className="flex items-center gap-2 rounded-md border border-zinc-200 px-3 transition focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-zinc-200">
                    <Search size={16} className="shrink-0 text-zinc-400" />
                    <input
                        type="search"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search all client fields..."
                        aria-label="Search clients"
                        className="w-full py-2 text-sm text-zinc-800 outline-none"
                    />
                </label>
            </div>

            {error && (
                <p role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>
            )}

            {loading ? (
                <SkeletonRows rows={6} cols={5} />
            ) : filteredClients.length === 0 ? (
                <EmptyState icon={Users} text={searchTerm ? "No clients match your search." : "No registered clients."} />
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                            <tr>
                                <th className="px-5 py-3 font-normal">Client</th>
                                <th className="px-4 py-3 font-normal">Email</th>
                                <th className="px-4 py-3 font-normal">Phone</th>
                                <th className="px-4 py-3 font-normal">Role</th>
                                <th className="px-4 py-3 font-normal">Joined</th>
                                <th className="px-4 py-3 text-right font-normal">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {filteredClients.map((client) => (
                                <tr key={client.id} className="transition hover:bg-zinc-50">
                                    <td className="px-5 py-3">
                                        <p className="font-medium text-zinc-900">{getClientName(client)}</p>
                                        <p className="text-xs text-zinc-500">@{client.username}</p>
                                    </td>
                                    <td className="px-4 py-3 text-zinc-600">{client.email || "—"}</td>
                                    <td className="px-4 py-3 text-zinc-600">{client.phone || "—"}</td>
                                    <td className="px-4 py-3">
                                        <select
                                            aria-label={`Role for ${getClientName(client)}`}
                                            value={client.role || "USER"}
                                            disabled={processingClientId === client.id}
                                            onChange={(event) => onRoleChange(client, event.target.value)}
                                            className={`rounded-full border-0 px-2.5 py-1 text-xs font-medium ${
                                                client.role === "ADMIN"
                                                    ? "bg-purple-50 text-purple-700"
                                                    : "bg-zinc-100 text-zinc-700"
                                            } disabled:opacity-60`}
                                        >
                                            <option value="USER">USER</option>
                                            <option value="ADMIN">ADMIN</option>
                                        </select>
                                    </td>
                                    <td className="px-4 py-3 text-zinc-500">{formatDate(client.dateCreate)}</td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => onDelete(client)}
                                            disabled={processingClientId === client.id}
                                            aria-label={`Delete client ${getClientName(client)}`}
                                            className="rounded-md p-2 text-zinc-500 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
