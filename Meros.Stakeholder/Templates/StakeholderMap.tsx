import * as React from 'react'
import { StakeholderDegreeOfAffectedness, StakeholderMessage } from '../Meros.Stakeholder';

export interface CellContext {
  influence: StakeholderDegreeOfAffectedness;
  affectedness: StakeholderDegreeOfAffectedness;
}

export function StakeholderMap(p: {
  isNegative: boolean,
  cellContent: (cc: CellContext) => React.ReactElement<any>;
}): React.JSX.Element {
  var influenceLevels = StakeholderDegreeOfAffectedness.values();
  var affectednessLevels = StakeholderDegreeOfAffectedness.values();

  return (
    <div >
      <table className="table">
        <tbody>
          <tr className="table-primary text-center">
            <th rowSpan={influenceLevels.length + 1} style={{ borderBottomWidth: "0px" }}>
              <div style={{ width: 0, whiteSpace: 'nowrap' }} >
                <div style={{ transform: `translate(15px, ${influenceLevels.length * 30}px) rotate(-90deg)` }}>
                  <span><strong>{StakeholderMessage.InfluenceLevel.niceToString()}</strong></span>
                </div>
              </div>
            </th>
          </tr>
          {
            influenceLevels.reverse().map((influence, i) => <tr key={i} >
              <th className="table-primary text-end" scope="row" style={{ borderWidth: "0px" }}>
                <small>{influence}</small>
              </th>
              {affectednessLevels.map((affectedness, j) => {
                var color = i < 3 && j < 3 ? "#fef445" : i >= 3 && j < 3 ? "#cee741" :
                  i < 3 && j >= 3 ? "#f24726" : i >= 3 && j >= 3 ? "#fac710" : "gray";
                return (
                  <td key={j} className="text-center" scope="col" style={{ backgroundColor: color, width:"14%", borderWidth: "1px", opacity: p.isNegative ? "0.5" : "1" }}>
                    {p.cellContent({
                      influence: influence,
                      affectedness: affectedness
                    })}
                  </td>
                );
              })
              }

            </tr>)
          }
          <tr className="table-primary text-center">
            <th style={{ borderWidth: "0px" }}/>
            <th scope="col" style={{ borderWidth: "0px" }}></th>
            {
              affectednessLevels.map((affectedness, i) =>
                <th className="table-primary text-center" key={i} scope="col" style={{ borderWidth: "0px", paddingTop:0 }}>
                  <small>{affectedness}</small>
                </th>
              )
            }
          </tr>
          <tr className="table-primary text-center">
            <th className="table-primary text-center" scope="col " colSpan={8} >{StakeholderMessage.AffectednessLevel.niceToString()}</th>
          </tr>
        </tbody>
      </table>

    </div>
  );
}
