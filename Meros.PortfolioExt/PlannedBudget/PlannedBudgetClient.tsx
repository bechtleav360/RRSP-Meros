import { RouteObject } from 'react-router'
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { EntitySettings, Navigator } from '@framework/Navigator';
import { classes } from '@framework/Globals';
import { toNumberFormat } from '@framework/Reflection';
import { PlannedBudgetEntity, PlannedBudgetMessage } from './Meros.PortfolioExt.PlannedBudget';
import { Finder } from '@framework/Finder';

export namespace PlannedBudgetClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(PlannedBudgetEntity, a => import('./PlannedBudget')));


    Finder.formatRules.push({
      name: "BudgetDTO",
      isApplicable: qt => qt.type.name == "BudgetDTO",
      formatter: qt => {
        return new Finder.CellFormatter((cell) => cell ? <BudgetCell cell={cell} /> : undefined, false, "centered-cell");
      }
    });

  }
}


export function BudgetCell(p: { cell: BudgetDTO }): React.JSX.Element {

  var numFormat = toNumberFormat("c");

  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip style={{ "--bs-tooltip-max-width": "unset" } as any} >
          <div style={{ whiteSpace: 'nowrap' }}>
            <table className="m-0">
              <tbody>
                <tr>
                  <td className="text-cell">{PlannedBudgetMessage.Budget.niceToString()}</td>
                  <td className="numeric-cell">{p.cell.budget == null ? " - " : numFormat.format(p.cell.budget) + " €"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{PlannedBudgetMessage.Allocated.niceToString()}</td>
                  <td className="numeric-cell">{p.cell.allocated == null ? " - " : numFormat.format(p.cell.allocated) + " €"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Tooltip>
      }>
      <div>
        <BudgetProgressBar dto={p.cell} />
      </div>
    </OverlayTrigger>
  );
}


function BudgetProgressBar(p: { dto: BudgetDTO }) {
  var budget = p.dto.allocated;
  var allocated = p.dto.budget;
  var color = budget == allocated ? 'green' : budget < allocated ? 'red' : 'orange';
  return (
    <div className="progress" >
      <div
        className={classes("progress-bar")}
        role="progressbar"
        aria-valuenow={allocated}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{ backgroundColor: color, width: `${allocated! * 100 / budget}%`, opacity: 1 }}
      ></div>
      <div
        className={classes("progress-bar")}
        role="progressbar"
        aria-valuenow={allocated}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{ backgroundColor: color, width: `${(budget - (allocated ?? 0)) * 100 / budget}%`, opacity: .5 }}
      ></div>
    </div>
  )
}


interface BudgetDTO {
  budget: number,
  allocated: number
}
