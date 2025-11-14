
import type React from 'react';

interface InputGroupProps {
    label: string;
    id: string;
    value: string | number;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
    type?: string;
    min?: number;
    max?: number;
    step?: number;
    className?: string;
    labelAddon?: React.ReactNode;
}

const InputGroup: React.FC<InputGroupProps> = ({ label, id, value, onChange, onBlur, type = "number", min, max, step, className = '', labelAddon }) => {
    return (
        <div className={`flex flex-col space-y-1 ${className}`}>
            <label htmlFor={id} className="text-sm font-medium text-gray-300 flex items-center">
                {label} {labelAddon}
            </label>
            <input
                id={id}
                type={type}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                min={min}
                max={max}
                step={step}
                className="p-2 border border-gray-600 bg-gray-700 text-white rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
        </div>
    );
};

export default InputGroup;
