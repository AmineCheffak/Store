import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";

import {
    Avatar,
    Menu,
    MenuItem,
    ListItemIcon,
    Divider,
    IconButton,
    Tooltip,
} from "@mui/material";

import { deepOrange } from "@mui/material/colors";

import {
    Search,
    ShoppingCart,
    Menu as MenuIcon,
    X,
    User,
    Settings,
    LogOut,
    Package,
    Home,
    Store,
    ChevronRight,
} from "lucide-react";

import { useIsAdmin } from "../utils/auth";

export default function Header({
    token,
    client,
    orderCount = 0,
    searchTerm = "",
    onSearchTermChange,
    onSearch,
}) {
    const navigate = useNavigate();

    const [searchOpen, setSearchOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [accountAnchorEl, setAccountAnchorEl] = useState(null);
    const [loggedOutToken, setLoggedOutToken] = useState(null);

    const isAuthenticated = Boolean(token) && token !== loggedOutToken;
    const accountMenuOpen = Boolean(accountAnchorEl);

    const { isAdmin } = useIsAdmin(isAuthenticated ? token : null);

    const goTo = (path) => {
        setMenuOpen(false);
        setSearchOpen(false);
        navigate(path);
    };

    const handleSearch = (event) => {
        event.preventDefault();

        onSearch?.(searchTerm.trim());
    };

    const handleLogout = () => {
        setAccountAnchorEl(null);
        setLoggedOutToken(token);

        Cookies.remove("token");
        localStorage.removeItem("userId");

        navigate("/");
    };

    const closeAccountMenu = () => {
        setAccountAnchorEl(null);
    };

    const menuLink = (label, path, Icon) => (
        <button
            key={path}
            type="button"
            onClick={() => goTo(path)}
            className="group flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
        >
            <span className="flex items-center gap-3">
                <Icon size={19} className="text-gray-400 group-hover:text-[#febd69]" />
                {label}
            </span>

            <ChevronRight
                size={16}
                className="text-gray-600 transition group-hover:translate-x-1 group-hover:text-[#febd69]"
            />
        </button>
    );

    return (
        <header className="fixed left-0 top-0 z-50 w-full border-b border-white/10 bg-[#131921]/95 text-white shadow-lg backdrop-blur-xl">

            {/* Main Header */}
            <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between px-4 sm:px-6">

                {/* Left Side */}
                <div className="flex items-center gap-3">

                    {/* Logo */}
                    <button
                        type="button"
                        onClick={() => goTo("/")}
                        className="text-2xl font-extrabold tracking-tight transition hover:text-[#febd69] sm:text-3xl"
                    >
                        Amazon<span className="text-[#febd69]">.</span>
                    </button>

                </div>

                {/* Right Side */}
                <div className="flex items-center gap-2 sm:gap-3">

                    {/* Search Button */}
                    <Tooltip title="Search">
                        <button
                            type="button"
                            aria-label="Toggle search"
                            aria-expanded={searchOpen}
                            onClick={() => {
                                setSearchOpen((prev) => !prev);
                                setMenuOpen(false);
                            }}
                            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                                searchOpen
                                    ? "border-[#febd69] bg-[#febd69]/10 text-[#febd69]"
                                    : "border-white/10 text-white hover:border-white/30 hover:bg-white/10"
                            }`}
                        >
                            {searchOpen ? <X size={20} /> : <Search size={20} />}
                        </button>
                    </Tooltip>

                    {/* Cart */}
                    <Tooltip title="Shopping Cart">
                        <button
                            type="button"
                            onClick={() => goTo("/Carts")}
                            aria-label="Shopping cart"
                            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 transition hover:border-white/30 hover:bg-white/10"
                        >
                            <ShoppingCart size={20} />

                            <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#febd69] px-1 text-[10px] font-bold text-black">
                                {orderCount}
                            </span>
                        </button>
                    </Tooltip>

                    {/* User Avatar */}
                    {isAuthenticated && (
                        <Tooltip title={client?.username || "Account"}>
                            <button
                                type="button"
                                onClick={(event) =>
                                    setAccountAnchorEl(event.currentTarget)
                                }
                                className="relative rounded-full"
                                aria-label="Open account menu"
                                aria-expanded={accountMenuOpen}
                            >
                                <Avatar
                                    sx={{
                                        width: 38,
                                        height: 38,
                                        bgcolor: deepOrange[500],
                                        fontWeight: "bold",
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

                                {/* Online Indicator */}
                                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#131921] bg-green-400" />
                            </button>
                        </Tooltip>
                    )}

                    {/* Login */}
                    {!isAuthenticated && (
                        <button
                            type="button"
                            onClick={() => goTo("/login")}
                            className="rounded-xl bg-[#febd69] px-4 py-2 text-sm font-bold text-gray-900 transition hover:bg-[#f3a847]"
                        >
                            Login
                        </button>
                    )}
                </div>
            </div>

            {/* Search Panel */}
            <div
                className={`grid transition-all duration-300 ease-in-out ${
                    searchOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                }`}
            >
                <div className="overflow-hidden">
                    <div className="border-t border-white/10 bg-[#131921] px-4 py-4 sm:px-6">
                        <form
                            onSubmit={handleSearch}
                            className="mx-auto flex max-w-2xl overflow-hidden rounded-xl border border-white/10 bg-white focus-within:border-[#febd69] focus-within:ring-2 focus-within:ring-[#febd69]/20"
                        >
                            <input
                                type="search"
                                autoFocus={searchOpen}
                                placeholder="Search products..."
                                value={searchTerm}
                                onChange={(event) =>
                                    onSearchTermChange?.(event.target.value)
                                }
                                className="h-12 w-full min-w-0 bg-transparent px-4 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                            />

                            <button
                                type="submit"
                                className="flex w-14 shrink-0 items-center justify-center bg-[#febd69] text-gray-900 transition hover:bg-[#f3a847]"
                            >
                                <Search size={20} />
                            </button>
                        </form>
                    </div>
                </div>
            </div>

           
            {/* Account Dropdown */}
            <Menu
                anchorEl={accountAnchorEl}
                open={accountMenuOpen}
                onClose={closeAccountMenu}
                anchorOrigin={{
                    horizontal: "right",
                    vertical: "bottom",
                }}
                transformOrigin={{
                    horizontal: "right",
                    vertical: "top",
                }}
                slotProps={{
                    paper: {
                        sx: {
                            mt: 1.5,
                            minWidth: 200,
                            borderRadius: "14px",
                        },
                    },
                }}
            >
                <MenuItem
                    onClick={() => {
                        closeAccountMenu();
                        navigate("/profile");
                    }}
                >
                    <ListItemIcon>
                        <User size={18} />
                    </ListItemIcon>
                    Profile
                </MenuItem>

                <MenuItem
                    onClick={() => {
                        closeAccountMenu();
                        navigate("/HistoryOrder");
                    }}
                >
                    <ListItemIcon>
                        <Package size={18} />
                    </ListItemIcon>
                    History Orders
                </MenuItem>

                {isAdmin && (
                    <MenuItem
                        onClick={() => {
                            closeAccountMenu();
                            navigate("/admin");
                        }}
                    >
                        <ListItemIcon>
                            <Settings size={18} />
                        </ListItemIcon>
                        Admin
                    </MenuItem>
                )}

                <Divider />

                <MenuItem onClick={handleLogout} sx={{ color: "#dc2626" }}>
                    <ListItemIcon>
                        <LogOut size={18} color="#dc2626" />
                    </ListItemIcon>
                    Logout
                </MenuItem>
            </Menu>
        </header>
    );
}
