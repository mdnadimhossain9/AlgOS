import { AlertTriangle } from 'lucide-react';

export function ValidationBanner({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <div className="validation-banner" role="alert">
      <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
      <div>
        <strong>Input validation error:</strong>
        <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
          {errors.map((err, i) => (
            <li key={i}>{err}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
