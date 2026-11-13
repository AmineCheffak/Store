import { Link } from "react-router-dom";
import { ArrowLeft, LayoutDashboard, Menu, X } from "lucide-react";

export default function AdminSidebar({
    tabs,
    activeTab,
    onTabChange,
    counts,
    open,
    onOpen,
    onClose,
}) {
    return (
        <>
            <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 lg:hidden">
                <button
                    type="button"
                    onClick={onOpen}
                    className="rounded-lg p-2 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
                    aria-label="Open menu"
                >
                    <Menu size={20} />
                </button>
                <span className="text-sm font-semibold text-zinc-950">Admin Dashboard</span>
                <span className="w-9" />
            </div>

            {open && (
                <button
                    type="button"
                    className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                    onClick={onClose}
                    aria-label="Close menu"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-200 bg-white text-zinc-950 transition-transform duration-300 lg:translate-x-0 ${
                    open ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white">
                            <LayoutDashboard size={17} />
                        </div>
                        <span className="text-base font-semibold tracking-tight">Admin</span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-950 lg:hidden"
                        aria-label="Close menu"
                    >
                        <X size={18} />
                    </button>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
                    <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-zinc-400">Menu</p>
                    {tabs.map(({ key, label, icon: Icon }) => {
                        const active = activeTab === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => onTabChange(key)}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                                    active
                                        ? "bg-zinc-100 font-medium text-zinc-950"
                                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                                }`}
                            >
                                <Icon size={17} />
                                <span className="flex-1 text-left">{label}</span>
                                {counts[key] !== undefined && (
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                                            active ? "bg-white text-zinc-600" : "bg-zinc-100 text-zinc-500"
                                        }`}
                                    >
                                        {counts[key]}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                <div className="border-t border-zinc-200 p-3">
                    <Link
                        to="/"
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
                    >
                        <ArrowLeft size={17} />
                        Back to store
                    </Link>
                </div>
            </aside>
        </>
    );
}
