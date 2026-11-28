"use client";

import { useRef, useState } from "react";

const days = ["Mon 16", "Tue 17", "Wed 18", "Thu 19", "Fri 20", "Sat 21", "Sun 22"];
const rows = [
  { brand: "Field & Fern", process: "Customer support", coverage: ["1/1", "1/1", "1/1", "1/1", "1/1", "1/1", "0/1"] },
  { brand: "Field & Fern", process: "Returns", coverage: ["1/1", "1/1", "1/1", "1/1", "1/1", "Closed", "Closed"] },
  { brand: "Juniper Goods", process: "Customer support", coverage: ["2/2", "2/2", "2/2", "2/2", "2/2", "2/2", "2/2"] },
];

export function RosterPreview() {
  const [showGaps, setShowGaps] = useState(false);
  const gapTab = useRef<HTMLButtonElement>(null);

  function openGap() {
    setShowGaps(true);
    gapTab.current?.focus({ preventScroll: true });
  }

  return (
    <section className="preview" aria-labelledby="preview-title">
      <header className="preview-header">
        <p className="label">Sample data · November 2026</p>
        <h3 id="preview-title">Staffing coverage</h3>
      </header>
      <div className="switcher" role="group" aria-label="Roster view">
        <button aria-pressed={!showGaps} onClick={() => setShowGaps(false)}>Monthly roster</button>
        <button ref={gapTab} aria-pressed={showGaps} onClick={() => setShowGaps(true)}>Coverage gaps</button>
      </div>
      {!showGaps && (
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Roster excerpt, November 16 to 22">
          <table>
            <caption>Nov 16–22 · Staffed / required</caption>
            <thead>
              <tr>
                <th scope="col">Brand / process</th>
                {days.map((day) => <th scope="col" key={day}>{day}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ brand, process, coverage }) => (
                <tr key={brand + process}>
                  <th scope="row">{brand}<small>{process}</small></th>
                  {coverage.map((status, index) => (
                    <td key={days[index]}>
                      {status === "0/1" ? (
                        <button className="gap-cell" aria-label="View Sunday coverage gap, zero of one staffed" onClick={openGap}>0/1</button>
                      ) : (
                        <span className={status === "Closed" ? "coverage-closed" : "coverage-count"}>{status}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="conflict" aria-live="polite">
        <div className="conflict-heading"><strong>Coverage gap</strong><span>0 of 1 staffed</span></div>
        <p>Sun, Nov 22 · Field & Fern Customer Support</p>
        {showGaps && <p>The assigned employee is unavailable and no eligible backup is assigned. Review available team members before finalizing the roster.</p>}
      </div>
    </section>
  );
}


