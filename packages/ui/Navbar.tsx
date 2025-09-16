import React from 'react';
import './themes/theme.css';

export interface NavbarProps {
  logo: React.ReactNode;
  menuItems: Array<{
    label: string;
    href: string;
    icon?: React.ReactNode;
  }>;
  userMenu?: React.ReactNode;
  className?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  logo,
  menuItems,
  userMenu,
  className = ''
}) => {
  return (
    <nav className={`navbar ${className}`}>
      <div className="navbar-brand">{logo}</div>
      
      <ul className="navbar-menu">
        {menuItems.map((item, index) => (
          <li key={index} className="navbar-item">
            <a href={item.href} className="navbar-link">
              {item.icon && <span className="navbar-icon">{item.icon}</span>}
              {item.label}
            </a>
          </li>
        ))}
      </ul>
      
      {userMenu && <div className="navbar-user">{userMenu}</div>}
    </nav>
  );
};