import { useEffect, useState } from 'react';
import { evaluateResourceRequest } from '../../core/banker/algorithms';
import type { BankerPreset, BankerState, ResourceRequestResult } from '../../core/banker/types';

interface ResourceRequestFormProps {
  state: BankerState;
  sampleRequests: BankerPreset['sampleRequests'];
  onApplyGrantedState: (nextState: BankerState) => void;
}

export function ResourceRequestForm({
  state,
  sampleRequests,
  onApplyGrantedState,
}: ResourceRequestFormProps) {
  const [procIndex, setProcIndex] = useState(0);
  const [reqVec, setReqVec] = useState<number[]>(() => state.resourceNames.map(() => 0));
  const [result, setResult] = useState<ResourceRequestResult | null>(null);

  useEffect(() => {
    setProcIndex((prev) => Math.min(prev, Math.max(0, state.processNames.length - 1)));
    setReqVec((prev) =>
      state.resourceNames.map((_, j) => (j < prev.length ? prev[j] : 0))
    );
    setResult(null);
  }, [state]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = evaluateResourceRequest(state, procIndex, reqVec);
      setResult(res);
    } catch (err) {
      setResult({
        granted: false,
        denialCode: 'EXCEEDS_NEED',
        processName: state.processNames[procIndex] ?? 'P0',
        request: reqVec,
        reason: err instanceof Error ? err.message : 'Invalid request vector.',
        safetyResult: null,
        nextState: null,
      });
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Resource Request Evaluator</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {sampleRequests.map((sample) => (
            <button
              key={sample.label}
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setProcIndex(sample.processIndex);
                setReqVec([...sample.request]);
                setResult(evaluateResourceRequest(state, sample.processIndex, sample.request));
              }}
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'end' }}
      >
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Requesting Process
          </span>
          <select
            className="select"
            value={procIndex}
            onChange={(e) => setProcIndex(Number(e.target.value))}
          >
            {state.processNames.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>

        {state.resourceNames.map((rName, j) => (
          <label key={rName} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Req {rName}
            </span>
            <input
              type="number"
              min={0}
              className="input input-compact"
              value={reqVec[j] ?? 0}
              onChange={(e) => {
                const next = [...reqVec];
                next[j] = Number(e.target.value);
                setReqVec(next);
              }}
            />
          </label>
        ))}

        <button type="submit" className="btn btn-primary">
          Evaluate Request
        </button>
      </form>

      {result && (
        <div
          style={{
            marginTop: 12,
            padding: 12,
            borderRadius: 8,
            background: result.granted ? 'var(--emerald-dim)' : 'var(--rose-dim)',
            border: `1px solid ${result.granted ? 'var(--emerald)' : 'var(--rose)'}`,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 13 }}>
            <strong
              className="mono"
              style={{ color: result.granted ? 'var(--emerald)' : 'var(--rose)', marginRight: 8 }}
            >
              {result.granted ? 'GRANTED' : `DENIED (${result.denialCode})`}
            </strong>
            <span>{result.reason}</span>
          </div>
          {result.granted && result.nextState && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onApplyGrantedState(result.nextState!)}
            >
              Apply Granted Allocation
            </button>
          )}
        </div>
      )}
    </div>
  );
}
