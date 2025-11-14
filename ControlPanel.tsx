
import type React from 'react';

interface ControlPanelProps {
    title: string;
    children: React.ReactNode;
    className?: string;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ title, children, className = '' }) => {
    return (
        <div className={`bg-gray-800 border border-gray-700 p-4 rounded-lg shadow-lg ${className}`}>
            <h2 className="text-lg font-bold text-white mb-4">{title}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {children}
            </div>
        </div>
    );
};

export default ControlPanel;
