"use client";
import React from "react";

interface InputFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

const InputField: React.FC<InputFieldProps> = ({ label, value, onChange, placeholder }) => {
  const id = label.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  return (
    <div className="flex flex-col mb-2">
      <label htmlFor={id} className="mb-1 font-semibold text-sm text-slate-800">{label}</label>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          placeholder={placeholder}
          className="input-polished w-full"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
    </div>
  );
};

export default InputField;
