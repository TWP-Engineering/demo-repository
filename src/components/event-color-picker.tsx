"use client";

// Falls back to this when nothing's been chosen yet, purely as the native
// color wheel's starting point - it isn't committed until the user actually
// picks something.
const DEFAULT_COLOR = "#3b82f6";

export function EventColorPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label
      title={value ? "Change color" : "Choose a color"}
      className="bg-chart-1 relative inline-block size-8 cursor-pointer overflow-hidden rounded-full border"
      style={value ? { backgroundColor: value } : undefined}
    >
      <input
        type="color"
        value={value || DEFAULT_COLOR}
        onChange={(e) => onChange(e.target.value)}
        className="absolute -top-1 -left-1 size-10 cursor-pointer"
      />
    </label>
  );
}
