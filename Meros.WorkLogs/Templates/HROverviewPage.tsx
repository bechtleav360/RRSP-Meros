import { DateTime } from 'luxon'
import * as React from 'react'
import { TypeContext, AutoLine, CheckboxLine } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage } from '@framework/Signum.Entities'
import { classes } from '@framework/Globals'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { HROverviewModel } from '../Meros.WorkLogs'
import { WorkLogsClient } from '../WorkLogsClient'
import './WorkLog.css'

export default function HROverviewPage(): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  var model = React.useMemo(() => {
    return HROverviewModel.New({ from: DateTime.now().startOf('year').toISODate()!, to: DateTime.now().toISODate()!, isActive: true });
  }, []);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'LabelColumns' });

  return (
    <div>
      <h3 className="my-2" style={{ color: "#373a3c" }}>Arbeitsprotokolle</h3>
      <div className="row ">
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(m => m.from)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(m => m.to)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <CheckboxLine ctx={ctx.subCtx(m => m.isActive)} onChange={forceUpdate} inlineCheckbox />
        </div>
        <div className="col-sm-2">
          <button className='btn btn-sm btn-outline-secondary ms-2 py-0' style={{ height: 31 }} onClick={e => {
            e.preventDefault();
            WorkLogsClient.API.exportWorkLogOverviewToExcel(model);
          }}>Exportieren nach Excel</button>
        </div>

      </div>
      <WorkLogsOverview
        model={model}
      />
    </div>
  );
}

function WorkLogsOverview(p: {
  model: HROverviewModel,
}) {
  const model = p.model;

  const worklogs = useAPI(() => WorkLogsClient.API.hrOverview(model), [model.from, model.to, model.isActive], { avoidReset: true });

  if (worklogs === undefined )
    return JavascriptMessage.loading.niceToString();

  return (
    <div className={classes("mt-3")} style={{ maxHeight: '85vh', overflow: 'auto' }} >
      {worklogs &&
        <table className="table wlo-fix-header-first-column" style={{ width: "initial" }}>
          <thead className="align-middle text-center" >
            <tr className="table-primary"  >
              <th scope="col">Name und Personalnummer</th>
              <th scope="col">Fakturierbar</th>
              <th scope="col">IBOF</th>
              <th scope="col">Micro</th>
              <th scope="col">Macro</th>
            </tr>
          </thead>
          <tbody>
            {worklogs.map((uwl, i) => {
              return (<tr key={i} className="table-light">
                <td >
                  <div className="d-flex align-items-center">{uwl.user}</div>
                </td>
                <td >
                  <div className="d-flex align-items-center">{uwl.billable}</div>
                </td>
                <td >
                  <div className="d-flex align-items-center">{uwl.ibof}</div>
                </td>
                <td >
                  <div className="d-flex align-items-center">{uwl.micro}</div>
                </td>
                <td >
                  <div className="d-flex align-items-center">{uwl.macro}</div>
                </td>
              </tr>);
            })
            }
          </tbody>
        </table>}
    </div>
  );
}
