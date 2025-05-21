import React from 'react';
import { FaSearch, FaBell } from 'react-icons/fa';

const NavBar = ({ onSearchChange }) => {
  return (
    <header className="bg-white dark:bg-gray-200 shadow mt-2 rounded px-4 p-2">
      <div className="flex items-center justify-between px-4">
        {/* Long Search Bar */}
        <div className="flex-1 max-w-4xl mx-auto">
          <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded px-4 py-2">
            <FaSearch className="text-gray-500 dark:text-gray-300 mr-2" />
            <input
              type="text"
              placeholder="Search by name or alphabet..."
              onChange={(e) => onSearchChange(e.target.value)}
              className="bg-transparent outline-none text-sm text-gray-700 dark:text-gray-200 w-full"
            />
          </div>
        </div>

        {/* Notification Icon */}
        <div className="ml-4">
          <button className="relative text-gray-700 dark:text-gray-700">
            <FaBell size={20} />
            {/* Optional notification dot */}
            <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-500"></span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default NavBar;
