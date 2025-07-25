import * as React from 'react'
import { useParams } from "react-router-dom"
import { useAPI, useForceUpdate, useVersion } from '@framework/Hooks'
import { getToString, JavascriptMessage, Lite, liteKey } from '@framework/Signum.Entities'
import { classes } from '../../../../Framework/Signum/React/Globals'
import './ProjectPlanner.css'
import { ProjectWorkPackageEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage'
import { DateTime } from 'luxon'
import { useEffect } from 'react'
import { PLAN_HEADER_COLOR, PLAN_LINE_COLOR } from './ProjectPlannerChart'
import { EscalationLevel } from '../../../Meros.Risk/Meros.Risk'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { PortfolioEntity } from '../../../Meros.Portfolio/Meros.Portfolio';
import { WorkPackageClient } from '../WorkPackageClient';
import { toNumberFormat } from '@framework/Reflection'


export interface NodeInfo {
  lite: Lite<PortfolioEntity> | Lite<ProjectEntity>;
  level: EscalationLevel;
  start: DateTime;
  end: DateTime;
  progress: number;
  parent: Lite<PortfolioEntity> | Lite<ProjectEntity> | null;
  children: NodeInfo[];
}

export default function PlanOverviewPage(): string | React.JSX.Element {
  const params = useParams() as { liteKey: string | undefined };
  const forceUpdate = useForceUpdate();

  const [version, updateVersion] = useVersion();

  const [expandedNodes, setExpandedNodes] = React.useState<number[]>([]);
  const divRef = React.useRef<HTMLDivElement>(null);

  const nodes = useAPI(() => !params.liteKey ? Promise.resolve(null) : WorkPackageClient.API.getPlanOverviewInfo(params.liteKey), [params.liteKey]);

  useEffect(() => {
    if (divRef.current) {

      const observer = new ResizeObserver((entries) => {
        for (let entry of entries) {
          updateVersion();
        }
      });

      observer.observe(divRef.current);

      return () => {
        observer.disconnect();
      };
    }
  }, [divRef?.current]);

  const [viewStartDate, setViewStartDate] = React.useState<DateTime>();
  const [viewEndDate, setViewEndDate] = React.useState<DateTime>();

  if (nodes === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <div className='d-flex border p-0'>
        <div className={classes("col-xs-12 col-sm-8")} >
          <div className='d-flex align-items-center' style={{ height: 80, backgroundColor: PLAN_HEADER_COLOR }}>
            <div className="col-sm-6 d-flex justify-content-between">
              <div className='ms-2' >{WorkPackageMessage.Name.niceToString()}</div>
              <div style={{ height: 14, borderLeft: `2px solid #b9babb`, marginTop: 5, marginRight: 15 }}></div>
            </div>
            <div className="col-sm-2 d-flex justify-content-between">
              {ProjectWorkPackageEntity.nicePropertyName(wp => wp.startDate)}
              <div style={{ height: 14, borderLeft: `2px solid #b9babb`, marginTop: 5, marginRight: 15 }}></div>
            </div>
            <div className="col-sm-2 d-flex justify-content-between">
              {ProjectWorkPackageEntity.nicePropertyName(wp => wp.startDate)}
              <div style={{ height: 14, borderLeft: `2px solid #b9babb`, marginTop: 5, marginRight: 15 }}></div>
            </div>
            <div className="col-sm-2">
              {ProjectWorkPackageEntity.nicePropertyName(wp => wp.progress)}
            </div>
          </div>
          {nodes?.filter(n => true
            //expandedNodes.contains(Number(n.node.parent.id))
          ).map((n, index) => <div key={liteKey(n.lite)} className={classes('d-flex align-items-center wp-row')}
            style={{ minHeight: 50, borderBottom: `1px solid ${PLAN_LINE_COLOR}`, whiteSpace: 'nowrap' }}>
            <div className="col-sm-6 mx-2" style={{ overflow: 'hidden' }} title={getToString(n.lite)}>{getToString(n.lite)}</div>
            <div className="col-sm-2">{n.startDate}</div>
            <div className="col-sm-2">{n.endDate}</div>
            <div className="col-sm-2">{toNumberFormat("p").format(n.progress)}</div>
          </div>)}
        </div>
        <div className={classes('p-0', "col-xs-0 col-lg-4")} ref={divRef} >
          {nodes && divRef?.current != null && viewStartDate && viewEndDate && <div></div>}
        </div>
      </div>
    </div>
  );
}

