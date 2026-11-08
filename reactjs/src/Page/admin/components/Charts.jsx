const chartColor = "#131921";

export function ChartCard({ title, subtitle, children }) {
    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <header className="mb-5">
                <h2 className="font-semibold text-[#131921]">{title}</h2>
                <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
            </header>
            {children}
        </section>
    );
}

export function ColumnChart({ data = [], color = chartColor, format = (value) => value }) {
    const maxValue = Math.max(...data.map((item) => item.value), 0);

    return (
        <div className="flex h-52 items-end gap-3">
            {data.map((item) => {
                const height = maxValue > 0 ? Math.max((item.value / maxValue) * 100, item.value > 0 ? 4 : 0) : 0;
                return (
                    <div key={item.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                        <span className="max-w-full truncate text-[10px] text-gray-500">{format(item.value)}</span>
                        <div className="flex h-32 w-full items-end justify-center">
                            <div
                                title={`${item.label}: ${format(item.value)}`}
                                className="w-full max-w-10 rounded-t-md transition-all"
                                style={{ height: `${height}%`, backgroundColor: color }}
                            />
                        </div>
                        <span className="text-xs text-gray-500">{item.label}</span>
                    </div>
                );
            })}
        </div>
    );
}

export function BarList({ data = [] }) {
    const maxValue = Math.max(...data.map((item) => item.value), 0);

    if (!data.length) {
        return <p className="py-8 text-center text-sm text-gray-400">No data available.</p>;
    }

    return (
        <ul className="space-y-4">
            {data.map((item) => (
                <li key={item.label}>
                    <div className="mb-1.5 flex justify-between gap-3 text-xs">
                        <span className="truncate text-gray-600">{item.label}</span>
                        <span className="shrink-0 font-medium text-gray-800">{item.value}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                        <div
                            className="h-full rounded-full bg-[#febd69]"
                            style={{ width: `${maxValue ? (item.value / maxValue) * 100 : 0}%` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}

export function DonutChart({ data = [] }) {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    const colors = ["#131921", "#febd69", "#4b8f8c", "#8b5cf6", "#ef4444", "#64748b"];
    const gradient = data.map((item, index) => {
        const start = total
            ? data.slice(0, index).reduce((sum, previous) => sum + (previous.value / total) * 100, 0)
            : 0;
        const end = start + (total ? (item.value / total) * 100 : 0);
        return `${colors[index % colors.length]} ${start}% ${end}%`;
    }).join(", ");

    if (!total) {
        return <p className="py-8 text-center text-sm text-gray-400">No data available.</p>;
    }

    return (
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
            <div
                role="img"
                aria-label={`Total ${total} orders`}
                className="relative h-36 w-36 shrink-0 rounded-full"
                style={{ background: `conic-gradient(${gradient})` }}
            >
                <div className="absolute inset-5 flex items-center justify-center rounded-full bg-white text-center">
                    <div>
                        <p className="text-2xl font-semibold text-[#131921]">{total}</p>
                        <p className="text-[10px] uppercase tracking-wide text-gray-400">Total</p>
                    </div>
                </div>
            </div>
            <ul className="w-full space-y-2">
                {data.map((item, index) => (
                    <li key={item.label} className="flex items-center justify-between gap-3 text-xs">
                        <span className="flex min-w-0 items-center gap-2 text-gray-600">
                            <span
                                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                style={{ backgroundColor: colors[index % colors.length] }}
                            />
                            <span className="truncate">{item.label}</span>
                        </span>
                        <span className="font-medium text-gray-800">{item.value}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
