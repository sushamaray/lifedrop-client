"use client";

import {
  DISTRICT_NAMES,
  getUpazilaNames,
} from "@/lib/bangladesh-locations";

interface BaseSelectProps {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  preserveExistingValue?: boolean;
}

interface UpazilaSelectProps extends BaseSelectProps {
  district: string;
}

function getOptions(
  options: string[],
  currentValue: string,
  preserveExistingValue: boolean
): string[] {
  if (
    preserveExistingValue &&
    currentValue &&
    !options.includes(currentValue)
  ) {
    return [currentValue, ...options];
  }

  return options;
}

export function DistrictSelect({
  id,
  name,
  value,
  onChange,
  className = "",
  required = false,
  disabled = false,
  placeholder = "Select district",
  preserveExistingValue = false,
}: BaseSelectProps) {
  const options = getOptions(
    DISTRICT_NAMES,
    value,
    preserveExistingValue
  );

  return (
    <select
      id={id}
      name={name}
      value={value}
      onChange={(event) =>
        onChange(event.target.value)
      }
      required={required}
      disabled={disabled}
      className={`${className} disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <option value="">
        {placeholder}
      </option>

      {options.map((district) => (
        <option
          key={district}
          value={district}
        >
          {district}
        </option>
      ))}
    </select>
  );
}

export function UpazilaSelect({
  id,
  name,
  district,
  value,
  onChange,
  className = "",
  required = false,
  disabled = false,
  placeholder = "Select upazila",
  preserveExistingValue = false,
}: UpazilaSelectProps) {
  const options = getOptions(
    getUpazilaNames(district),
    value,
    preserveExistingValue
  );

  return (
    <select
      id={id}
      name={name}
      value={value}
      onChange={(event) =>
        onChange(event.target.value)
      }
      required={required}
      disabled={disabled || !district}
      className={`${className} disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <option value="">
        {!district
          ? "Select district first"
          : placeholder}
      </option>

      {options.map((upazila) => (
        <option
          key={upazila}
          value={upazila}
        >
          {upazila}
        </option>
      ))}
    </select>
  );
}