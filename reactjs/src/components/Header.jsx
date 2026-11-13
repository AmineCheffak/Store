import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, Divider, ListItemIcon, Menu, MenuItem } from "@mui/material";
import {
    Check,
    ChevronRight,
    LogOut,
    Package,
    Plus,
    Search,
    Settings,
    ShoppingCart,
    User,
    X,
} from "lucide-react";
import { useIsAdmin } from "@/utils/auth";
import useAuth from "@/hooks/useAuth";

export default function Header({
    token,
    client,
    orderCount = 0,
    searchTerm = "",
    onSearchTermChange,
    onSearch,
}) {
    const navigate = useNavigate();
    const { accounts, switchAccount, logout } = useAuth();
    const [searchOpen, setSearchOpen] = useState(false);
    const [accountAnchorEl, setAccountAnchorEl] = useState(null);

    const isAuthenticated = Boolean(token);
    const accountMenuOpen = Boolean(accountAnchorEl);
    const { isAdmin } = useIsAdmin(isAuthenticated ? token : null);

    const goTo = (path) => {
        setSearchOpen(false);
        navigate(path);
    };

    const handleSearch = (event) => {
        event.preventDefault();
        onSearch?.(searchTerm.trim());
    };

    const handleLogout = () => {
        setAccountAnchorEl(null);
        logout();
        navigate("/");
    };

    const closeAccountMenu = () => {
        setAccountAnchorEl(null);
    };

    const menuItemSx = {
        minHeight: 40,
        borderRadius: "8px",
        px: 1.25,
        fontSize: "0.875rem",
        "&:hover": { backgroundColor: "#f4f4f5" },
        "& .MuiListItemIcon-root": { minWidth: 34, color: "#71717a" },
    };

    return (
        <header className="fixed left-0 top-0 z-50 h-20 w-full border-b border-zinc-200 bg-white/95 text-zinc-950 backdrop-blur-xl">
            <div className="mx-auto flex h-20 max-w-[1600px] items-center justify-between px-4 sm:px-6">
                <button
                    type="button"
                    onClick={() => goTo("/")}
                    className="rounded-md text-2xl font-extrabold tracking-tight transition-colors hover:text-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 sm:text-3xl"
                >
                    Amazon<span className="text-[#febd69]">.</span>
                </button>

                <form
                    onSubmit={handleSearch}
                    className="mx-6 hidden h-10 max-w-xl flex-1 overflow-hidden rounded-lg border border-zinc-200 bg-white transition focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-zinc-200 md:flex"
                >
                    <input
                        type="search"
                        placeholder="Search products..."
                        value={searchTerm}
                        onChange={(event) => onSearchTermChange?.(event.target.value)}
                        className="h-full w-full min-w-0 bg-transparent px-4 text-sm text-zinc-950 outline-none placeholder:text-zinc-400"
                    />
                    <button
                        type="submit"
                        aria-label="Search products"
                        className="flex w-12 shrink-0 items-center justify-center border-l border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
                    >
                        <Search size={18} />
                    </button>
                </form>

                <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                        type="button"
                        className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 md:hidden ${
                            searchOpen
                                ? "border-zinc-300 bg-zinc-100 text-zinc-950"
                                : "border-transparent text-zinc-600 hover:border-zinc-200 hover:bg-zinc-100 hover:text-zinc-950"
                        }`}
                        aria-label={searchOpen ? "Close search" : "Open search"}
                        aria-expanded={searchOpen}
                        title="Search"
                        onClick={() => setSearchOpen((prev) => !prev)}
                    >
                        {searchOpen ? <X size={19} /> : <Search size={19} />}
                    </button>

                    <button
                        type="button"
                        onClick={() => goTo("/Carts")}
                        aria-label={`Shopping cart, ${orderCount} items`}
                        title="Shopping Cart"
                        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-transparent text-zinc-600 transition-colors hover:border-zinc-200 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
                    >
                        <ShoppingCart size={19} />
                        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#febd69] px-1 text-[10px] font-bold text-zinc-950 ring-2 ring-white">
                            {orderCount}
                        </span>
                    </button>

                    {isAuthenticated ? (
                        <button
                            type="button"
                            onClick={(event) => setAccountAnchorEl(event.currentTarget)}
                            className="relative ml-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2"
                            aria-label="Open account menu"
                            aria-expanded={accountMenuOpen}
                            title={client?.username || "Account"}
                        >
                            <Avatar
                                sx={{
                                    width: 36,
                                    height: 36,
                                    bgcolor: "#f4f4f5",
                                    color: "#27272a",
                                    fontSize: "0.875rem",
                                    fontWeight: 700,
                                }}
                            >
                                {client?.avatar ? (
                                    <img
                                        src={client.avatar}
                                        alt={client?.username || "Avatar"}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    (
                                        client?.username?.charAt(0) ||
                                        client?.name?.charAt(0) ||
                                        "U"
                                    ).toUpperCase()
                                )}
                            </Avatar>
                            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => goTo("/login")}
                            className="ml-1 inline-flex h-9 items-center justify-center rounded-md bg-zinc-950 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2"
                        >
                            Login
                        </button>
                    )}
                </div>
            </div>

            <div
                className={`absolute left-0 top-full w-full border-b border-zinc-200 bg-white transition-all duration-300 ease-in-out md:hidden ${
                    searchOpen
                        ? "grid grid-rows-[1fr] opacity-100"
                        : "grid grid-rows-[0fr] border-b-transparent opacity-0"
                }`}
            >
                <div className="overflow-hidden">
                    <div className="px-4 py-4 sm:px-6">
                        <form
                            onSubmit={handleSearch}
                            className="mx-auto flex max-w-2xl overflow-hidden rounded-lg border border-zinc-200 bg-white transition focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-zinc-200"
                        >
                            <input
                                type="search"
                                placeholder="Search products..."
                                value={searchTerm}
                                onChange={(event) => onSearchTermChange?.(event.target.value)}
                                className="h-11 w-full min-w-0 bg-transparent px-4 text-sm text-zinc-950 outline-none placeholder:text-zinc-400"
                            />
                            <button
                                type="submit"
                                aria-label="Search products"
                                className="flex w-12 shrink-0 items-center justify-center border-l border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
                            >
                                <Search size={18} />
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            <Menu
                anchorEl={accountAnchorEl}
                open={accountMenuOpen}
                onClose={closeAccountMenu}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                slotProps={{
                    paper: {
                        sx: {
                            mt: 1,
                            minWidth: 210,
                            p: 0.75,
                            border: "1px solid #e4e4e7",
                            borderRadius: "12px",
                            boxShadow: "0 12px 32px rgb(0 0 0 / 0.12)",
                        },
                    },
                }}
            >
                <MenuItem
                    sx={menuItemSx}
                    onClick={() => {
                        closeAccountMenu();
                        navigate("/profile");
                    }}
                >
                    <ListItemIcon><User size={17} /></ListItemIcon>
                    Profile
                    <ChevronRight className="ml-auto text-zinc-400" size={15} />
                </MenuItem>
                <MenuItem
                    sx={menuItemSx}
                    onClick={() => {
                        closeAccountMenu();
                        navigate("/HistoryOrder");
                    }}
                >
                    <ListItemIcon><Package size={17} /></ListItemIcon>
                    History Orders
                    <ChevronRight className="ml-auto text-zinc-400" size={15} />
                </MenuItem>
                {isAdmin && (
                    <MenuItem
                        sx={menuItemSx}
                        onClick={() => {
                            closeAccountMenu();
                            navigate("/admin");
                        }}
                    >
                        <ListItemIcon><Settings size={17} /></ListItemIcon>
                        Admin
                        <ChevronRight className="ml-auto text-zinc-400" size={15} />
                    </MenuItem>
                )}
                {accounts.length > 1 && (
                    <>
                        <Divider sx={{ my: 0.75, borderColor: "#e4e4e7" }} />
                        {accounts.map((account) => (
                            <MenuItem
                                key={account.id}
                                sx={menuItemSx}
                                selected={account.token === token}
                                onClick={() => {
                                    closeAccountMenu();
                                    if (account.token !== token) {
                                        switchAccount(account.id);
                                    }
                                }}
                            >
                                <ListItemIcon>
                                    {account.token === token ? <Check size={17} /> : <User size={17} />}
                                </ListItemIcon>
                                <span className="max-w-36 truncate">{account.label}</span>
                                {account.token === token && (
                                    <span className="ml-auto text-[11px] text-zinc-400">Current</span>
                                )}
                            </MenuItem>
                        ))}
                    </>
                )}
                <MenuItem
                    sx={menuItemSx}
                    onClick={() => {
                        closeAccountMenu();
                        navigate("/Login");
                    }}
                >
                    <ListItemIcon><Plus size={17} /></ListItemIcon>
                    Add another account
                </MenuItem>
                <Divider sx={{ my: 0.75, borderColor: "#e4e4e7" }} />
                <MenuItem
                    sx={{
                        ...menuItemSx,
                        color: "#dc2626",
                        "& .MuiListItemIcon-root": { minWidth: 34, color: "#dc2626" },
                        "&:hover": { backgroundColor: "#fef2f2" },
                    }}
                    onClick={handleLogout}
                >
                    <ListItemIcon><LogOut size={17} /></ListItemIcon>
                    Logout
                </MenuItem>
            </Menu>
        </header>
    );
}
