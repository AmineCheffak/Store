import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./Page/Login";
import SignUp from "./Page/SignUp";
import Home from "./Page/Home";
import Description from "./Page/Description/Description";
import Carts from "./Page/Carts";
import UserProfile from "./Page/UserProfile";
import HistoryOrder from "./Page/HistoryOrder";
import Admin from "./Page/admin";
import AdminRoute from "@/components/AdminRoute";
import HeroSectionDemo from "./Page/HeroSectionDemo";
import CompleteProfile from "./Page/CompleteProfile";
import { ApiCacheProvider } from "@/context/ApiCacheContext";
import AuthProvider from "@/context/AuthProvider";
import useAuth from "@/hooks/useAuth";
import ProfileCompletionGate from "@/components/ProfileCompletionGate";

function AppRoutes() {
  const { token } = useAuth();

  return (
    <ApiCacheProvider key={token || "anonymous"}>
      <ProfileCompletionGate>
        <Routes>
          <Route path="/Login" element={<Login />} />
          <Route path="/SignUp" element={<SignUp />} />
          <Route path="/complete-profile" element={<CompleteProfile />} />
          <Route path="/" element={<Home />} />
          <Route path="/Description/:id" element={<Description />} />
          <Route path="/Carts" element={<Carts />} />
          <Route path="/HistoryOrder" element={<HistoryOrder />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
          <Route path="/hero-demo" element={<HeroSectionDemo />} />
        </Routes>
      </ProfileCompletionGate>
    </ApiCacheProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}