import { DateTime } from 'luxon'
import * as React from 'react'
import { useParams } from 'react-router-dom'
import { useLocation } from 'react-router'
import { useAPI, useForceUpdate, useSize, useUpdatedRef } from '@framework/Hooks'
import { Entity, EntityControlMessage, getToString, is, JavascriptMessage, Lite, liteKey, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule'
import { translate } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils'
import "./WorkPackageDiagramm.css"
import { newLite } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { useThrottle } from '@framework/Hooks'
import TextEllipsis from '@extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { Color, Gradient } from '@framework/Basics/Color'
import * as AppContext from '@framework/AppContext'
import { ProjectWorkPackageEntity, ProjectWorkPackageOperation, SavePlanModel, WorkPackageConfigurationEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import PSCModal from '../../PSC/Templates/PSCModal'
import ProjectWorkPackages from './ProjectWorkPackages'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FileMessage } from '../../../../Framework/Extensions/Signum.Files/Signum.Files'
import { downloadSVG } from '../../../Meros.Project/ProjectClient'
import { PlanningRoleEntity } from '../../Base/Meros.Planning.Base'
import { Operations } from '../../../../Framework/Signum/React/Operations'
import { classes, softCast } from '../../../../Framework/Signum/React/Globals'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { WorkPackagesSummary } from './WorkPackagesSummary'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import Exception from '@framework/Exceptions/Exception'
import { AutoLine, DateTimeLine, DateTimeSplittedLine, TextBoxLine, TypeContext } from '../../../../Framework/Signum/React/Lines'

interface PlanDay {
  day: string;
  isSaturday: boolean;
  monthStart: string;
  yearStart: string;
}

interface SprintInfo {
  id: number;
  name: string;
  startDate: DateTime;
  endDate: DateTime;
}

interface ResourceWeeklyInfo {
  weekStart: DateTime,
  weekEnd: DateTime,
  role: PlanningRoleEntity;
  user?: Lite<UserEntity>;
  capacity: number;
  allocated: AllocationInfo[];
  remained: number;
}

interface AllocationInfo {
  wp: ProjectWorkPackageEntity;
  amount: number;
}

interface WPInfo {
  wp: ProjectWorkPackageEntity;
  startDate: DateTime;
  endDate: DateTime;
  children: WPInfo[];

  errors: string[];

  localRow?: number;
  globalRow?: number;
  height?: number;
}

export default function WorkPackageDiagrammPage(): React.JSX.Element {

  const params = useParams() as { projectId: string | undefined };

  const [refreshCount, setRefreshCount] = React.useState<number>(0);
  const [isFullScreen, setIsFullScreen] = React.useState(false);
  const [secondRenderMode, setSecondRenderMode] = React.useState(false);

  useThrottle(isFullScreen, 200);

  const svgRef = React.useRef<SVGSVGElement>(null);

  const { size, setContainer, element: div } = useSize({ initialTimeout: 100, resizeTimeout: 200, autoResetOnHide: true });

  var project = React.useMemo(() => params.projectId ? newLite(ProjectEntity, params.projectId) : null, [params]);

  var workPackages = useAPI(() => project && Finder.fetchEntities({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [{ token: ProjectWorkPackageEntity.token(wp => wp.project), value: project }]
  }), [project, refreshCount], { avoidReset: true });


  var configuration = useAPI(() => project && Finder.fetchEntities({
    queryName: WorkPackageConfigurationEntity,
    filterOptions: [{ token: WorkPackageConfigurationEntity.token(wp => wp.project), value: project }]
  }).then(list => list.singleOrNull()), [project]);

  var startDate = React.useMemo(() => configuration?.startDate ? DateTime.fromISO(configuration?.startDate) : DateTime.now().startOf('day'), [configuration]);

  var resources = useAPI(() => project && startDate && Finder.fetchEntities({
    queryName: PlanningRoleEntity,
    filterOptions: [{ token: PlanningRoleEntity.token(wp => wp.project), value: project }]
  }).then(list => {
    var weeks: DateTime[] = [];
    for (var i = 0; i < 1000; i++)
      weeks.push(startDate.plus({ 'week': i }));

    var rwi: ResourceWeeklyInfo[] = [];
    weeks.forEach(w => {
      list.forEach(pr => {
        if (pr.users.length == 0) {
          var capacity = pr.capacityPerWeek;
          while (capacity > 0) {
            // assumes we have enough users then pushes one object for each user
            rwi.push(softCast<ResourceWeeklyInfo>({ weekStart: w, weekEnd: w.plus({ 'week': 1 }), allocated: [], role: pr, capacity: Math.min(capacity, 5), remained: Math.min(capacity, 5) }))
            capacity -= 5;
          }
        } else {
          rwi.push(...pr.users.map(u => softCast<ResourceWeeklyInfo>({ weekStart: w, weekEnd: w.plus({ 'week': 1 }), allocated: [], role: pr, user: u.element.user, capacity: u.element.allocatedCapacity, remained: u.element.allocatedCapacity })));
        }
      })
    });

    return rwi.map(r => r);
  }), [project, startDate, workPackages], { avoidReset: true });


  var wpInfos = useAPI(() => {

    if (workPackages == null)
      return null;

    const workPackagesMap = workPackages.toMap(a => a.id!);

    function nodeAndParentsPrerequisities(wp: ProjectWorkPackageEntity) {

      var result: ProjectWorkPackageEntity[] = [];
      var c: ProjectWorkPackageEntity | null = wp;
      while (c != null) {
        result.push(...c.prerequisites.map(l => workPackagesMap.get(l.element.id!)!));
        c = c.parent == null ? null : workPackagesMap.get(c.parent.id!)!;
      }

      return result;
    }

    interface SprintWeek {
      sprint: number;
      week: number
    }

    function nodeAndParentsSprintNumber(wp: ProjectWorkPackageEntity): SprintWeek {

      var result: SprintWeek = { sprint: 0, week: 1 };
      var c: ProjectWorkPackageEntity | null = wp;
      while (c != null) {
        if (c.sprintNumber && c.sprintNumber > result.sprint) {
          result.sprint = c.sprintNumber;
          result.week = c.weekNumber ?? 1;
        }
        c = c.parent == null ? null : workPackagesMap.get(c.parent.id!)!;
      }

      return result;
    }

    function calculateInfo(wp: ProjectWorkPackageEntity, infoMap: Map<number | string, WPInfo>) {
      if (infoMap.has(wp.id!))
        return;

      let prerequisites = nodeAndParentsPrerequisities(wp);
      prerequisites.forEach(pre => calculateInfo(pre, infoMap));

      var children = workPackages!.filter(l => is(l.parent, wp));
      children.forEach(child => calculateInfo(child, infoMap));

      let sprintNumber = nodeAndParentsSprintNumber(wp);
      let sprintStartDate = (sprintNumber.sprint && configuration && configuration.weeksPerSprint ? startDate.plus({ week: (sprintNumber.sprint - 1) * configuration!.weeksPerSprint! + (sprintNumber.week - 1) }) : startDate);
      let lastPrerequisiteEndDate = prerequisites.max(pre => infoMap.get(pre.id!)!.endDate) ?? sprintStartDate;

      if (children.length > 0) {
        let minChildStartDate = children.min(child => infoMap.get(child.id!)!.startDate)!;
        let maxChildEndDate = children.max(child => infoMap.get(child.id!)!.endDate)!;
        infoMap.set(wp.id!, { wp: wp, startDate: minChildStartDate, endDate: maxChildEndDate, children: children.map(c => infoMap.get(c.id!)!), errors: children.flatMap(c => infoMap.get(c.id!)!.errors) });
      }
      else {
        let wpStartDate = DateTime.max(sprintStartDate, lastPrerequisiteEndDate);
        let errors: string[] = [];
        let effort = wp.plannedEffort;

        if (!effort) {
          effort = 5;
          errors.push(WorkPackageMessage.For0PlannedEffortIsNotSet.niceToString(wp.routeId))
        }

        if (wp.assignedTo != null && resources?.some(r => is(r.role, wp.assignedTo))) {
          let unAllocated = effort;
          let week = wpStartDate;
          while (unAllocated > 0) {

            let weekResources = resources.filter(r => week >= r.weekStart && week < r.weekEnd && is(r.role, wp.assignedTo) && r.remained > 0);
            let remainedCapacity = weekResources.sum(r => r.remained);

            //if (unAllocated > remainedCapacity && prerequisites.length == 0)
            //  errors.push(WorkPackageMessage.For0InWeek1ThereIsNotEnoughResourceToAllocate.niceToString(wp.routeId, week.toLocaleString()));

            if (unAllocated <= remainedCapacity) {
              while (unAllocated > 0) {
                let remainedResources = weekResources.filter(r => r.remained > 0 && !r.allocated.some(a => is(a.wp, wp)));
                let resource = remainedResources.orderBy(r => r.remained).first();
                let allocate = remainedResources.length == 1 ? unAllocated : Math.min(resource.remained, Math.round(unAllocated / remainedResources.length));
                resource.allocated.push({ wp: wp, amount: allocate });
                resource.remained -= allocate;
                unAllocated -= allocate;
              }

              var wpEndDate = week.plus({ day: weekResources.flatMap(r => r.allocated).filter(r => is(r.wp, wp)).max(r => r.amount)! * 7 / 5 });
              infoMap.set(wp.id!, { wp: wp, startDate: wpStartDate, endDate: wpEndDate, children: [], errors: errors });
              unAllocated = 0;
            } else if (remainedCapacity > 0) {

              let internalUnAllocated = remainedCapacity;
              while (internalUnAllocated > 0) {
                let remainedResources = weekResources.filter(r => r.remained > 0 && !r.allocated.some(a => is(a.wp, wp)));
                let resource = remainedResources.orderBy(r => r.remained).first();
                let allocate = remainedResources.length == 1 ? internalUnAllocated : Math.min(resource.remained, Math.round(internalUnAllocated / remainedResources.length));
                resource.allocated.push({ wp: wp, amount: allocate });
                resource.remained -= allocate;
                internalUnAllocated -= allocate;
              }
              unAllocated -= remainedCapacity;
            }
            week = week.plus({ week: 1 });
          } // end of while
        } else {
          // role is not assigned
          var wpEndDate = wpStartDate.plus({ day: effort / 5 * 7 });
          errors.push(WorkPackageMessage.For0RoleIsNotAssigned.niceToString(wp.routeId));
          infoMap.set(wp.id!, { wp: wp, startDate: wpStartDate, endDate: wpEndDate, children: [], errors: errors });
        }
      }
    }

    let wpiList = new Map<number | string, WPInfo>();

    workPackages.filter(wp => wp.parent == null).forEach(wp => calculateInfo(wp, wpiList));
    return wpiList;
  }, [resources, startDate], { avoidReset: true });

  if (workPackages === undefined || configuration === undefined || resources === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  var savePlanInfo = wpInfos ? [...wpInfos?.values()].filter(wpi => wpi.wp.startDate != wpi.startDate.toISODate() || wpi.wp.endDate != wpi.endDate.toISODate())
    .map(wpi => SavePlanModel.New({ workPackage: toLite(wpi.wp), startDate: wpi.startDate.toISODate()!, endDate: wpi.endDate.toISODate()! })) : [];
  return (
    <div className="" style={!isFullScreen ? {} : ({
      position: "absolute",
      background: "white",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 10000,
    })}>
      <div className="d-flex">
        <div style={{ width: 580 }}>
          <div className='d-flex'>
            <div style={{ display: 'flex', width: 200, height: 70, alignItems: 'center', padding: 10, backgroundColor: '#F8F9FA' }}>
              {WorkPackageMessage.Name.niceToString()}
              <FontAwesomeIcon className='ms-1' icon='info-circle' title={WorkPackageMessage.WorkPackageWPNameWithHierarchyProjectPhaseWorkPackageWPMilestoneMSUserStoryUSTask.niceToString()} />
            </div>
            <div style={{ display: 'flex', width: 380, height: 70, alignItems: 'center', padding: 10, backgroundColor: '#F8F9FA' }}>
              {WorkPackageMessage.Info.niceToString()}
              <FontAwesomeIcon className='ms-1' icon='info-circle' title={WorkPackageMessage.WorkPackageBasicInfoStartDateEndDateProgress.niceToString()} />
            </div>
          </div>
          {workPackages?.orderBy(wp => wp.routeId).map(wp => <WorkPackageRow wp={wp} key={wp.id} />)}
        </div>
        <div style={{ flexGrow: 1 }} ref={setContainer}>
          {wpInfos && wpInfos.size > 0 && div != null && svgRef != null && <ProjectWorkPackagesChart
            div={div}
            svgRef={svgRef}
            startDate={startDate}
            endDate={[...wpInfos.values()].max(wpi => wpi.endDate)!}
            configuration={configuration}
            infoMap={wpInfos}
            onReload={() => setRefreshCount(c => c + 1)}
            secondRenderMode={secondRenderMode}
          />}
        </div>
      </div>
    </div>
  );
}

function ProjectWorkPackagesChart(p: {
  div: HTMLDivElement,
  svgRef: React.RefObject<SVGSVGElement>,
  startDate: DateTime,
  endDate: DateTime,
  configuration: WorkPackageConfigurationEntity | null,
  infoMap: Map<string | number, WPInfo>,
  onReload: () => void,
  secondRenderMode: boolean
}) {
  var sprintDuration = p.configuration?.weeksPerSprint ?? 3;
  const wpHeight = 30;
  const wpMargin = 5;
  const lineColor = "lightGray";
  const [expandedList, setExpandedList] = React.useState<Lite<ProjectWorkPackageEntity>[]>([]);

  const gradient = new Gradient([
    { value: 0, color: Color.parse('#f1f1f1') },
    { value: 0.5, color: Color.parse('#e7f5ad') },
    { value: 1, color: Color.parse('#008c44') }
  ]);

  var sprints = React.useMemo(() => {
    var sl: SprintInfo[] = [];
    var spStartDate = p.startDate;
    var sid = 1;
    while (spStartDate < p.endDate) {
      var sed = spStartDate.plus({ week: sprintDuration }).plus({ day: -1 });
      sl.push({ id: sid, name: WorkPackageMessage.Sprint0From1To2.niceToString(sid, spStartDate.toLocaleString(), sed.toLocaleString()), startDate: spStartDate, endDate: sed });
      spStartDate = spStartDate.plus({ week: sprintDuration });
      sid++;
    }
    return sl;
  }, [p.startDate, p.endDate]);

  function visibleNodeOrParent(lite: Lite<ProjectWorkPackageEntity>) {

    var node = p.infoMap.get(lite.id!)!.wp;
    if (node.parent == null || expandedList.some(ei => is(ei, node.parent)))
      return lite;

    return visibleNodeOrParent(node.parent as Lite<ProjectWorkPackageEntity>);
  }

  const dependencies = [...p.infoMap.values()].flatMap(pd =>
    pd.wp.prerequisites.map(pre => ({
      from: { lite: visibleNodeOrParent(pre.element)!, x: 0, y: 0 },
      to: { lite: visibleNodeOrParent(toLite(pd.wp)), x: 0, y: 0 }
    })))
    .filter(l => !is(l.from.lite, l.to.lite))
    .distinctBy(l => `${liteKey(l.from.lite)}-${liteKey(l.to.lite)}`);

  var roots = [...p.infoMap.values()].filter(l => l.wp.parent == null).orderBy(l => l.startDate);

  function measureAndArrange(infos: WPInfo[]) {
    infos.forEach(p => {
      if (p.children.length == 0 || !expandedList.some(el => is(el, p.wp)))
        p.height = 1;
      else {
        measureAndArrange(p.children.orderBy(c => c.startDate));
        p.height = 1 + p.children.max(c => c.height! + c.localRow!)!;
      }
    });


    for (var i = 0; i < infos.length; i++) {
      var c = infos[i];
      c.localRow = infos.filter((o, j) => j < i && overlaps(o, c)).max(o => o.localRow! + o.height!) ?? 0;
    }
  }

  function setGlobalRow(infos: WPInfo[], pos: number) {
    infos.forEach(p => {
      p.globalRow = p.localRow! + pos;
      if (p.children.length && expandedList.some(el => is(el, p.wp)))
        setGlobalRow(p.children, p.globalRow + 1);
    });
  }


  function overlaps(info1: WPInfo, info2: WPInfo) {
    return p.secondRenderMode ? info1.startDate <= info2.endDate && info2.startDate <= info1.endDate : info1.startDate < info2.endDate && info2.startDate < info1.endDate;
  }

  measureAndArrange(roots);
  setGlobalRow(roots, 0);

  const [viewStartDate, setViewStartDate] = React.useState(sprints.first().startDate);
  const [viewEndDate, setViewEndDate] = React.useState(sprints.last().startDate.plus({ week: sprintDuration }).plus({ day: -1 }));
  const [mouseIsDown, setMouseIsDown] = React.useState(false);
  const [mouseIsMoved, setMouseIsMoved] = React.useState(false);

  var chartStartDate = viewStartDate;
  var chartEndDate = viewEndDate;

  var viewDaysCount = chartEndDate.diff(chartStartDate, 'days').days + 1;

  var rangeOffset = Math.ceil(chartEndDate.diff(chartStartDate, 'days').days * 0.3);
  chartStartDate = chartStartDate.plus({ days: - rangeOffset });
  chartEndDate = chartEndDate.plus({ days: rangeOffset });

  const planDays = React.useMemo<PlanDay[]>(() => allDays(chartStartDate, chartEndDate), [chartStartDate, chartEndDate]);

  var chartStartDate = chartStartDate;
  var chartEndDate = chartEndDate.plus({ day: 1 });
  var divWidth = p.div.clientWidth - 10;

  var dayWidth = divWidth / viewDaysCount;
  const fullSprintWidth = 270;
  const fullWeekWidth = 70;

  const sprintWidth = sprintDuration * 7 * dayWidth;

  const showYear = sprintWidth < fullSprintWidth;
  const showMonth = dayWidth > 0.6 && sprintWidth < fullSprintWidth;
  const showSprint = sprintWidth > 30;
  const showWeek = dayWidth > 3;

  var xOffset = posX(viewStartDate);

  var yRule = Rule.create({
    years: showYear ? 30 : 0,
    months: showMonth ? 30 : 0,
    sprint: showSprint ? 30 : 0,
    weeks: showWeek ? 30 : 0,
    margin: 5,
    content: Math.max(([...p.infoMap.values()].max(w => w.globalRow!)! + 1) * (wpHeight + wpMargin), 100)
  });

  React.useEffect(() => {
    p.div.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    return () => {
      p.div.removeEventListener("wheel", handleWheel);
    };
  }, []);

  var datePair = useUpdatedRef({ startDate: viewStartDate, endDate: viewEndDate });

  function handleWheel(e: WheelEvent) {
    if (!e.altKey)
      return;

    e.preventDefault();
    e.stopPropagation();

    var startDate = datePair.current.startDate;
    var endDate = datePair.current.endDate;

    let totalDays = endDate.diff(startDate, "days").days;

    if (e.deltaY < 0 && totalDays <= (7 * sprintDuration)) // min view size is one sprint
      return;

    //if (e.deltaY > 0 && (divWidth / totalDays) < 6) // reached max view size
    //  return;

    let ne = e/*.nativeEvent*/ as MouseEvent;

    let ratio = (ne.clientX - p.div.getBoundingClientRect().left) / divWidth;

    const inc = 1.2;

    let delta = 1 - (e.deltaY > 0 ? (1 / inc) : inc);

    setViewStartDate(a => a.plus({ days: - Math.round(totalDays * delta * ratio) }));
    setViewEndDate(a => a.plus({ days: Math.round(totalDays * delta * (1 - ratio)) }));
  }

  function posX(date: DateTime) {
    var clamp = DateTime.min(DateTime.max(chartStartDate, date), chartEndDate);

    return clamp.diff(chartStartDate, "days").days * dayWidth;
  }

  function allDays(startDate: DateTime, endDate: DateTime): PlanDay[] {

    const numDays = endDate.diff(startDate, 'days').days;
    const days: Array<PlanDay> = [];
    for (let i = 0; i <= numDays; i++) {
      var d = startDate.plus({ day: i });
      days.push({
        isSaturday: d.weekday == 6,
        day: startDate.plus({ day: i }).toISODate()!,
        monthStart: d.startOf('month').toISODate()!,
        yearStart: d.startOf('year').toISODate()!,
      });
    }
    return days;
  }

  function handleMouseMove(e: React.MouseEvent<SVGElement, MouseEvent>) {
    e.preventDefault();
    e.stopPropagation();

    if (mouseIsDown) {
      setMouseIsMoved(true);

      var movedDays = Math.round(e.movementX / dayWidth);
      setViewStartDate(a => a.plus({ days: -movedDays }));
      setViewEndDate(a => a.plus({ days: -movedDays }));
    } else if (mouseIsMoved)
      setMouseIsMoved(false);
  }

  function handleClick(e: React.MouseEvent<SVGElement, MouseEvent>, liteOrEntity: Lite<Entity> | Entity) {
    e.preventDefault();
    e.stopPropagation();

    if (!mouseIsMoved) {
      Navigator.view(liteOrEntity).then(p.onReload);
    }
  }

  function getSprintWeek(day: DateTime) {

  }
  var mouseCursor = mouseIsMoved && mouseIsDown ? undefined : "pointer";

  var currentDate: DateTime | undefined = DateTime.now();
  if (currentDate < viewStartDate || currentDate > viewEndDate)
    currentDate = undefined;

  return (<svg xmlns="http://www.w3.org/2000/svg" ref={p.svgRef}
    width={divWidth}
    height={yRule.end('content') + 2}
    shapeRendering={'auto'}
    onMouseDown={e => { e.preventDefault(); setMouseIsDown(true); setMouseIsMoved(false); }}
    onMouseUp={e => { e.preventDefault(); setMouseIsDown(false); }}
    onMouseMove={handleMouseMove}
    onMouseLeave={e => { e.preventDefault(); setMouseIsDown(false); setMouseIsMoved(false); }}
    cursor={mouseIsMoved && mouseIsDown ? "all-scroll" : undefined}
  >
    {/* years */}
    {yRule.size('years') && <g>
      {planDays.groupBy(p => p.yearStart).map((gr, i) => {
        var date = DateTime.fromISO(gr.key);
        var yearWidth = gr.elements.length * dayWidth;

        return (<g key={"year" + gr.key} className="animated-rect">
          <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('years') + 1)} y1={yRule.size('years')} stroke={lineColor} />
          <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('years') + 1)} y1={yRule.size('years')} y2={yRule.size('years')} x2={yearWidth * 2 /*avoid flickering*/} stroke={lineColor} />
          <text className="animated-rect"
            transform={translate(posX(date) - xOffset + yearWidth / 2, yRule.start('years') + yRule.size('years') / 2 + 1)}
            dominantBaseline="middle"
            textAnchor="middle"
          >{DateTime.fromISO(gr.key).toFormat("yyyy")}</text>
        </g>);
      })}
    </g>}

    {/* months */}
    {yRule.size('months') && <g>
      {yRule.size('months') && planDays.groupBy(p => p.monthStart).map((gr, i) => {
        var date = DateTime.fromISO(gr.key);
        var monthWidth = gr.elements.length * dayWidth;

        return (<g key={"month" + gr.key} className="animated-rect">
          <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('months') + 1)} y1={yRule.size('months')} stroke={lineColor} />
          <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('months') + 1)} y1={yRule.size('months')} y2={yRule.size('months')} x2={monthWidth * 2 /*avoid flickering*/} stroke={lineColor} />
          <text className="animated-rect"
            transform={translate(posX(date) - xOffset + monthWidth / 2, yRule.start('months') + yRule.size('months') / 2 + 1)}
            dominantBaseline="middle"
            textAnchor="middle"
          >{dayWidth >= 1 ? date.toFormat(monthWidth > 90 ? "MMMM" : "MMM") : dayWidth > 0.5 ? date.month : ''}</text>
        </g>);
      })}
    </g>}

    {/* sprints  */}
    {yRule.size('sprint') && <g>
      {sprints.map((sp, i) => {
        var sprintWidth = sprintDuration * 7 * dayWidth;
        return (<g key={"sp" + sp.id} className="animated-rect">
          <line className="animated-rect" transform={translate(posX(sp.startDate) - xOffset, yRule.start('sprint') + 1)} y1={yRule.size('sprint')} stroke={lineColor} />
          <line className="animated-rect" transform={translate(posX(sp.startDate) + sprintWidth - xOffset, yRule.start('sprint') + 1)} y1={yRule.size('sprint')} stroke={lineColor} />
          <line className="animated-rect" transform={translate(posX(sp.startDate) - xOffset, yRule.start('sprint') + 1)} y1={yRule.size('sprint')} y2={yRule.size('sprint')} x2={sprintWidth} stroke={lineColor} />
          <text className="animated-rect"
            transform={translate(posX(sp.startDate) - xOffset + sprintWidth / 2, yRule.start('sprint') + yRule.size('sprint') / 2 + 1)}
            dominantBaseline="middle"
            style={{ fontSize: "14px" }}
            textAnchor="middle"
          >{sprintWidth >= fullSprintWidth ? sp.name : sprintWidth > 60 ? `Sprint ${sp.id}` : sprintWidth > 30 ? `S${sp.id}` : sprintWidth > 24 ? sp.id : ''}</text>

          {/* weeks  */}
          {yRule.size('weeks') && <g>
            {[...Array(sprintDuration)].map((gr, i) => {
              var date = sp.startDate.plus({ 'week': i });
              var weekWidth = 7 * dayWidth;
              return (<g key={"week" + date.toISODate()} className="animated-rect">
                <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('weeks') + 1)} y1={yRule.size('weeks')} stroke={lineColor} />
                <line className="animated-rect" transform={translate(posX(date) + weekWidth - xOffset, yRule.start('weeks') + 1)} y1={yRule.size('weeks')} stroke={lineColor} />
                <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('weeks') + 1)} y1={yRule.size('weeks')} y2={yRule.size('weeks')} x2={weekWidth} stroke={lineColor} />
                <text className="animated-rect"
                  transform={translate(posX(date) - xOffset + weekWidth / 2, yRule.start('weeks') + yRule.size('weeks') / 2 + 1)}
                  dominantBaseline="middle"
                  style={{ fontSize: "14px" }}
                  textAnchor="middle"
                >{weekWidth >= fullWeekWidth ? date.toLocaleString() : dayWidth > 6 ? date.toFormat('dd.MM') : dayWidth > 3 ? (i + 1) : ''}</text>
              </g>);
            })}
          </g>}
        </g>);
      })}
    </g>}

    {/* workPackages  */}
    <g>

      {[...p.infoMap.values()].filter(w => w.wp.parent == null || expandedList.some(el => is(el, w.wp.parent))).orderBy(w => w.startDate).orderBy(w => w.globalRow!)
        .map((wp, j) => {
          let isParent = wp.children.length > 0;
          let isExpanded = expandedList.some(ei => is(ei, toLite(wp.wp)));
          let sDate = wp.startDate;
          let eDate = wp.endDate;
          let startMargin = 0;
          let key = liteKey(toLite(wp.wp));
          let mPosX = posX(sDate) + startMargin;
          let wpStartX = mPosX - xOffset;
          let wpEndX = posX(eDate) - xOffset;
          let wpWidth = wpEndX - wpStartX + 1;
          let wpTextX = posX(viewStartDate) > mPosX ? (posX(viewStartDate) - Math.max(mPosX, 0)) : 0;
          let wpStartY = yRule.start('content') + (wp.globalRow! * (wpHeight + wpMargin));
          let buttonWidth = isParent ? 20 : 0;

          dependencies.filter(d => is(d.from.lite, toLite(wp.wp))).forEach(d => {
            d.from.x = wpEndX;
            d.from.y = wpStartY + (wpHeight / 2);
          });

          dependencies.filter(d => is(d.to.lite, toLite(wp.wp))).forEach(d => {
            d.to.x = wpStartX;
            d.to.y = wpStartY + (wpHeight / 2);
          });

          let wpColor = gradient.getColor(wp.wp.progress).toString();
          var hasError = wp.errors.length > 0;

          return (
            <g key={"wp" + wp.wp.id} transform={translate(wpStartX, wpStartY)} className="animated-rect">
              <g transform={translate(0, 0)}>
                <rect
                  className="animated-rect"
                  transform={translate(0, 0)}
                  width={wpWidth}
                  height={wpHeight}
                  strokeWidth="1"
                  strokeDasharray={hasError ? "4" : undefined}
                  stroke={hasError ? "#ff00008a" : "gray"}
                  fill={wpColor}
                  cursor={mouseCursor}
                  onClick={e => handleClick(e, wp.wp)}
                />
                <TextEllipsis className="animated-rect"
                  transform={translate(wpTextX + 5 + buttonWidth, wpHeight / 2)}
                  maxWidth={wpWidth - 5 - buttonWidth}
                  textAnchor="start"
                  dominantBaseline="middle"
                  fill={Color.parse(wpColor).opositePole().toString()}
                  style={{ fontSize: "14px" }}
                  cursor={mouseCursor}
                  onClick={e => handleClick(e, wp.wp)}
                >{getToString(wp.wp)}</TextEllipsis>
                <title>
                  {wp.wp.title}
                  {'\r\n'}
                  {wp.errors.join('\r\n')}
                  {/*{JSON.stringify({*/}
                  {/*  startDate: wp.startDate,*/}
                  {/*  endDate: wp.endDate,*/}
                  {/*  height: wp.height,*/}
                  {/*  localRow: wp.localRow,*/}
                  {/*  globalRow: wp.globalRow,*/}
                  {/*}, null, 2)}*/}
                </title>
              </g>
              {isParent && <svg x={1} y={(wpHeight - 20) / 2} width={20} height={20} cursor={mouseCursor}
                onClick={e => {
                  e.preventDefault();
                  setExpandedList(list => {
                    if (isExpanded)
                      return list.filter(l => !is(l, toLite(wp.wp)));
                    return [...list, toLite(wp.wp)];
                  })
                }}>
                <title>{isExpanded ? WorkPackageMessage.Collapse.niceToString() : WorkPackageMessage.Expand.niceToString()}</title>
                <rect x={0} y={0} width={20} height={20} fill={wpColor} opacity={0.1} />
                <FontAwesomeIcon icon={isExpanded ? "chevron-square-down" : "chevron-square-right"} width={20} height={20} x={0} y={0} fill={Color.parse(wpColor).opositePole().toString()} />
              </svg>}
            </g>);

        })}

    </g>

    {<g>
      {dependencies.map(d => <path key={`dependency ${d.from.lite.id}-${d.to.lite.id}`} className="animated-rect"
        d={`M ${d.from.x - 5} ${d.from.y} C ${d.from.x + (d.from.y == d.to.y ? 0 : 45)} ${d.from.y} ${d.to.x - (d.from.y == d.to.y ? 0 : 45)} ${d.to.y} ${d.to.x + 5} ${d.to.y}`}
        fill="none"
        stroke="orange"
        strokeWidth="2" />)}
    </g>}

    {currentDate && < g >
      <line className="animated-rect" transform={translate(posX(currentDate) - xOffset, 0)} y1={yRule.start('sprint')} y2={yRule.end('content')} stroke="blue" strokeWidth="1" strokeDasharray="5 2" />
      <title>{currentDate.toLocaleString()}</title>
    </g>}
    <rect x={1} y={1} width={viewDaysCount * dayWidth - 1} height={yRule.end('content')} stroke="black" strokeWidth={1} fill="none" />
  </svg>
  );
}

function standardize_color(str: string) {
  var ctx = document.createElement("canvas").getContext("2d");
  if (ctx) {
    ctx.fillStyle = str;
    return ctx?.fillStyle;
  }
  throw new Error("Standardize_color => Can not create canvas.")
}

// https://natclark.com/tutorials/javascript-lighten-darken-hex-color/
const newShade = (color: string, magnitude: number) => {
  var hexColor = color;
  if (hexColor[0] != '#')
    hexColor = standardize_color(hexColor);

  hexColor = hexColor.replace(`#`, ``);
  if (hexColor.length === 6) {
    const decimalColor = parseInt(hexColor, 16);
    let r = (decimalColor >> 16) + magnitude;
    r > 255 && (r = 255);
    r < 0 && (r = 0);
    let g = (decimalColor & 0x0000ff) + magnitude;
    g > 255 && (g = 255);
    g < 0 && (g = 0);
    let b = ((decimalColor >> 8) & 0x00ff) + magnitude;
    b > 255 && (b = 255);
    b < 0 && (b = 0);
    return `#${(g | (b << 8) | (r << 16)).toString(16)}`;
  } else {
    return hexColor;
  }
};

interface DateInputProps {
  ctx: TypeContext<string | null>;
  onRefresh: () => void
}

function DateInput({ ctx, onRefresh }: DateInputProps) {
  var format = 'dd/MM/yyyy';
  return (<input className='form-control form-control-sm me-1' type='text'
    placeholder='dd/mm/yyyy'
    onChange={onRefresh}
    onBlur={e => {
      if (!e.target.value)
        return;

      var d = DateTime.fromFormat(e.target.value, format);
      if (!d.isValid) {
        e.preventDefault();
        e.target.style.border = '1px solid red';
        e.target.title = WorkPackageMessage.DateIsInvalid.niceToString();

        e.target.focus();
      }
      else {
        e.target.style.border = '0';
        e.target.title = '';
        if (ctx.value != e.target.value) {
          ctx.value = d.toISODate();
          onRefresh();
        }
      }
    }}
    defaultValue={ctx.value ? DateTime.fromISO(ctx.value).toFormat(format) : undefined}
    style={{ border: 0, height: 31, width: 110 }} />
  );
}

function WorkPackageRow(p: { wp: ProjectWorkPackageEntity }) {
  const forceUpdate = useForceUpdate();
  let level = p.wp.routeId?.split('.').length ?? 1;
  const ctx = TypeContext.root(p.wp).subCtx({ formGroupStyle: 'None' });
  return (
    <div className='d-flex'>
      <div style={{ display: 'flex', alignItems: 'center', maxWidth: 200, width: 200, height: 50, paddingRight: 4 }}>
        <a className='me-1' href='#' style={{ marginLeft: (level - 1) * 20 }} ><FontAwesomeIcon icon={'chevron-down'} /></a>
        <TextBoxLine ctx={ctx.subCtx(wp => wp.title)} valueHtmlAttributes={{ style: { border: 0, marginRight: 1 } }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', maxWidth: 380, width: 380, height: 50 }}>
        <DateInput ctx={ctx.subCtx(wp => wp.startDate)} onRefresh={forceUpdate} />
        <DateInput ctx={ctx.subCtx(wp => wp.endDate)} onRefresh={forceUpdate} />
        <div style={{ width: 80 }} >
          {`${ctx.value.startDate && ctx.value.endDate && DateTime.fromISO(ctx.value.endDate).diff(DateTime.fromISO(ctx.value.startDate), 'day').days} ${WorkPackageMessage.Days.niceToString()}`}</div>
        <AutoLine ctx={ctx.subCtx(wp => wp.progress)} valueHtmlAttributes={{ style: { border: 0, width: 80 } }} />
      </div>
    </div>
  );
}
