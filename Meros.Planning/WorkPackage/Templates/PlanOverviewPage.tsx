import * as React from 'react'
import { useParams } from "react-router-dom"
import { useAPI, useForceUpdate, useVersion } from '@framework/Hooks'
import { getToString, is, JavascriptMessage, Lite, liteKey } from '@framework/Signum.Entities'
import { classes } from '../../../../Framework/Signum/React/Globals'
import './ProjectPlanner.css'
import { ProjectWorkPackageEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage'
import { DateTime } from 'luxon'
import { useEffect } from 'react'
import { PLAN_HEADER_COLOR, PLAN_LINE_COLOR } from './ProjectPlannerChart'
import { EscalationLevel } from '../../../Meros.Risk/Meros.Risk'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { PortfolioEntity } from '../../../Meros.Portfolio/Meros.Portfolio';
import { PlanOverviewInfo, WorkPackageClient } from '../WorkPackageClient';
import { toNumberFormat } from '@framework/Reflection'
import { FontAwesomeIcon } from '../../../../Framework/Signum/React/Lines'


export default function PlanOverviewPage(): string | React.JSX.Element {
  const params = useParams() as { liteKey: string | undefined };
  const forceUpdate = useForceUpdate();

  const [version, updateVersion] = useVersion();

  const [expandedNodes, setExpandedNodes] = React.useState<string[]>([]);
  const divRef = React.useRef<HTMLDivElement>(null);

  const nodes = useAPI(() => !params.liteKey ? Promise.resolve(null) : WorkPackageClient.API.getPlanOverviewInfo(params.liteKey).then(list => {
    var map = list.toMap(l => l.lite.id);
    list.forEach(n => {
      n.depth = n.parent != null ? map.get(n.parent.id)!.depth + 1 : 0;
    });
    return list;
  }), [params.liteKey]);
  const children = React.useMemo(() => {
    if (nodes == null)
      return null;
    return nodes.filter(n => n.parent != null).groupBy(n => liteKey(n.parent!)).toMap(gr => gr.key, gr => gr.elements);
  }, [nodes]);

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

  if (nodes === undefined || children === undefined)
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
          ).map((row, index) => <PlanOverviewRow row={row}
            hasChild={Boolean(children && children.get(liteKey(row.lite)) && children.get(liteKey(row.lite))!.length > 0)}
            setExpanded={node => {

              if (expandedNodes.contains(node.lite.id?.toString()!)) {
                var descendants = getDescendants(node.lite.id?.toString()!, nodes);
                setExpandedNodes(list => list.filter(n => !descendants.contains(n)));
              } else {
                setExpandedNodes(list => [...list, node.lite.id?.toString()!]);
              }
            }}
            isExpanded={expandedNodes.contains(row.lite.id?.toString()!)}
          />)}
        </div>
        <div className={classes('p-0', "col-xs-0 col-lg-4")} ref={divRef} >
          {nodes && divRef?.current != null && viewStartDate && viewEndDate && <div></div>}
        </div>
      </div>
    </div>
  );
}


function PlanOverviewRow({ row, hasChild, setExpanded, isExpanded }: {
  row: PlanOverviewInfo,
  hasChild: boolean,
  setExpanded: (node: PlanOverviewInfo) => void,
  isExpanded: boolean
}): React.JSX.Element {

  return <div key={liteKey(row.lite)} className={classes('d-flex align-items-center wp-row')}
    style={{ minHeight: 50, borderBottom: `1px solid ${PLAN_LINE_COLOR}`, whiteSpace: 'nowrap' }}>
    <a href="#" style={{ marginLeft: row.depth * 20, visibility: !hasChild ? 'hidden' : undefined, color: 'black' }}
      onClick={e => {
        e.preventDefault();
        setExpanded(row);
      }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} fontSize={12} /></a>

    <div className="col-sm-6 mx-2" style={{ overflow: 'hidden' }} title={getToString(row.lite)}>{getToString(row.lite)}</div>
    <div className="col-sm-2">{row.startDate}</div>
    <div className="col-sm-2">{row.endDate}</div>
    <div className="col-sm-2">{toNumberFormat("p").format(row.progress)}</div>
  </div>
}

function getDescendants(nodeId: string, items: PlanOverviewInfo[]): string[] {
  const children = items.filter(item => item.parent?.id === nodeId).map(n => n.lite.id?.toString()!);
  return [nodeId, ...children.flatMap(child => [child, ...getDescendants(child, items)])];
}

function getLevel(node: PlanOverviewInfo, items: PlanOverviewInfo[]): number {
  var level = 0;
  var current = node;
  while (current.parent != null) {
    level++;
    current = items.single(n => liteKey(n.lite) == liteKey(current.parent!));
  }
  return level;
}
