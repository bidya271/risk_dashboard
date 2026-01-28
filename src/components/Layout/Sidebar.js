import React from 'react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';

const Icon = ({ name, isCollapsed }) => (
  <span className="sidebar-icon" title={isCollapsed ? name : ''}>
    {isCollapsed ? name.substring(0, 1) : name.substring(0, 1)}
  </span>
);

const ToggleIcon = ({ isCollapsed }) => (
  <span className="toggle-icon">{isCollapsed ? '»' : '«'}</span>
);

function Sidebar({ isCollapsed, toggleSidebar }) {
  return (
    <aside className={`app-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header-toggle">
        {!isCollapsed && <span className="sidebar-title">Navigation</span>}
         <button onClick={toggleSidebar} className="sidebar-toggle-button" title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}>
            <ToggleIcon isCollapsed={isCollapsed} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {/* Payments Section */}
        <div className="sidebar-section">
          {!isCollapsed && <h3 className="sidebar-section-title">PAYMENTS</h3>}
          <ul className="sidebar-menu">
            <li>
              <NavLink to="/dashboard" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Dashboard" : ""}>
                <Icon name="Dashboard" isCollapsed={isCollapsed} /> {!isCollapsed && "Dashboard"}
              </NavLink>
            </li>
            <li>
              <NavLink to="/case-management" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Case Management" : ""}>
                <Icon name="Cases" isCollapsed={isCollapsed} /> {!isCollapsed && "Case Management"}
              </NavLink>
            </li>
            <li>
              <NavLink to="/payments/merchant-actions" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Merchant Actions" : ""}>
                <Icon name="Actions" isCollapsed={isCollapsed} /> {!isCollapsed && "Merchant Actions"}
              </NavLink>
            </li>
            <li>
              <NavLink to="/payments/transactions" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Transaction Lookup" : ""}>
                <Icon name="Transactions" isCollapsed={isCollapsed} /> {!isCollapsed && "Transaction Lookup"}
              </NavLink>
            </li>
            <li>
              <NavLink to="/payments/l2l3-analysis" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "L2/L3 Analysis" : ""}>
                <Icon name="L2L3" isCollapsed={isCollapsed} /> {!isCollapsed && "L2/L3 Analysis"}
              </NavLink>
            </li>
          </ul>
        </div>

        {/* Risk Section */}
        <div className="sidebar-section">
          {!isCollapsed && <h3 className="sidebar-section-title">RISK</h3>}
          <ul className="sidebar-menu">
            <li>
              <NavLink to="/risk/merchant-assessment" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}>
                <Icon name="Search" isCollapsed={isCollapsed} /> {!isCollapsed && "Merchant Assessment"}
              </NavLink>
            </li>
            <li>
              <NavLink to="/risk/vendor-assessment" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Vendor Assessments (TPRM)" : ""}>
                <Icon name="Vendor" isCollapsed={isCollapsed} /> {!isCollapsed && "Vendor Assessments"}
              </NavLink>
            </li>
            <li>
              <NavLink to="/risk/risk-register" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Risk Register" : ""}>
                <Icon name="Register" isCollapsed={isCollapsed} /> {!isCollapsed && "Risk Register"}
              </NavLink>
            </li>
            <li>
              <NavLink to="/risk/configuration" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Risk Configuration" : ""}>
                <Icon name="RConfig" isCollapsed={isCollapsed} /> {!isCollapsed && "Risk Configuration"}
              </NavLink>
            </li>
            <li>
              <NavLink to="/risk/audit-logs" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Global Audit Logs" : ""}>
                <Icon name="RAudit" isCollapsed={isCollapsed} /> {!isCollapsed && "Global Audit Logs"}
              </NavLink>
            </li>
          </ul>
        </div>

        {/* SYSTEM Section */}
        <div className="sidebar-section">
          {!isCollapsed && <h3 className="sidebar-section-title">SYSTEM</h3>}
          <ul className="sidebar-menu">
            <li>
              <NavLink to="/system/data-connections" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"} title={isCollapsed ? "Data Connections" : ""}>
                <Icon name="Connections" isCollapsed={isCollapsed} /> {!isCollapsed && "Data Connections"}
              </NavLink>
            </li>
          </ul>
        </div>
      </nav>
    </aside>
  );
}

export default Sidebar;