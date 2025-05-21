import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import NavBar from "../../components/NavBar";
import Sidebar from "../../components/SideBar";

const Layout = ({ userId }) => {
  const isNonMobile = window.matchMedia("(min-width: 600px)").matches;
  const [isSidebarOpen, setIsSidebarOpen] = useState(isNonMobile);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userId) return;
    const fetchUserData = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/users/${userId}`);
        if (!response.ok) {
          throw new Error("Failed to fetch user data");
        }
        const userData = await response.json();
        setData(userData);
      } catch (err) {
        setError(err.message);
        console.error("Error fetching user data:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, [userId]);

  return (
    <div className="flex h-screen w-full bg-gray-100">


      {/* Sidebar - fixed position */}
      <Sidebar
        user={data || {}}
        isNonMobile={isNonMobile}
        drawerWidth="250px"
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      {/* Main Content - dynamic width */}
      <div
        className={`flex flex-col flex-1 h-full transition-all bg-gray-100 duration-300 ${
          isSidebarOpen && isNonMobile ? "ml-[250px]" : "ml-0"
        }`}
      >
      <div  className="p-2 px-3">
        <NavBar />
        </div>
        {/* Content Area - fills remaining space */}
        <div className="flex-1 overflow-auto p-4 md:p-10">
          {isLoading ? <p>Loading...</p> : <Outlet />}
        </div>
      </div>
    </div>
  );
};

export default Layout;