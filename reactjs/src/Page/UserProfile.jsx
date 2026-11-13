import { useEffect, useMemo, useState } from "react";
import {
  Edit2,
  LogOut,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import Header from "@/components/Header";
import Footer from "../section/Footer";
import { Avatar } from "@mui/material";
import { deepOrange } from "@mui/material/colors";
import api, { getApiErrorMessage } from "../utils/api";
import useAuth from "@/hooks/useAuth";
import useApiCache from "@/hooks/useApiCache";


const UserProfile = () => {
  const navigate = useNavigate();
  const { token, logout } = useAuth();
  const { invalidate } = useApiCache();
  function deconnect() {
    logout();
    navigate("/Login");
  }

  const [client, setClient] = useState(null);
  const isDarkMode = true;
  const [activeTab, setActiveTab] = useState("profile");
  const [count, setCount] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const mockUserData = {
    fullName: "John Anderson",
    email: "john.anderson@example.com",
    phone: "+1 (555) 123-4567",
    username: "john.inventory",
    role: "Inventory Manager",
    createdAt: "2023-01-15",
    lastLogin: "2024-01-20",
    totalItems: 1234,
    recentInteractions: [
      { id: 1, action: "Updated Stock", item: "Laptop Dell XPS", date: "2024-01-19" },
      { id: 2, action: "Approved Shipment", item: "Office Supplies", date: "2024-01-18" },
    ],
    assignedEquipment: [
      { id: 1, name: "Company Laptop", status: "Active" },
      { id: 2, name: "Access Card", status: "Active" },
    ]
  };

  useEffect(() => {
    if (!token) {
      navigate("/Login");
      return;
    }

    try {
      const decodedToken = jwtDecode(token);
      const userId = decodedToken.userId || decodedToken.id || decodedToken.sub;
      localStorage.setItem("userId", String(userId));

      const getUser = async () => {
        try {
          const response = await fetch(`/api/auth/v1/${userId}`, {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          });

          if (!response.ok) {
            throw new Error("Failed to fetch user");
          }

          const data = await response.json();
          const fetchedClient = data?.data || data?.user || data;
          setClient(fetchedClient);
        } catch (error) {
          console.error(error);
        }
      };

      const getCount = async () => {
        try {
          const response = await fetch(`/api/carts/v1/${userId}/count`, {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          });

          if (!response.ok) {
            throw new Error("Failed to fetch cart count");
          }

          const count = await response.json();
          setCount(count);
          // Do something with the cart count, e.g., update state
        } catch (error) {
          console.error(error);
        }
      };
      void (async () => {
        await getCount();
        await getUser();
      })();
    } catch (error) {
      console.error("Invalid token:", error);
      logout();
      navigate("/");
    }
  }, [logout, navigate, token]);

  const orders = useMemo(() => {
    try {
      const savedOrders = JSON.parse(localStorage.getItem("shoppingOrders") || "[]");
      return Array.isArray(savedOrders) ? savedOrders : [];
    } catch {
      return [];
    }
  }, []);

  const currentUser = client || mockUserData;

  const startEditing = () => {
    if (!client) {
      return;
    }
    setEditForm({
      firstName: client.firstName || "",
      lastName: client.lastName || "",
      email: client.email || client.Email || "",
      age: client.age ?? "",
      address: client.address || client.addras || "",
      avatar: client.avatar || client.Avatar || "",
      phone: client.phone || "",
      dateCreate: client.dateCreate || client.DateCreate || null,
    });
    setEditError("");
    setEditSuccess("");
    setIsEditing(true);
  };

  const handleProfileUpdate = async (event) => {
    event.preventDefault();
    if (!client?.id || !editForm) {
      setEditError("Could not identify your account. Please sign in again.");
      return;
    }

    setIsSaving(true);
    setEditError("");
    setEditSuccess("");
    try {
      const response = await api.put(`/auth/v1/${client.id}`, {
        ...editForm,
        age: Number(editForm.age),
        address: editForm.address.trim() || null,
        avatar: editForm.avatar.trim() || null,
        phone: editForm.phone.trim() || null,
      });
      if (!response.data?.data) {
        throw new Error("The server returned an invalid profile.");
      }
      setClient(response.data.data);
      invalidate(`profile:${client.id}`);
      setIsEditing(false);
      setEditSuccess("Your profile was updated.");
    } catch (error) {
      setEditError(getApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const ProfileSection = ({ title, children }) => (
    <section className="mb-6 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-semibold text-zinc-950">{title}</h2>
      {children}
    </section>
  );

  const NavigationTabs = () => (
    <div className="mb-6 flex gap-2 border-b border-zinc-200">
      <button
        onClick={() => setActiveTab("profile")}
        className={`px-5 py-3 -mb-px text-sm font-medium transition ${activeTab === "profile" ? "border-b-2 border-zinc-950 text-zinc-950" : "text-zinc-500 hover:text-zinc-950"}`}
      >
        <div className="flex items-center gap-2">
          <UserRound size={16} />
          <span>Profile</span>
        </div>
      </button>
    </div>
  );

  return (
    <>
      <Header token={token} client={client} orderCount={orders.length} />
      <main className={`min-h-screen bg-zinc-50 pt-24 ${isDarkMode ? "dark" : ""}`}>
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">

          <NavigationTabs />

          {activeTab === "profile" ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <aside className="lg:col-span-1">
                <ProfileSection title="Personal Information">
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <Avatar
                        sx={{
                        width:150,
                        height: 150,
                        bgcolor: deepOrange[500],
                          }}
                      >
                        {currentUser?.avatar ? (
                          <img
                            src={currentUser?.avatar}
                            alt={currentUser?.username || "Avatar"}
                            className="h-full w-full rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-7xl font-bold text-white">
                            {currentUser?.username?.charAt(0)?.toUpperCase() || currentUser?.name?.charAt(0)?.toUpperCase() || "U"}
                          </span>
                        )}
                      </Avatar>
                    </div>
                    <h3 className="mt-4 text-lg lowercase font-base text-zinc-950">
                      {currentUser?.username
                        ? `@${currentUser.username}`
                        : currentUser?.name || "User"
                      }
                    </h3>
                    <p className="text-sm font-medium text-zinc-500">{currentUser?.role || "Customer"}</p>
                  </div>

                  <div className="mt-6 space-y-4">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Email</div>
                      <p className="mt-1 text-sm font-base lowercase text-gray-800">{currentUser?.email || "-"}</p>
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Phone</div>
                      <p className="mt-1 text-sm font-base lowercase text-gray-800">{currentUser?.phone || "-"}</p>
                    </div>
                  </div>
                </ProfileSection>

                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={startEditing}
                    disabled={!client}
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-3 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Edit2 size={15} /> Edit Profile
                  </button>
                  {editSuccess && <p role="status" className="text-center text-sm text-green-700">{editSuccess}</p>}
                  <button 
                    onClick={deconnect}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950"
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              </aside>

              {isEditing && editForm && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
                  <section
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="edit-profile-title"
                    className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-xl"
                  >
                    <h2 id="edit-profile-title" className="mb-5 text-xl font-semibold text-zinc-950">
                      Edit your profile
                    </h2>
                    {editError && (
                      <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
                        {editError}
                      </p>
                    )}
                    <form onSubmit={handleProfileUpdate} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="text-sm font-medium text-gray-700">
                          First name
                          <input
                            required
                            value={editForm.firstName}
                            onChange={(event) => setEditForm({ ...editForm, firstName: event.target.value })}
                            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                          />
                        </div>
                        <div className="text-sm font-medium text-gray-700">
                          Last name
                          <input
                            required
                            value={editForm.lastName}
                            onChange={(event) => setEditForm({ ...editForm, lastName: event.target.value })}
                            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                          />
                        </div>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="text-sm font-medium text-gray-700">
                          Email
                          <input
                            type="email"
                            value={editForm.email}
                            onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
                            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                          />
                        </label>
                        <label className="text-sm font-medium text-gray-700">
                          Age
                          <input
                            required
                            type="number"
                            min="13"
                            max="120"
                            value={editForm.age}
                            onChange={(event) => setEditForm({ ...editForm, age: event.target.value })}
                            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                          />
                        </label>
                      </div>
                      <label className="block text-sm font-medium text-gray-700">
                        Address
                        <input
                          minLength={3}
                          maxLength={255}
                          value={editForm.address}
                          onChange={(event) => setEditForm({ ...editForm, address: event.target.value })}
                          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                        />
                      </label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="text-sm font-medium text-gray-700">
                          Phone
                          <input
                            type="tel"
                            pattern="[+]?[0-9]{9,15}"
                            value={editForm.phone}
                            onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })}
                            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                          />
                        </label>
                        <label className="text-sm font-medium text-gray-700">
                          Avatar URL
                          <input
                            type="url"
                            maxLength={500}
                            value={editForm.avatar}
                            onChange={(event) => setEditForm({ ...editForm, avatar: event.target.value })}
                            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                          />
                        </label>
                      </div>
                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setIsEditing(false)}
                          className="rounded-md border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
                        >
                          {isSaving ? "Saving…" : "Save changes"}
                        </button>
                      </div>
                    </form>
                  </section>
                </div>
              )}

              <div className="lg:col-span-2">
                <ProfileSection title="Account Details">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Username</div>
                      <p className="mt-1 font-base text-gray-900 lowercase text-base">
                        {currentUser?.username ? `@${currentUser.username}` : "-"}
                      </p>
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Account Created</div>
                      <p className="mt-1 text-sm font-base text-gray-900">
                        {currentUser?.dateCreate
                          ? new Date(currentUser.dateCreate).toLocaleDateString("en-GB").replaceAll("/", "-")
                          : "-"}
                      </p>
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Last Login</div>
                      <p className="mt-1 text-sm font-base text-gray-900">{localStorage.getItem("datelogin") || "-"}</p>
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Total Items Managed</div>
                      <p className="mt-1 text-sm font-base text-gray-900">{count.data}</p>
                    </div>
                  </div>
                </ProfileSection>

                <ProfileSection title="Recent Inventory Interactions">
                  <div className="space-y-4">
                    {(currentUser?.recentInteractions || mockUserData.recentInteractions).map((interaction) => (
                      <div
                        key={interaction.id}
                        className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 p-4"
                      >
                        <div>
                          <h4 className="font-medium text-zinc-950">{interaction.action}</h4>
                          <p className="text-sm text-gray-500">{interaction.item}</p>
                        </div>
                        <span className="text-xs font-bold text-gray-500">{interaction.date}</span>
                      </div>
                    ))}
                  </div>
                </ProfileSection>

              
              </div>
            </div>
          ) : (
            <section className="rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
              <div className="mb-6 flex items-center gap-3">
                <ShieldCheck className="h-7 w-7 text-zinc-700" />
                <h2 className="text-2xl font-semibold text-zinc-950">Account Settings</h2>
              </div>
              <div className="space-y-6">
                <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                  <div>
                    <h3 className="font-medium text-zinc-950">Two-Factor Authentication</h3>
                    <p className="text-sm text-gray-600">Add an extra layer of security to your account</p>
                  </div>
                  <div className="relative inline-flex cursor-pointer items-center">
                    <input type="checkbox" className="peer sr-only" />
                    <div className="h-6 w-11 rounded-full bg-gray-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all peer-checked:bg-zinc-950 peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                  <div>
                    <h3 className="font-medium text-zinc-950">Email Notifications</h3>
                    <p className="text-sm text-gray-600">Receive email updates about your inventory</p>
                  </div>
                  <div className="relative inline-flex cursor-pointer items-center">
                    <input type="checkbox" className="peer sr-only" checked />
                    <div className="h-6 w-11 rounded-full bg-gray-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all peer-checked:bg-zinc-950 peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default UserProfile;