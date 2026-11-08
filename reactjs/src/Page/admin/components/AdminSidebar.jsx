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
            <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4 lg:hidden">
                <button
                    type="button"
                    onClick={onOpen}
                    className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
                    aria-label="Open menu"
                >
                    <Menu size={20} />
                </button>
                <span className="text-sm font-semibold text-[#131921]">Admin Dashboard</span>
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
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#131921] text-white transition-transform duration-300 lg:translate-x-0 ${
                    open ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#febd69] text-[#131921]">
                            <LayoutDashboard size={17} />
                        </div>
                        <span className="text-base font-semibold tracking-wide">Admin Panel</span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded p-1 text-white/60 hover:bg-white/10 lg:hidden"
                        aria-label="Close menu"
                    >
                        <X size={18} />
                    </button>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
                    <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-white/40">Menu</p>
                    {tabs.map(({ key, label, icon: Icon }) => {
                        const active = activeTab === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => onTabChange(key)}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                                    active
                                        ? "bg-[#febd69] font-medium text-[#131921]"
                                        : "text-white/70 hover:bg-white/10 hover:text-white"
                                }`}
                            >
                                <Icon size={17} />
                                <span className="flex-1 text-left">{label}</span>
                                {counts[key] !== undefined && (
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                                            active ? "bg-[#131921]/15" : "bg-white/10 text-white/60"
                                        }`}
                                    >
                                        {counts[key]}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                <div className="border-t border-white/10 p-3">
                    <Link
                        to="/"
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
                    >
                        <ArrowLeft size={17} />
                        Back to store
                    </Link>
                </div>
            </aside>
        </>
    );
}
