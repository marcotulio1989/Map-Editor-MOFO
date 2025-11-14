
import type React from 'react';

interface SliderGroupProps {
    label: string;
    id: string;
    value: number;
    displayValue: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onMouseUp?: () => void;
    min: number;
    max: number;
    step: number;
    className?: string;
}

const SliderGroup: React.FC<SliderGroupProps> = ({ label, id, value, displayValue, onChange, onMouseUp, min, max, step, className = '' }) => {
    return (
        <div className={`flex flex-col space-y-1 ${className}`}>
            <label htmlFor={id} className="text-sm font-medium text-gray-300">
                {label} (<span className="font-mono text-blue-400">{displayValue}</span>)
            </label>
            <input
                id={id}
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={onChange}
                onMouseUp={onMouseUp}
                onTouchEnd={onMouseUp}
                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
        </div>
    );
};

export default SliderGroup;