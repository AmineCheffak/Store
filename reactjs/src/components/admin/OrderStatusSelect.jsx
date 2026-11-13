import { ORDER_STATUSES } from "./orderStatuses";

export default function OrderStatusSelect({ status, disabled = false, onChange }) {
    return (
        <select
            aria-label="Update order status"
            value={ORDER_STATUSES.includes(status) ? status : "PENDING"}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
            className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200 disabled:cursor-wait disabled:opacity-60"
        >
            {ORDER_STATUSES.map((orderStatus) => (
                <option key={orderStatus} value={orderStatus}>{orderStatus}</option>
            ))}
        </select>
    );
}
