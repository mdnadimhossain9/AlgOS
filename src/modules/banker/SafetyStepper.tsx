import type { BankerStep, SafetyCheckResult } from '../../core/banker/types';

interface SafetyStepperProps {
  safety: SafetyCheckResult;
  currentStep: BankerStep;
  resourceNames: string[];
}

export function SafetyStepper({
  safety,
  currentStep,
  resourceNames,
}: SafetyStepperProps) {
  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Safety Check &amp; Safe Sequence</h2>
        <span className={`badge ${safety.isSafe ? 'badge-emerald' : 'badge-rose'}`}>
          {safety.isSafe ? 'SAFE STATE' : 'UNSAFE STATE'}
        </span>
      </div>

      {/* Work Vector Transition */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 16,
          alignItems: 'center',
          padding: '10px 12px',
          borderRadius: 8,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          marginBottom: 12,
        }}
      >
        <div className="mono" style={{ fontSize: 12.5 }}>
          <span style={{ color: 'var(--text-muted)' }}>Work Vector: </span>
          {currentStep.workAfter.map((val, j) => (
            <span
              key={resourceNames[j] ?? j}
              className="badge badge-accent"
              style={{ marginRight: 6 }}
            >
              {resourceNames[j] ?? `R${j}`}={val}
            </span>
          ))}
        </div>

        {currentStep.checkedProcessName && (
          <span
            className={`badge ${
              currentStep.passed ? 'badge-emerald' : 'badge-rose'
            }`}
          >
            Checked {currentStep.checkedProcessName}:{' '}
            {currentStep.passed ? 'Need <= Work (PASS)' : 'Need > Work (SKIP)'}
          </span>
        )}
      </div>

      {/* Safe Sequence Chain */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
          Safe Sequence Progress:
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {currentStep.safeSequenceSoFar.length === 0 ? (
            <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              [none yet]
            </span>
          ) : (
            currentStep.safeSequenceSoFar.map((pName, idx) => (
              <span key={`${pName}-${idx}`} className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {idx > 0 && <span style={{ color: 'var(--text-muted)' }}>→</span>}
                <span className="badge badge-emerald">{pName}</span>
              </span>
            ))
          )}
        </div>

        {!safety.isSafe && (
          <div
            className="os-note"
            style={{
              borderLeftColor: 'var(--rose)',
              color: 'var(--rose)',
              marginTop: 6,
            }}
          >
            <strong>Unsafe State Detected:</strong> Stuck processes unable to finish:{' '}
            <span className="mono">{safety.stuckProcesses.join(', ')}</span>.
          </div>
        )}
      </div>
    </div>
  );
}
