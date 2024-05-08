import { DateTime } from 'luxon'
import * as React from 'react'
import { useParams } from 'react-router-dom'
import { useLocation } from 'react-router'
import { useAPI, useForceUpdate, useSize, useUpdatedRef } from '@framework/Hooks'
import { Entity, getToString, is, JavascriptMessage, Lite, liteKey, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule'
import { translate } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils'
import "./WorkPackageDiagramm.css"
import { newLite } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { useThrottle } from '@framework/Hooks'
import TextEllipsis from '@extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { Color } from '@framework/Basics/Color'
import * as AppContext from '@framework/AppContext'
import { ProjectWorkPackageEntity, WorkPackageConfigurationEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCModal } from '../../PSC/Templates/PSCModal'
import ProjectWorkPackages from './ProjectWorkPackages'


interface PlanDay {
  day: string;
  isSaturday: boolean;
  weekStart: string;
  monthStart: string;
  yearStart: string;
}

interface SprintInfo {
  id: number;
  name: string;
  startDate: DateTime;
  endDate: DateTime;
}

interface WPInfo {
  wp: ProjectWorkPackageEntity;
  startDate: DateTime;
  endDate: DateTime;
}

interface DependencyPoint {
  lite: Lite<ProjectWorkPackageEntity>;
  x: number;
  y: number;
}

interface DependencyLine {
  from: DependencyPoint;
  to: DependencyPoint;
}

export default function WorkPackageDiagramm() {

  const params = useParams() as { projectId: string | undefined };

  const forceUpdate = useForceUpdate();

  const [refreshCount, setRefreshCount] = React.useState<number>(0);
  const [isFullScreen, setIsFullScreen] = React.useState(false);

  useThrottle(isFullScreen, 200);

  const svgRef = React.useRef<SVGSVGElement>(null);

  const { size, setContainer, element: div } = useSize(100, 200, true);

  const location = useLocation();

  var project = React.useMemo(() => params.projectId ? newLite(ProjectEntity, params.projectId) : null, [params]);

  var workPackages = useAPI(() => project == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [{ token: ProjectWorkPackageEntity.token(wp => wp.project), value: project }]
  }), [project, refreshCount]);

  var configuration = useAPI(() => project == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: WorkPackageConfigurationEntity,
    filterOptions: [{ token: WorkPackageConfigurationEntity.token(wp => wp.project), value: project }]
  }).then(list => list.singleOrNull()), [project]);

  var startDate = React.useMemo(() => configuration?.startDate ? DateTime.fromISO(configuration?.startDate).startOf('week') : DateTime.now().startOf('week'), [configuration]);
  var wpInfos = React.useMemo(() => {
    if (workPackages == null)
      return [];

    var childs = workPackages.filter(l => !workPackages!.some(wp => is(wp.parent, l)));
    var wpiList: WPInfo[] = [];
    childs.filter(wp => wp.prerequisites.length == 0 && wp.sprintNumber == null).forEach(wp => wpiList.push({ wp: wp, startDate: startDate, endDate: startDate.plus({ day: (wp.plannedEffort ?? 5) / 5 * 7 }) }));
    childs.filter(wp => wp.prerequisites.length > 0 || wp.sprintNumber != null).forEach(wp => {
      var lastPredecessor = wp.prerequisites.map(pre => wpiList.singleOrNull(wpi => is(wpi.wp, pre.element))?.endDate).orderByDescending(d => d)?.firstOrNull();
      var spn = (wp.sprintNumber && configuration && configuration.weeksPerSprint ? startDate.plus({ week: (wp.sprintNumber! - 1) * configuration!.weeksPerSprint! }) : startDate);
      var wpStartDate = lastPredecessor && lastPredecessor > spn ? lastPredecessor : spn;
      wpiList.push({
        wp: wp, startDate: wpStartDate, endDate: wpStartDate.plus({ day: (wp.plannedEffort ?? 5) / 5 * 7 })
      });
    });
    workPackages.filter(wp => wpiList.map(l => l.wp.parent).contains(toLite(wp))).orderByDescending(wp => wp.routeId).forEach(wp => {
      var lastPredecessor = wp.prerequisites.map(pre => wpiList.singleOrNull(wpi => is(wpi.wp, pre.element))?.endDate).orderByDescending(d => d)?.firstOrNull();
      var spn = (wp.sprintNumber && configuration && configuration.weeksPerSprint ? startDate.plus({ week: (wp.sprintNumber! - 1) * configuration!.weeksPerSprint! }) : startDate);
      var wpStartDate = lastPredecessor && lastPredecessor > spn ? lastPredecessor : spn;

    });


    return wpiList;
  }, [configuration, workPackages, startDate]);

  if (workPackages === undefined || configuration === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  const dependencies: Array<DependencyLine> = [];
  wpInfos?.filter(wpi => wpi.wp.prerequisites.length > 0).forEach(wpi => wpi.wp.prerequisites.forEach(pd => dependencies.push({
    from: { lite: pd.element!, x: 0, y: 0 },
    to: { lite: toLite(wpi.wp), x: 0, y: 0 }
  })));

  if (wpInfos.length == 0)
    return null;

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
      <div className="row my-2 alert alert-secondary">
        <div className="col-sm-6 d-flex align-items-center">
          <h6>{project && <a href="#" className="" style={{ whiteSpace: 'nowrap' }} onClick={() => AppContext.navigate(Navigator.navigateRoute(project!))}>{getToString(project).etc(30)}</a>}</h6>
          <h6>{project && <a href="#" className="ms-3" onClick={e => {
            e.preventDefault();
            PSCModal.show(ProjectWorkPackageEntity.nicePluralName(), ref => <ProjectWorkPackages project={project!} innerRef={ref} />).then(res => setRefreshCount(i => i + 1));
          }}>{ProjectWorkPackageEntity.nicePluralName()}</a>}</h6>
        </div>
      </div>
      <div className="p-0" ref={setContainer} >
        {wpInfos.length > 0 && div != null && svgRef != null && <ProjectWorkPackagesChart
          div={div}
          svgRef={svgRef}
          startDate={startDate}
          endDate={wpInfos.orderByDescending(wpi => wpi.endDate).first().endDate}
          configuration={configuration}
          wpInfoList={wpInfos}
          onReload={() => setRefreshCount(c => c + 1)}
          dependencies={dependencies}
        />}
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
  wpInfoList: WPInfo[],
  dependencies: Array<DependencyLine>,
  onReload: () => void,
}) {
  const wpHeight = 30;
  const wpMargin = 5;
  const fullSprintWidth = 240;
  const fullWeekWidth = 70;
  const lineColor = "lightGray";
  var sprintDuration = p.configuration?.weeksPerSprint ?? 3;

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

  var wpRows = React.useMemo(() => {
    var rows = Array<Array<WPInfo>>();

    var overlapped = [...p.wpInfoList.orderBy(wp => wp.startDate)];
    while (overlapped.length > 0) {
      let notOverlapped: WPInfo[] = [];
      overlapped.forEach((wp, i) => {
        if (notOverlapped.length == 0) {
          notOverlapped.push(wp);
        }
        else if (wp.startDate > notOverlapped.last().endDate) {
          notOverlapped.push(wp);
        }
      });
      rows.push(notOverlapped);
      overlapped = overlapped.filter(m => !notOverlapped.contains(m));
    }
    return rows;
  }, [p.wpInfoList]);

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

  var xOffset = posX(viewStartDate);

  var yRule = Rule.create({
    sprint: 30,
    weeks: 30,
    margin: 5,
    content: Math.max(wpRows.length * wpHeight, 100)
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

    if (e.deltaY > 0 && (divWidth / totalDays) < 6) // reached max view size
      return;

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

  var mouseCursor = mouseIsMoved && mouseIsDown ? undefined : "pointer";

  var currentDate: DateTime | undefined = DateTime.now();
  if (currentDate < viewStartDate || currentDate > viewEndDate)
    currentDate = undefined;

  return (<svg xmlns="http://www.w3.org/2000/svg" ref={p.svgRef}
    width={divWidth}
    height={yRule.end('content') + 2}
    shapeRendering={'crispEdges'}
    onMouseDown={e => { e.preventDefault(); setMouseIsDown(true); setMouseIsMoved(false); }}
    onMouseUp={e => { e.preventDefault(); setMouseIsDown(false); }}
    onMouseMove={handleMouseMove}
    onMouseLeave={e => { e.preventDefault(); setMouseIsDown(false); setMouseIsMoved(false); }}
    cursor={mouseIsMoved && mouseIsDown ? "all-scroll" : undefined}
  >
    {/* sprints */}
    <g>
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
          >{sprintWidth >= fullSprintWidth ? sp.name : `Sprint ${sp.id}`}</text>
        </g>);
      })}
    </g>

    {/* weeks */}
    <g>
      {planDays.filter(d => d.day >= sprints.first().startDate.toISODate()! && d.day <= sprints.last().endDate.toISODate()!).groupBy(p => p.weekStart).map((gr, i) => {
        var date = DateTime.fromISO(gr.key);
        var weekWidth = gr.elements.length * dayWidth;

        return (<g key={"week" + gr.key} className="animated-rect">
          <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('weeks') + 1)} y1={yRule.size('weeks')} stroke={lineColor} />
          <line className="animated-rect" transform={translate(posX(date) + weekWidth - xOffset, yRule.start('weeks') + 1)} y1={yRule.size('weeks')} stroke={lineColor} />
          <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('weeks') + 1)} y1={yRule.size('weeks')} y2={yRule.size('weeks')} x2={weekWidth} stroke={lineColor} />
          <text className="animated-rect"
            transform={translate(posX(date) - xOffset + weekWidth / 2, yRule.start('weeks') + yRule.size('weeks') / 2 + 1)}
            dominantBaseline="middle"
            style={{ fontSize: "14px" }}
            textAnchor="middle"
          >{weekWidth >= fullWeekWidth ? DateTime.fromISO(gr.key).toLocaleString() : DateTime.fromISO(gr.key).toFormat('dd.MM')}</text>
        </g>);
      })}
    </g>

    {/* workPackages */}
    <g>
      {wpRows.map((wpsInRow, i) => {
        return wpsInRow.map((wp, j) => {
          let sDate = wp.startDate;
          let eDate = wp.endDate;
          let startMargin = j > 0 && wpsInRow[j].startDate == wpsInRow[j - 1].endDate ? 4 : 0;
          let key = liteKey(toLite(wp.wp));
          let mPosX = posX(sDate) + startMargin;
          let wpStartX = mPosX - xOffset;
          let wpEndX = posX(eDate) - xOffset;
          let wpWidth = wpEndX - wpStartX + 1;
          let wpTextX = posX(viewStartDate) > mPosX ? (posX(viewStartDate) - Math.max(mPosX, 0)) : 0;
          let wpStartY = yRule.start('content') + (i * (wpHeight + wpMargin));

          p.dependencies.filter(d => is(d.from.lite, toLite(wp.wp))).forEach(d => {
            d.from.x = wpEndX;
            d.from.y = wpStartY + (wpHeight / 2);
          });

          p.dependencies.filter(d => is(d.to.lite, toLite(wp.wp))).forEach(d => {
            d.to.x = wpStartX;
            d.to.y = wpStartY + (wpHeight / 2);
          });

          let wpColor = "lightBlue";

          return (
            <g key={"wp" + wp.wp.id} transform={translate(wpStartX, wpStartY)} className="animated-rect">
              <g transform={translate(0, 0)}>
                <rect
                  className="animated-rect"
                  transform={translate(0, 0)}
                  width={wpWidth}
                  height={wpHeight}
                  strokeWidth="1"
                  stroke="gray"
                  fill={wpColor}
                  cursor={mouseCursor}
                  onClick={e => handleClick(e, wp.wp)}
                />
                <TextEllipsis className="animated-rect"
                  transform={translate(wpTextX + 5, wpHeight / 2)}
                  maxWidth={wpWidth - 5}
                  textAnchor="start"
                  dominantBaseline="middle"
                  fill={Color.parse(wpColor).opositePole().toString()}
                  style={{ fontSize: "14px" }}
                  cursor={mouseCursor}
                  onClick={e => handleClick(e, wp.wp)}
                >{wp.wp.title}</TextEllipsis>
                <title>
                  {wp.wp.title}
                </title>
              </g>
            </g>);
        });
      })}
    </g>

    {<g>
      {p.dependencies.map(d => <path key={"dependency" + d.to.lite.id} className="animated-rect"
        d={`M ${d.from.x} ${d.from.y} C ${d.from.x + 50} ${d.from.y} ${d.to.x - 50} ${d.to.y} ${d.to.x} ${d.to.y}`}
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

function allDays(startDate: DateTime, endDate: DateTime): PlanDay[] {

  const numDays = endDate.diff(startDate, 'days').days;
  const days: Array<PlanDay> = [];
  for (let i = 0; i <= numDays; i++) {
    var d = startDate.plus({ day: i });
    days.push({
      isSaturday: d.weekday == 6,
      day: startDate.plus({ day: i }).toISODate()!,
      weekStart: d.startOf('week').toISODate()!,
      monthStart: d.startOf('month').toISODate()!,
      yearStart: d.startOf('year').toISODate()!,
    });
  }
  return days;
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

