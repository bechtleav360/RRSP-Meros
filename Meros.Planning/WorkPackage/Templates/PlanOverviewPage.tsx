import * as React from 'react'
import { useParams } from "react-router-dom"
import { useAPI, useForceUpdate, useVersion } from '@framework/Hooks'
import { getToString, JavascriptMessage, liteKey } from '@framework/Signum.Entities'
import { classes } from '../../../../Framework/Signum/React/Globals'
import './ProjectPlanner.css'
import { ProjectWorkPackageEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage'
import { DateTime } from 'luxon'
import { useEffect } from 'react'
import { PLAN_HEADER_COLOR, PLAN_LINE_COLOR } from './ProjectPlannerChart'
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
    var map = list.toMap(l => liteKey(l.lite));
    list.forEach(n => {
      n.depth = n.parent != null ? map.get(liteKey(n.parent))!.depth + 1 : 0;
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
          {nodes?.filter(n => n.parent == null).map((row, index) => <PlanOverviewRow key={index} row={row}
            nodes={nodes}
            setExpanded={node => {

              if (expandedNodes.contains( liteKey(node.lite))) {
                var descendants = getDescendants(liteKey(node.lite), nodes);
                setExpandedNodes(list => list.filter(n => !descendants.contains(n)));
              } else {
                setExpandedNodes(list => [...list, liteKey(node.lite)]);
              }
            }}
            expandedNodes={expandedNodes}
          />)}
        </div>
        <div className={classes('p-0', "col-xs-0 col-lg-4")} ref={divRef} >
          {nodes && divRef?.current != null && viewStartDate && viewEndDate && <div></div>}
        </div>
      </div>
    </div>
  );
}


function PlanOverviewRow({ row, nodes, setExpanded, expandedNodes }: {
  row: PlanOverviewInfo,
  nodes: PlanOverviewInfo[],
  setExpanded: (node: PlanOverviewInfo) => void,
  expandedNodes: string[]
}): React.JSX.Element {
  var children = nodes.filter(n => n.parent && liteKey(n.parent) == liteKey(row.lite));
  var isExpanded = expandedNodes.contains(liteKey(row.lite));
  return <>
  <div key={liteKey(row.lite)} className={classes('d-flex align-items-center wp-row')}
      style={{ minHeight: 50, borderBottom: `1px solid ${PLAN_LINE_COLOR}`, whiteSpace: 'nowrap' }}>
      <div className="col-sm-6 mx-2" style={{ overflow: 'hidden' }} title={getToString(row.lite)}>
        <a href="#" style={{ marginLeft: row.depth * 20, visibility: children.length == 0 ? 'hidden' : undefined, color: 'black' }}
          onClick={e => {
            e.preventDefault();
            setExpanded(row);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} fontSize={12} /></a>
        {getToString(row.lite)}
      </div>
    <div className="col-sm-2">{row.startDate}</div>
    <div className="col-sm-2">{row.endDate}</div>
    <div className="col-sm-2">{toNumberFormat("p").format(row.progress)}</div>
    </div>
    {isExpanded && children.map(child => <PlanOverviewRow key={child.lite.id} row={child} nodes={nodes} setExpanded={setExpanded} expandedNodes={expandedNodes} />)}
  </>
}

function getDescendants(key: string, items: PlanOverviewInfo[]): string[] {
  const children = items.filter(item => item.parent && liteKey(item.parent) == key).map(n => liteKey(n.lite));
  return [key, ...children.flatMap(child => [child, ...getDescendants(child, items)])];
}
