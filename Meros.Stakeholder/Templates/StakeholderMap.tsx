import * as React from 'react'
import { StakeholderDegreeOfAffectedness, StakeholderMessage } from '../Meros.Stakeholder';
import { AccessibleTable } from '../../../Framework/Signum/React/Basics/AccessibleTable';
import './Stakeholder.css'
import { getTypeInfo } from '@framework/Reflection'

export interface CellContext {
  influence: StakeholderDegreeOfAffectedness;
  affectedness: StakeholderDegreeOfAffectedness;
}

export function StakeholderMap(p: {
  isNegative: boolean,
  cellContent: (cc: CellContext) => React.ReactNode;
}): React.JSX.Element {

  var influenceLevels = React.useMemo(() => StakeholderDegreeOfAffectedness.values().toReversed(), []);
  var affectednessLevels = React.useMemo(() => StakeholderDegreeOfAffectedness.values(), []);
  let yellow = "#fef445";
  let green = "#cee741";
  let red = "#f24726";
  let orange = "#fac710";

  return (
    <div >
     <AccessibleTable
        aria-label={StakeholderMessage.AffectednessLevel.niceToString()}
        className="table table-sm sf-stakeholder-affectednesslevel"
        multiselectable={false}>
        <tbody>
          <tr className="text-center">
            <th rowSpan={influenceLevels.length + 1} style={{ borderBottomWidth: "0px" }}>
              <div style={{ width: 0, whiteSpace: 'nowrap' }} >
                <div style={{ transform: `translate(15px, ${influenceLevels.length * 30}px) rotate(-90deg)` }}>
                  <span><strong>{StakeholderMessage.InfluenceLevel.niceToString()}</strong></span>
                </div>
              </div>
            </th>
          </tr>
          {
            influenceLevels.map((influence, i) => <tr key={i} >
              <th className="text-end" scope="row" style={{ borderWidth: "0px" }}>
                <small>{StakeholderDegreeOfAffectedness.niceToString(influence)}</small>
              </th>
              {affectednessLevels.map((affectedness, j) => {
                var color = i < 3 && j < 3 ? yellow : i >= 3 && j < 3 ? green :
                  i < 3 && j >= 3 ? red : i >= 3 && j >= 3 ? orange : "gray";
                return (
                  <td key={j} className="text-center" scope="col" style={{ backgroundColor: color, width: "14%", borderWidth: "1px", opacity: p.isNegative ? "0.5" : "1" }}>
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
          <tr className="text-center">
            <th style={{ borderWidth: "0px" }}><span className="sr-only">&nbsp;</span></th>
            <th scope="col" style={{ borderWidth: "0px" }}><span className="sr-only">&nbsp;</span></th>
            {
              affectednessLevels.map((affectedness, i) =>
                <th className="text-center" key={i} scope="col" style={{ borderWidth: "0px", paddingTop: 0 }}>
                  <small className="stakeholder-affectedness-cell">{StakeholderDegreeOfAffectedness.niceToString(affectedness)}</small>
                </th>
              )
            }
          </tr>
          <tr className="text-center">
            <th className="text-center" scope="col " colSpan={8} >{StakeholderMessage.AffectednessLevel.niceToString()}</th>
          </tr>
        </tbody>
      </AccessibleTable>
    </div>
  );
}
