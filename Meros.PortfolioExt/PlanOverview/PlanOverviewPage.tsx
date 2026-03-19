import * as React from 'react'
import { useParams } from "react-router-dom"
import { useAPI, useVersion } from '@framework/Hooks'
import { getToString, JavascriptMessage, liteKey, parseLite } from '@framework/Signum.Entities'
import { classes, softCast } from '@framework/Globals'
import './ProjectPlanner.css'
import { DateTime } from 'luxon'
import { useEffect } from 'react'
import { toNumberFormat } from '@framework/Reflection'
import { FontAwesomeIcon } from '@framework/Lines'
import { Finder } from '@framework/Finder'
import { PlanLevel, PlannerHelpMessage, ProjectWorkPackageEntity, WorkPackageMessage } from '../../Meros.PlanningProject/WorkPackage/Meros.PlanningProject.WorkPackage'
import { ProjectEntity } from '../../Meros.Project/Meros.Project'
import { PLAN_HEADER_COLOR, PLAN_LINE_COLOR } from '../../Meros.PlanningProject/WorkPackage/Templates/ProjectPlannerChart'
import { PlanOverviewChart } from './PlanOverviewChart'
import { LinkButton } from '@framework/Basics/LinkButton'
import { VisualTipIcon } from '@framework/Basics/VisualTipIcon'
import { SearchVisualTip } from '@framework/Signum.Basics'
import { Popover } from "react-bootstrap"
import { OverlayInjectedProps } from "react-bootstrap/esm/Overlay"
import { PlanOverviewClient, PlanOverviewInfo } from './PlanOverviewClient'
import { StatusReportMessage } from '../../Meros.StatusReport/Meros.StatusReport'
import { MilestoneMessage } from '../../Meros.Protocol/Meros.Protocol'
import { PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio'
import DomainEntityLink from '../../Meros.Project/Templates/DomainEntityLink'

export default function PlanOverviewPage(): null | React.JSX.Element {
  const params = useParams() as { liteKey: string | undefined };
  return params.liteKey == null ? null : <PlanOverview liteKey={params.liteKey} />;
}

export function PlanOverview(p: { liteKey: string, progressFromMilestones?: boolean }): string | JSX.Element {
  const [, updateVersion] = useVersion();
  const expandFirstNode = !ProjectEntity.isLite(parseLite(p.liteKey));
  const [expandedNodes, setExpandedNodes] = React.useState<string[]>([expandFirstNode ? p.liteKey! : '']);
  const [cachedProjects, setCachedProjects] = React.useState<string[]>([]);
  const divRef = React.useRef<HTMLDivElement>(null);
  const tableContainerRef = React.useRef<HTMLDivElement>(null);
  const [nameColumnWidth, setNameColumnWidth] = React.useState<number>(400);
  const [startDateColumnWidth, setStartDateColumnWidth] = React.useState<number>(100);
  const [endDateColumnWidth, setEndDateColumnWidth] = React.useState<number>(100);
  const [progressColumnWidth, setProgressColumnWidth] = React.useState<number>(80);
  const [isResizing, setIsResizing] = React.useState<string | null>(null);
  const nodes = useAPI(() => !p.liteKey ? Promise.resolve(null) : PlanOverviewClient.API.getPlanOverviewInfo(p.liteKey, p.progressFromMilestones ?? false)
    .then(list => {
      var map = list.toMap(l => liteKey(l.lite));
      list.orderBy(a => `${PlanLevel.value(a.level)};${a.parent?.id ?? '0'}`).forEach(n => {
        n.depth = n.parent != null ? map.get(liteKey(n.parent))!.depth + 1 : 0;
      });
      return list;
    }), [p.liteKey]);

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

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing || !tableContainerRef.current) return;

    const delta = e.movementX;
    const containerWidth = tableContainerRef.current.clientWidth;
    const totalCurrentWidth = nameColumnWidth + startDateColumnWidth + endDateColumnWidth + progressColumnWidth;
    const availableSpace = containerWidth - totalCurrentWidth;

    switch (isResizing) {
      case 'name':
        setNameColumnWidth(prev => {
          const newWidth = prev + delta;
          const maxWidth = Math.min(725, prev + availableSpace);
          return Math.max(150, Math.min(maxWidth, newWidth));
        });
        break;
      case 'startDate':
        setStartDateColumnWidth(prev => {
          const newWidth = prev + delta;
          const maxWidth = Math.min(200, prev + availableSpace);
          return Math.max(80, Math.min(maxWidth, newWidth));
        });
        break;
      case 'endDate':
        setEndDateColumnWidth(prev => {
          const newWidth = prev + delta;
          const maxWidth = Math.min(200, prev + availableSpace);
          return Math.max(80, Math.min(maxWidth, newWidth));
        });
        break;
    }
  };

  const handleMouseUp = () => {
    setIsResizing(null);
  };

  React.useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isResizing, nameColumnWidth, startDateColumnWidth, endDateColumnWidth, progressColumnWidth]);

  React.useEffect(() => {
    if (!nodes)
      return;

    let sDate = DateTime.fromISO(nodes.min(n => n.startDate)!, { zone: 'utc' }).startOf('day').minus({ 'week': 1 }).startOf('week');
    var planStartDate = DateTime.now().toUTC().startOf('day').minus({ 'week': 1 }).startOf('week');
    if (!sDate.isValid && (!viewStartDate || planStartDate < viewStartDate))
      setViewStartDate(planStartDate);

    if (sDate.isValid && (!viewStartDate || sDate < viewStartDate))
      setViewStartDate(sDate);

    let eDate = DateTime.fromISO(nodes.max(n => n.endDate)!, { zone: 'utc' }).endOf('week');

    if (!eDate.isValid && planStartDate) {
      let endDate = sDate.isValid ? sDate.plus({ month: 2 }) : planStartDate.plus({ month: 1 });
      if (!viewEndDate || endDate > viewEndDate)
        setViewEndDate(endDate.endOf('week'));
    }
    if (eDate.isValid && (!viewEndDate || eDate > viewEndDate))
      setViewEndDate(eDate);
  }, [nodes]);

  if (nodes === undefined)
    return JavascriptMessage.loading.niceToString();

  const isMobile = window.innerWidth < 768;

  function PartialChartHelp(p: { injected: OverlayInjectedProps }): React.ReactElement {
    return (
      <Popover id="popover-basic" {...p.injected} style={{ ...p.injected.style, minWidth: 725 }}>
        <Popover.Header as="h3"><strong>{PlannerHelpMessage.ControlHelp.niceToString()}</strong></Popover.Header>
        <Popover.Body>
          <div className="my-2"><strong>{PlannerHelpMessage.TimeLine.niceToString()}</strong></div>
          <p>{PlannerHelpMessage.TimeLineDisplayIntro0.niceToString().formatHtml(<kbd>Zoom</kbd>)}</p>
          <div className="my-2"><strong>{PlannerHelpMessage.ControllingTheTimeline.niceToString()}</strong></div>
          <div className="my-3"><strong>{PlannerHelpMessage.ChangingTheView.niceToString()}</strong></div>
          <p>{PlannerHelpMessage.TheTimeLineViewCanBeAdjustedUsingThe0Function.niceToString().formatHtml(<kbd>Zoom</kbd>)}
            <ul>
              <li>{PlannerHelpMessage.TimeLineZoomingIn0.niceToString().formatHtml(<strong>{PlannerHelpMessage._0In.niceToString(PlannerHelpMessage.Zooming.niceToString())}</strong>)}</li>
              <li>{PlannerHelpMessage.TimeLineZoomingOut0.niceToString().formatHtml(<strong>{PlannerHelpMessage._0Out.niceToString(PlannerHelpMessage.Zooming.niceToString())}</strong>)}</li>
            </ul>
          </p>
          <div className="my-3"><strong>{PlannerHelpMessage.MovingTheTimeline.niceToString()}</strong></div>
          <p>{PlannerHelpMessage.TimeLineMoveHorizontally.niceToString()}</p>
          <div className="my-2"><strong>{PlannerHelpMessage.AdditionalElements.niceToString()}</strong></div>
          <p>{PlannerHelpMessage.MilestonesAndEventsCanAlsoBeVisualizedOnTheTimeline.niceToString()}
            <ul>
              <li>{PlannerHelpMessage.EventsAreDisplayedBelowTheTimelineAndHighlightedByALineMarkingInTheCorrespondingTimePeriod.niceToString()}</li>
              <li>{PlannerHelpMessage.MileStoneFlag.niceToString()}</li>
            </ul>
          </p>
        </Popover.Body>
      </Popover>
    );
  }

  return (
    <div>
      <div className='d-flex border p-0'>
        <div className={classes("col-xs-12 col-sm-6")} ref={tableContainerRef}>
          <div className='d-flex align-items-center' style={{ height: 80, backgroundColor: PLAN_HEADER_COLOR }}>
              <div className="d-flex align-items-center" style={{ width: nameColumnWidth, position: 'relative' }}>
                <div className='ms-2 flex-grow-1' style={{ overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 10 }}>
                  {WorkPackageMessage.Name.niceToString()}
                </div>
                <div 
                  style={{ 
                    position: 'absolute',
                    right: -5,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 10,
                    height: '100%',
                    borderLeft: `2px solid #b9babb`,
                    cursor: 'col-resize',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setIsResizing('name');
                  }}
                ></div>
              </div>
              <div className="d-flex">
                <div className="d-flex align-items-center" style={{ width: startDateColumnWidth, position: 'relative', paddingLeft: 5 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 10 }}>
                    {ProjectWorkPackageEntity.nicePropertyName(wp => wp.startDate)}
                  </div>
                  <div 
                    style={{ 
                      position: 'absolute',
                      right: -5,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 10,
                      height: '100%',
                      borderLeft: `2px solid #b9babb`,
                      cursor: 'col-resize',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsResizing('startDate');
                    }}
                  ></div>
                </div>
                <div className="d-flex align-items-center" style={{ width: endDateColumnWidth, position: 'relative', paddingLeft: 5 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 10 }}>
                    {ProjectWorkPackageEntity.nicePropertyName(wp => wp.endDate)}
                  </div>
                  <div 
                    style={{ 
                      position: 'absolute',
                      right: -5,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 10,
                      height: '100%',
                      borderLeft: `2px solid #b9babb`,
                      cursor: 'col-resize',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsResizing('endDate');
                    }}
                  ></div>
                </div>
                <div className="d-flex align-items-center" style={{ width: progressColumnWidth, paddingLeft: 5 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {ProjectWorkPackageEntity.nicePropertyName(wp => wp.progress)}
                  </div>
                </div>
              </div>
            </div>
            {nodes?.filter(n => n.parent == null).map((row, index) => <PlanOverviewRow key={index}
              progressFromMilestones={p.progressFromMilestones ?? false}
              mainRootKey={p.liteKey}
              row={row}
              nodes={nodes}
              columnWidths={{
                name: nameColumnWidth,
                startDate: startDateColumnWidth,
                endDate: endDateColumnWidth,
                progress: progressColumnWidth
              }}
              setExpanded={node => {

                if (expandedNodes.contains(liteKey(node.lite))) {
                  var descendants = getDescendants(liteKey(node.lite), nodes);
                  setExpandedNodes(list => list.filter(n => !descendants.contains(n)));
                  return;
                }

                if (node.level == 'Project' && !cachedProjects.contains(liteKey(node.lite))) {
                  Finder.getResultTableTyped({
                    queryName: ProjectWorkPackageEntity,
                    filterOptions: [{ token: ProjectWorkPackageEntity.token(wp => wp.projectPlan), value: node.projectPlan }],
                    pagination: { mode: 'All' }
                  }, {
                    lite: ProjectWorkPackageEntity.token(wp => wp.entity),
                    parent: ProjectWorkPackageEntity.token(wp => wp.entity.parent),
                    startDate: ProjectWorkPackageEntity.token(wp => wp.entity.startDate),
                    endDate: ProjectWorkPackageEntity.token(wp => wp.entity.endDate),
                    progress: ProjectWorkPackageEntity.token(wp => wp.entity.progress),
                    routeId: ProjectWorkPackageEntity.token(wp => wp.routeId),
                  }).then(list => {
                    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
                    var wpis = list.sort((a, b) => collator.compare(a.routeId!, b.routeId!)).map(wp => {
                      var wpLevel = wp.routeId?.match(/\./g)!.length ?? 0;
                      if (wpLevel > 3)
                        wpLevel = 3;
                      return softCast<PlanOverviewInfo>({
                        lite: wp.lite,
                        parent: wp.parent ? wp.parent : node.lite,
                        startDate: wp.startDate!,
                        endDate: wp.endDate!,
                        progress: wp.progress,
                        level: PlanLevel.values()[PlanLevel.index('Epic') + wpLevel],
                        milestones: [],
                        projectPlan: null,
                        depth: node.depth + (wp.routeId?.match(/\./g)!.length ?? 1)
                      })
                    });
                    nodes.push(...wpis);
                    setCachedProjects(oldList => [...oldList, liteKey(node.lite)]);
                    setExpandedNodes(list => [...list, liteKey(node.lite)]);
                    return;
                  });
                }

                setExpandedNodes(list => [...list, liteKey(node.lite)]);
              }}
              expandedNodes={expandedNodes}
            />)}
        </div>
        {!isMobile && <div className='p-0 col-xs-0 col-lg-6' ref={divRef} >
          <div className="chart-control-help">
            <VisualTipIcon visualTip={SearchVisualTip.ColumnHelp} content={props => <PartialChartHelp injected={props} />} />
          </div>
          {nodes && divRef?.current != null && viewStartDate && viewEndDate && <PlanOverviewChart
            div={divRef.current!}
            startDate={viewStartDate}
            endDate={viewEndDate}
            setStartDate={setViewStartDate}
            setEndDate={setViewEndDate}
            nodes={nodes}
            expandedNodes={expandedNodes}
          />}
        </div>}
      </div>
    </div>
  );
}

function PlanOverviewRow({ mainRootKey, row, nodes, setExpanded, expandedNodes, progressFromMilestones, columnWidths }: {
  mainRootKey: string;
  row: PlanOverviewInfo,
  nodes: PlanOverviewInfo[],
  setExpanded: (node: PlanOverviewInfo) => void,
  expandedNodes: string[],
  progressFromMilestones: boolean,
  columnWidths: {
    name: number,
    startDate: number,
    endDate: number,
    progress: number
  }
}): React.JSX.Element {
  var children = ProjectEntity.isLite(row.lite) && PortfolioEntity.isLite(parseLite(mainRootKey)) ? [] : nodes.filter(n => n.parent && liteKey(n.parent) == liteKey(row.lite));
  var isExpanded = expandedNodes.contains(liteKey(row.lite));
  return <>
    <div key={liteKey(row.lite)} className={classes('d-flex align-items-center')}
      style={{ minHeight: 50, borderBottom: `1px solid ${PLAN_LINE_COLOR}`, whiteSpace: 'nowrap' }}>
      <div className="d-flex align-items-center" style={{ width: columnWidths.name, position: 'relative' }}>
        <div className='ms-2 flex-grow-1' style={{ overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 10 }}>
          <LinkButton
            title={isExpanded ? WorkPackageMessage.Collapse.niceToString() : WorkPackageMessage.Expand.niceToString()}

            style={{
              marginLeft: row.depth * 20,
              marginRight: 5,
              visibility: children.length > 0 || (row.level == 'Project' && row.projectPlan && !PortfolioEntity.isLite(parseLite(mainRootKey))) ? undefined : 'hidden',
            }}
            tabIndex={0}
            onClick={e => {
              setExpanded(row);
            }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} fontSize={12} />
          </LinkButton>
          {mainRootKey == liteKey(row.lite) ? getToString(row.lite) : <DomainEntityLink lite={row.lite} />}
        </div>
      </div>
      <div className="d-flex">
        <div className="d-flex align-items-center" style={{ width: columnWidths.startDate, paddingLeft: 5 }}>
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 10 }}>
            {row.startDate && DateTime.fromISO(row.startDate).toLocaleString()}
          </div>
        </div>
        <div className="d-flex align-items-center" style={{ width: columnWidths.endDate, paddingLeft: 5 }}>
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 10 }}>
            {row.endDate && DateTime.fromISO(row.endDate).toLocaleString()}
          </div>
        </div>
        <div className="d-flex align-items-center" style={{ width: columnWidths.progress, paddingLeft: 5 }}>
          <div 
            style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
            title={progressFromMilestones ? MilestoneMessage.ProgressIsReferencingTheAssociatedMilestones.niceToString() :
              PlanLevel.index(row.level) <= PlanLevel.index('Project') ? StatusReportMessage.ProgressFromLastStatusReport.niceToString() :
                WorkPackageMessage.ProgressFromPlanner.niceToString()}
          >
            {toNumberFormat("p").format(row.progress)}
          </div>
        </div>
      </div>
    </div>
    {isExpanded && children.map(child => <PlanOverviewRow
      key={child.lite.id}
      mainRootKey={mainRootKey}
      row={child}
      nodes={nodes}
      setExpanded={setExpanded}
      expandedNodes={expandedNodes}
      progressFromMilestones={progressFromMilestones}
      columnWidths={columnWidths}
    />)}
  </>
}

function getDescendants(key: string, items: PlanOverviewInfo[]): string[] {
  const children = items.filter(item => item.parent && liteKey(item.parent) == key).map(n => liteKey(n.lite));
  return [key, ...children.flatMap(child => [child, ...getDescendants(child, items)])];
}
