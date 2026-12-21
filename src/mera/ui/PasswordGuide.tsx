export default function PasswordGuide({ value }: { value: string }) {
  if (!value) return null;
  const remaining = Math.max(0, 12 - value.length);
  const score = remaining ? 1 : value.length < 16 ? 2 : 3;
  return (
    <div className="mera-strength" role="status">
      <meter min={0} max={3} value={score} aria-label="Password length" />
      {remaining
        ? `Add at least ${remaining} more ${remaining === 1 ? "character" : "characters"}.`
        : score === 2
          ? "Minimum length met. A longer passphrase is better."
          : "Good length. Use a unique passphrase."}
    </div>
  );
}
